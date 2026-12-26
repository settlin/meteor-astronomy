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
