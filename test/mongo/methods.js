// Model methods and async validation, on the client and on the server.
import { Class } from 'meteor/settlin:astronomy';
import { MethodDoc, methodTest, rejection } from './methods_classes.js';

const newDoc = () => new MethodDoc({ title: 'hello' });

methodTest('Methods - name + "Async" passes arguments and returns the value', async (test) => {
  const doc = newDoc();
  test.equal(typeof doc.greetAsync, 'function');
  const promise = doc.greetAsync('a', 'b');
  test.equal(typeof promise.then, 'function');
  test.equal(await promise, 'hello:a:b');
});

methodTest('Methods - callMethodAsync', async (test) => {
  test.equal(await newDoc().callMethodAsync('greet', 'a', 'b'), 'hello:a:b');
});

methodTest('Methods - applyMethodAsync', async (test) => {
  test.equal(await newDoc().applyMethodAsync('greet', ['a', 'b']), 'hello:a:b');
});

methodTest('Methods - an error reaches the async caller', async (test) => {
  const doc = newDoc();
  test.equal((await rejection(() => doc.failAsync())).error, 'boom');
  test.equal((await rejection(() => doc.failLaterAsync())).error, 'boom later');
  test.equal((await rejection(() => doc.callMethodAsync('fail'))).error, 'boom');
  test.equal((await rejection(() => doc.applyMethodAsync('fail', []))).error, 'boom');
});

methodTest('Methods - a declared "Async" method is not replaced', async (test) => {
  const Declared = Class.create({
    name: 'DeclaredAsyncDoc',
    collection: MethodDoc.getCollection(),
    fields: {},
    meteorMethods: {
      pickAsync() {
        return 'declared';
      },
      pick() {
        return 'plain';
      },
    },
  });
  const calls = [];
  const doc = new Declared();
  doc.applyMethod = (name) => calls.push(name);
  doc.applyMethodAsync = (name) => calls.push(name);
  doc.pickAsync();
  test.equal(calls, ['pickAsync']);
});

const Child = Class.create({
  name: 'ValidatedChild',
  fields: { name: String },
});
const Validated = Class.create({
  name: 'ValidatedDoc',
  fields: {
    title: String,
    one: { type: Child, optional: true },
    tags: [String],
  },
});

methodTest('Validators - validateAsync validates a nested field name', async (test) => {
  Class.classes.ValidatedChild = Child;
  Class.classes.ValidatedDoc = Validated;
  const doc = new Validated({ title: 'x', one: { name: 'y' }, tags: [] });
  await doc.validateAsync({ fields: ['one.name'], simulation: false });
  await doc.validateAsync({ fields: ['one.name'] });
  doc.one.name = 1;
  const error = await rejection(() => doc.validateAsync({ fields: ['one.name'] }));
  test.equal(error.error, 'validation-error', String(error));
});

methodTest('Validators - validateAllAsync reports every error', async (test) => {
  Class.classes.ValidatedChild = Child;
  Class.classes.ValidatedDoc = Validated;
  const invalid = { title: 1, tags: null };
  const error = await rejection(() => new Validated(invalid).validateAllAsync());
  test.equal((error.details || []).map((detail) => detail.name).sort(), ['tags', 'title'], String(error));
  const classError = await rejection(() => Validated.validateAllAsync(invalid));
  test.equal(classError.error, 'validation-error', String(classError));
  await new Validated({ title: 'x', tags: [] }).validateAllAsync();
});
