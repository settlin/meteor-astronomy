import { Meteor } from 'meteor/meteor';
import { Mongo } from 'meteor/mongo';
import { Class } from 'meteor/settlin:astronomy';
import { MongoDoc, docs, events, mongoTest } from './classes.js';

Meteor.publish('mongoTest.locked', () => docs.find({ locked: true }));
Meteor.methods({
  async 'mongoTest.seedLocked'(id) {
    await docs.rawCollection().deleteMany({ _id: id });
    await docs.rawCollection().insertOne({ _id: id, title: 'kept', count: 1, locked: true });
  },
});

const guardedDocs = new Mongo.Collection('astronomy_guarded_test');
const GuardedDoc = Class.create({
  name: 'GuardedDoc',
  collection: guardedDocs,
  fields: { title: String },
});

mongoTest('Mongo - methods - ignore "trusted" from the caller', async (test) => {
  Class.classes.GuardedDoc = GuardedDoc;
  await guardedDocs.rawCollection().deleteMany({});
  await guardedDocs.rawCollection().insertOne({ _id: 'a', title: 'kept' });
  const many = { className: 'GuardedDoc', selector: { title: 'kept' }, trusted: true };
  const calls = {
    insert: { className: 'GuardedDoc', rawDoc: { title: 'added' }, trusted: true },
    update: { ...many, modifier: { $set: { title: 'changed' } }, options: {} },
    upsert: { ...many, modifier: { $set: { title: 'changed' } }, options: {} },
    remove: many,
  };
  for (const [name, args] of Object.entries(calls)) {
    for (const method of [`/Astronomy/${name}`, `/Astronomy/${name}Async`]) {
      let error;
      try {
        await Meteor.server.method_handlers[method].call({}, { ...args });
      } catch (e) {
        error = e;
      }
      test.equal(error && error.error, 403, `${method} must refuse`);
    }
  }
  test.equal(await guardedDocs.rawCollection().find({}).toArray(), [{ _id: 'a', title: 'kept' }]);
});

const stored = (id) => docs.rawCollection().findOne({ _id: id });

async function seed(values = {}) {
  await docs.rawCollection().deleteMany({});
  await docs.rawCollection().insertOne({ _id: 'a', title: 'first', count: 1, locked: false, ...values });
  events.length = 0;
  return MongoDoc.findOneAsync('a');
}

mongoTest('Mongo - async - insert', async (test) => {
  await seed();
  const id = await new MongoDoc({ title: 'new' }).saveAsync();
  // read at once: the write must have finished when saveAsync resolves
  test.equal((await stored(id)).title, 'new');
  test.equal(events, ['beforeSave', 'beforeInsert', 'afterInsert', 'afterSave']);
});

mongoTest('Mongo - async - insert with a duplicate id rejects', async (test) => {
  await seed();
  let error;
  try {
    await new MongoDoc({ _id: 'a', title: 'again' }).saveAsync();
  } catch (e) {
    error = e;
  }
  test.isTrue(!!error, 'a duplicate insert must reject');
});

mongoTest('Mongo - async - update', async (test) => {
  const doc = await seed();
  doc.title = 'changed';
  test.equal(await doc.saveAsync(), 1);
  test.equal((await stored('a')).title, 'changed');
  test.equal(events, ['beforeSave', 'beforeUpdate', 'afterUpdate', 'afterSave']);
});

mongoTest('Mongo - async - remove', async (test) => {
  const doc = await seed();
  test.equal(await doc.removeAsync(), 1);
  test.isFalse(!!(await stored('a')));
  test.equal(events, ['beforeRemove', 'afterRemove']);
});

mongoTest('Mongo - async - reload', async (test) => {
  const doc = await seed();
  await docs.rawCollection().updateOne({ _id: 'a' }, { $set: { title: 'elsewhere' } });
  await doc.reloadAsync();
  test.equal(doc.title, 'elsewhere');
});

mongoTest('Mongo - async - change detection', async (test) => {
  const doc = await seed();
  test.isFalse(await doc.isModifiedAsync());
  doc.title = 'changed';
  test.isTrue(await doc.isModifiedAsync());
  test.equal(await doc.getModifiedAsync(), ['title']);
  test.equal(await doc.getModifiedValuesAsync({ old: true }), { title: 'first' });
  test.equal((await doc.getModifierAsync()).$set, { title: 'changed' });
});

mongoTest('Mongo - async - copy and save', async (test) => {
  const doc = await seed();
  const copy = await doc.copyAsync(true);
  test.equal((await stored(copy._id)).title, 'first');
});

mongoTest('Mongo - async - class reads', async (test) => {
  await seed();
  test.equal((await MongoDoc.findOneAsync('a')).title, 'first');
  test.equal((await MongoDoc.findFetchAsync({})).length, 1);
});

mongoTest('Mongo - async - class insert', async (test) => {
  await seed();
  const id = await MongoDoc.insertAsync({ title: 'new' });
  test.equal((await stored(id)).title, 'new');
});

mongoTest('Mongo - async - class update', async (test) => {
  await seed();
  test.equal(await MongoDoc.updateAsync('a', { $inc: { count: 2 } }), 1);
  test.equal((await stored('a')).count, 3);
});

mongoTest('Mongo - async - class upsert', async (test) => {
  await seed();
  await MongoDoc.upsertAsync('a', { $set: { title: 'upserted' } });
  await MongoDoc.upsertAsync('b', { $set: { title: 'created' } });
  test.equal((await stored('a')).title, 'upserted');
  test.equal((await stored('b')).title, 'created');
});

mongoTest('Mongo - async - class remove', async (test) => {
  await seed();
  test.equal(await MongoDoc.removeAsync('a'), 1);
  test.isFalse(!!(await stored('a')));
});

// Apps still on Meteor 2 use the sync API, which must keep working there.
if (!Meteor.isFibersDisabled) {
  Tinytest.add('Mongo - sync - insert, update, reload, remove', (test) => {
    Class.classes[MongoDoc.getName()] = MongoDoc;
    docs.remove({});
    const doc = new MongoDoc({ title: 'sync' });
    const id = doc.save();
    doc.title = 'changed';
    test.equal(doc.getModified(), ['title']);
    test.equal(doc.save(), 1);
    doc.reload();
    test.equal(MongoDoc.findOne(id).title, 'changed');
    test.equal(doc.remove(), 1);
  });
}
