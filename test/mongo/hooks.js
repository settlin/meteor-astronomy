// Async event handlers around the async writes, against real MongoDB.
import { Class } from 'meteor/settlin:astronomy';
import { Meteor } from 'meteor/meteor';
import { Mongo } from 'meteor/mongo';
import { mongoTest } from './classes.js';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const hookDocs = new Mongo.Collection('astronomy_hooks_test');

let log = [];
// What the handler with a given label does in the running test, after its first await.
let behaviours = {};

const hook = (label, ms = 5) => async (e) => {
  log.push(`${label} start`);
  await sleep(ms);
  if (behaviours[label]) {
    await behaviours[label](e);
  }
  log.push(`${label} end`);
};

const HookChild = Class.create({
  name: 'HookChild',
  fields: {
    name: { type: String, optional: true },
  },
  events: {
    // The first handler is the slower one, so running them together changes the log.
    beforeSave: [hook('child.first', 20), hook('child.second', 1)],
  },
});

const HookDoc = Class.create({
  name: 'HookDoc',
  collection: hookDocs,
  secured: false,
  fields: {
    title: String,
    one: { type: HookChild, optional: true },
    many: { type: [HookChild], default: () => [] },
  },
  events: {
    beforeSave: [hook('first', 20), hook('second', 1)],
    beforeInsert: hook('beforeInsert'),
    afterInsert: hook('afterInsert'),
    beforeUpdate: hook('beforeUpdate'),
    afterUpdate: hook('afterUpdate'),
    afterSave: hook('afterSave'),
    beforeRemove: hook('beforeRemove'),
    afterRemove: hook('afterRemove'),
  },
});

const hookTest = (name, run) => mongoTest(name, async (test) => {
  Class.classes[HookDoc.getName()] = HookDoc;
  Class.classes[HookChild.getName()] = HookChild;
  behaviours = {};
  await run(test);
});

const stored = (id) => hookDocs.rawCollection().findOne({ _id: id });
const count = () => hookDocs.rawCollection().countDocuments({});

async function seed() {
  await hookDocs.rawCollection().deleteMany({});
  await hookDocs.rawCollection().insertOne({
    _id: 'a', title: 'first', one: { name: 'one' }, many: [{ name: 'm1' }, { name: 'm2' }],
  });
  log = [];
  return HookDoc.findOneAsync('a');
}

const newDoc = () => new HookDoc({
  title: 'new', one: { name: 'one' }, many: [{ name: 'm1' }],
});

// The start and end entries of handlers that ran one after another.
const inTurn = (...labels) => labels.reduce((all, label) => all.concat(`${label} start`, `${label} end`), []);
const started = () => log.filter((entry) => entry.endsWith(' start')).map((entry) => entry.slice(0, -6));

async function rejection(promise) {
  try {
    await promise;
  } catch (error) {
    return error;
  }
}

const prevent = (e) => e.preventDefault();
const fail = () => {
  throw new Error('hook failed');
};

hookTest('Hooks - insert awaits handlers in order, nested and list fields included', async (test) => {
  await seed();
  await newDoc().saveAsync();
  test.equal(log, inTurn(
    'first', 'second', 'child.first', 'child.second', 'child.first', 'child.second',
    'beforeInsert', 'afterInsert', 'afterSave',
  ));
});

hookTest('Hooks - update and remove await handlers in order', async (test) => {
  const doc = await seed();
  doc.title = 'changed';
  await doc.saveAsync();
  test.equal(log, inTurn(
    'first', 'second',
    'child.first', 'child.second', 'child.first', 'child.second', 'child.first', 'child.second',
    'beforeUpdate', 'afterUpdate', 'afterSave',
  ));
  log = [];
  await doc.removeAsync();
  test.equal(log, inTurn('beforeRemove', 'afterRemove'));
});

hookTest('Hooks - changes made after an await are stored', async (test) => {
  await seed();
  behaviours.first = (e) => {
    e.currentTarget.title = 'from hook';
  };
  behaviours['child.second'] = (e) => {
    e.currentTarget.name = 'child from hook';
  };
  const id = await newDoc().saveAsync();
  const result = await stored(id);
  test.equal(result.title, 'from hook');
  test.equal(result.one.name, 'child from hook');
  test.equal(result.many[0].name, 'child from hook');
});

