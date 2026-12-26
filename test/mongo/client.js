import { Meteor } from 'meteor/meteor';
import { MongoDoc, docs, mongoTest } from './classes.js';

const settle = () => new Promise((resolve) => setTimeout(resolve, 1500));

// Puts a locked document in the client cache.
async function locked(id) {
  await new Promise((resolve, reject) => Meteor.call('mongoTest.seedLocked', id, (error) => (error ? reject(error) : resolve())));
  await new Promise((resolve) => Meteor.subscribe('mongoTest.locked', resolve));
  await settle();
  return MongoDoc.findOne(id);
}

async function rejection(promise) {
  try {
    await promise;
  } catch (error) {
    return error;
  }
}

mongoTest('Mongo - client - async insert and remove go through the server', async (test) => {
  const doc = new MongoDoc({ title: 'from client' });
  const id = await doc.saveAsync();
  test.isTrue(!!id, 'saveAsync returns the new id');
  test.equal(await doc.removeAsync(), 1);
});

mongoTest('Mongo - client - a rejected remove is rolled back', async (test) => {
  const doc = await locked('r');
  test.isTrue(!!(await rejection(doc.removeAsync())), 'the server rejects the remove');
  await settle();
  test.isTrue(!!docs.findOne('r'), 'the document is still in the client cache');
});

mongoTest('Mongo - client - a rejected update is rolled back', async (test) => {
  const doc = await locked('u');
  doc.title = 'changed';
  test.isTrue(!!(await rejection(doc.saveAsync())), 'the server rejects the update');
  await settle();
  test.equal(docs.findOne('u').title, 'kept');
});

mongoTest('Mongo - client - a rejected insert is rolled back', async (test) => {
  await new Promise((resolve) => Meteor.subscribe('mongoTest.locked', resolve));
  const doc = new MongoDoc({ title: 'x', locked: true });
  test.isTrue(!!(await rejection(doc.saveAsync())), 'the server rejects the insert');
  await settle();
  test.isFalse(!!docs.findOne({ title: 'x' }), 'the document is not in the client cache');
});

mongoTest('Mongo - client - an insert refused by an async server hook is rolled back', async (test) => {
  const doc = new MongoDoc({ title: 'refused later' });
  test.isTrue(!!(await rejection(doc.saveAsync())), 'the server rejects the insert');
  await settle();
  test.isFalse(!!docs.findOne({ title: 'refused later' }), 'the document is not in the client cache');
});

mongoTest('Mongo - client - a rejected class remove is rolled back', async (test) => {
  await locked('cr');
  test.isTrue(!!(await rejection(MongoDoc.removeAsync('cr'))), 'the server rejects the remove');
  await settle();
  test.isTrue(!!docs.findOne('cr'), 'the document is still in the client cache');
});

mongoTest('Mongo - client - a rejected class update is rolled back', async (test) => {
  await locked('cu');
  test.isTrue(!!(await rejection(MongoDoc.updateAsync('cu', { $set: { title: 'changed' } }))), 'the server rejects the update');
  await settle();
  test.equal(docs.findOne('cu').title, 'kept');
});

mongoTest('Mongo - client - class insert, update, upsert and remove', async (test) => {
  const id = await MongoDoc.insertAsync({ title: 'class' });
  test.isTrue(!!id, 'insertAsync returns the new id');
  test.equal(await MongoDoc.updateAsync(id, { $set: { title: 'changed' } }), 1);
  await MongoDoc.upsertAsync(id, { $set: { title: 'upserted' } });
  test.equal(await MongoDoc.removeAsync(id), 1);
});
