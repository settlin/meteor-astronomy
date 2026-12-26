import { MongoDoc, mongoTest } from './classes.js';

mongoTest('Mongo - client - async insert and remove go through the server', async (test) => {
  const doc = new MongoDoc({ title: 'from client' });
  const id = await doc.saveAsync();
  test.isTrue(!!id, 'saveAsync returns the new id');
  test.equal(await doc.removeAsync(), 1);
});
