// The sync-style client API, over DDP.
import { Meteor } from 'meteor/meteor';
import { MethodDoc, methodDocs, methodTest, rejection } from './methods_classes.js';

const settle = () => new Promise((resolve) => setTimeout(resolve, 1500));
const withCallback = (run) => new Promise((resolve, reject) => {
  run((error, result) => (error ? reject(error) : resolve(result)));
});
const call = (name, ...args) => withCallback((done) => Meteor.call(name, ...args, done));
const stored = (id) => call('mongoTest.storedMethodDoc', id);
const subscribe = () => new Promise((resolve) => Meteor.subscribe('mongoTest.methodDocs', resolve));

async function seed(id, values) {
  await call('mongoTest.seedMethodDoc', id, values);
  await subscribe();
  await settle();
  return MethodDoc.findOne(id);
}

methodTest('Methods - client - save and remove with a callback', async (test) => {
  await subscribe();
  const doc = new MethodDoc({ title: 'sync style' });
  const id = await withCallback((done) => doc.save(done));
  test.equal((await stored(id)).title, 'sync style');
  doc.title = 'changed';
  test.equal(await withCallback((done) => doc.save(done)), 1);
  test.equal((await stored(id)).title, 'changed');
  test.equal(await withCallback((done) => doc.remove(done)), 1);
  test.isFalse(!!(await stored(id)));
});

methodTest('Methods - client - class insert, update, upsert and remove with a callback', async (test) => {
  await subscribe();
  const id = await withCallback((done) => MethodDoc.insert({ title: 'class' }, done));
  test.equal((await stored(id)).title, 'class');
  test.equal(await withCallback((done) => MethodDoc.update(id, { $set: { title: 'changed' } }, done)), 1);
  test.equal((await stored(id)).title, 'changed');
  await withCallback((done) => MethodDoc.upsert(id, { $set: { title: 'upserted' } }, done));
  test.equal((await stored(id)).title, 'upserted');
  test.equal(await withCallback((done) => MethodDoc.remove(id, done)), 1);
  test.isFalse(!!(await stored(id)));
});

methodTest('Methods - client - model method with a callback', async (test) => {
  // a stored document, which the server method has to look up
  const doc = await seed('callback', { title: 'hello' });
  test.equal(await withCallback((done) => doc.greet('a', 'b', done)), 'hello:a:b');
  test.equal(await withCallback((done) => doc.callMethod('greet', 'a', 'b', done)), 'hello:a:b');
  test.equal(await withCallback((done) => doc.applyMethod('greet', ['a', 'b'], done)), 'hello:a:b');
});

methodTest('Methods - client - errors reach the callback and the promise', async (test) => {
  const doc = new MethodDoc({ title: 'hello' });
  test.equal((await rejection(() => withCallback((done) => doc.fail(done)))).error, 'boom');
  test.equal((await rejection(() => withCallback((done) => doc.failOnServer(done)))).error, 'server boom');
  test.equal((await rejection(() => doc.failOnServerAsync())).error, 'server boom');
});

methodTest('Methods - client - validate only modified fields, on the server', async (test) => {
  const doc = await seed('validate');
  doc.title = 'changed';
  await withCallback((done) => doc.validate({ modified: true }, done));
  await doc.validateAsync({ modified: true });
});

methodTest('Methods - client - name + "Async" writes in the simulation at once', async (test) => {
  const doc = await seed('optimistic');
  const promise = doc.renameAsync('renamed');
  test.equal(methodDocs.findOne('optimistic').title, 'renamed', 'written before the call returns');
  await promise;
  test.equal((await stored('optimistic')).title, 'renamed');
});

methodTest('Methods - client - a rejected model method is rolled back', async (test) => {
  const doc = await seed('rejected', { locked: true });
  const error = await rejection(() => doc.renameAsync('changed'));
  test.equal(error.error, 'prevented', String(error));
  await settle();
  test.equal(methodDocs.findOne('rejected').title, 'kept');
});
