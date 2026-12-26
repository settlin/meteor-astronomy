import { Class } from 'meteor/settlin:astronomy';
import { Meteor } from 'meteor/meteor';
import { Mongo } from 'meteor/mongo';
import { MethodDoc, methodDocs, methodTest, rejection } from './methods_classes.js';

Meteor.publish('mongoTest.methodDocs', () => methodDocs.find());
Meteor.methods({
  async 'mongoTest.seedMethodDoc'(id, values) {
    await methodDocs.rawCollection().deleteMany({ _id: id });
    await methodDocs.rawCollection().insertOne({ _id: id, title: 'kept', locked: false, ...values });
  },
  async 'mongoTest.storedMethodDoc'(id) {
    return await methodDocs.rawCollection().findOne({ _id: id });
  },
});

// Sync on Meteor 2, a promise on Meteor 3; "await" covers both.
methodTest('Methods - server - direct call returns the value or the error', async (test) => {
  const doc = new MethodDoc({ title: 'hello' });
  test.equal(await doc.greet('a', 'b'), 'hello:a:b');
  test.equal(await doc.callMethod('greet', 'a', 'b'), 'hello:a:b');
  test.equal(await doc.applyMethod('greet', ['a', 'b']), 'hello:a:b');
  test.equal((await rejection(() => doc.fail())).error, 'boom');
  test.equal((await rejection(() => doc.failLater())).error, 'boom later');
});

methodTest('Methods - server - callback gets the error, no unhandled rejection', async (test) => {
  const doc = new MethodDoc({ title: 'hello' });
  const unhandled = [];
  const listener = (reason) => unhandled.push(reason);
  process.on('unhandledRejection', listener);
  try {
    for (const name of ['fail', 'failLater']) {
      const error = await new Promise((resolve) => doc[name]((e) => resolve(e)));
      test.isTrue(!!error, name);
    }
    await new Promise((resolve) => setTimeout(resolve, 50));
  } finally {
    process.removeListener('unhandledRejection', listener);
  }
  test.equal(unhandled.length, 0);
});

methodTest('Indexes - server - a class with indexes on a stored collection', async (test) => {
  const indexed = new Mongo.Collection('astronomy_indexed_test');
  Class.create({
    name: `IndexedDoc${Date.now()}`,
    collection: indexed,
    fields: { title: { type: String, index: 1 } },
  });
  await new Promise((resolve) => setTimeout(resolve, 500));
  const names = (await indexed.rawCollection().indexes()).map((index) => index.name);
  test.isTrue(names.includes('title'), names.join());
});