hookTest('Hooks - currentTarget does not move while a handler waits', async (test) => {
  const doc = await seed();
  const seen = [];
  behaviours['child.first'] = async (e) => {
    const before = e.currentTarget;
    await sleep(5);
    seen.push(e.currentTarget === before && e.currentTarget.name);
  };
  doc.title = 'changed';
  await doc.saveAsync();
  test.equal(seen, ['one', 'm1', 'm2']);
});

hookTest('Hooks - preventDefault after an await cancels insert, update and remove', async (test) => {
  const doc = await seed();
  behaviours.first = prevent;
  test.equal((await rejection(newDoc().saveAsync()) || {}).error, 'prevented');
  test.equal(await count(), 1);

  doc.title = 'changed';
  test.equal((await rejection(doc.saveAsync()) || {}).error, 'prevented');
  test.equal((await stored('a')).title, 'first');

  behaviours.beforeRemove = prevent;
  test.equal((await rejection(doc.removeAsync()) || {}).error, 'prevented');
  test.equal(await count(), 1);
});

hookTest('Hooks - preventDefault from a list element cancels the save', async (test) => {
  await seed();
  behaviours['child.second'] = (e) => {
    if (e.currentTarget.name === 'm1') {
      e.preventDefault();
    }
  };
  test.equal((await rejection(newDoc().saveAsync()) || {}).error, 'prevented');
  test.equal(await count(), 1);
  test.isFalse(log.includes('beforeInsert start'), 'beforeInsert does not run');
});

hookTest('Hooks - stopPropagation after an await', async (test) => {
  await seed();
  behaviours.first = (e) => e.stopPropagation();
  await newDoc().saveAsync();
  test.equal(started(), ['first', 'second', 'beforeInsert', 'afterInsert', 'afterSave']);
});

hookTest('Hooks - stopImmediatePropagation after an await', async (test) => {
  await seed();
  behaviours.first = (e) => e.stopImmediatePropagation();
  await newDoc().saveAsync();
  test.equal(started(), ['first', 'beforeInsert', 'afterInsert', 'afterSave']);
});

hookTest('Hooks - a rejected before hook rejects the save and writes nothing', async (test) => {
  const doc = await seed();
  behaviours.second = fail;
  test.equal((await rejection(newDoc().saveAsync()) || {}).message, 'hook failed');
  doc.title = 'changed';
  test.equal((await rejection(doc.saveAsync()) || {}).message, 'hook failed');
  test.equal(await count(), 1);
  test.equal((await stored('a')).title, 'first');
});

hookTest('Hooks - a rejected nested hook rejects the save', async (test) => {
  await seed();
  behaviours['child.first'] = fail;
  test.equal((await rejection(newDoc().saveAsync()) || {}).message, 'hook failed');
  test.equal(await count(), 1);
});

hookTest('Hooks - a rejected after hook rejects, but the write has happened', async (test) => {
  const doc = await seed();
  behaviours.afterInsert = fail;
  const inserted = newDoc();
  test.equal((await rejection(inserted.saveAsync()) || {}).message, 'hook failed');
  test.equal((await stored(inserted._id)).title, 'new');

  behaviours.afterRemove = fail;
  test.equal((await rejection(doc.removeAsync()) || {}).message, 'hook failed');
  test.isFalse(!!(await stored('a')));
});

hookTest('Hooks - class methods await handlers and reject', async (test) => {
  await seed();
  behaviours.first = prevent;
  behaviours.beforeRemove = prevent;
  const calls = [
    () => HookDoc.insertAsync({ title: 'new' }),
    () => HookDoc.updateAsync('a', { $set: { title: 'changed' } }),
    () => HookDoc.upsertAsync('a', { $set: { title: 'changed' } }),
    () => HookDoc.upsertAsync('b', { $set: { title: 'created' } }),
    () => HookDoc.removeAsync('a'),
  ];
  for (const call of calls) {
    test.equal((await rejection(call()) || {}).error, 'prevented', String(call));
  }
  test.equal(await count(), 1);
  test.equal((await stored('a')).title, 'first');
});

// The sync API does not wait for promises, as before.
if (!Meteor.isFibersDisabled) {
  hookTest('Hooks - sync save does not wait for async handlers', async (test) => {
    await seed();
    behaviours.first = prevent;
    const doc = newDoc();
    doc.save();
    test.isFalse(log.includes('first end'), 'save returned before the handler finished');
    test.isTrue(!!hookDocs.findOne(doc._id), 'the document is stored');
    // let the handlers finish before the next test
    await sleep(100);
  });
}
