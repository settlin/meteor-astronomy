import { Class } from 'meteor/settlin:astronomy';
import { Mongo } from 'meteor/mongo';

// A named collection is stored in MongoDB. The other tests use in-memory
// collections, which accept sync calls even on a Meteor 3 server.
export const docs = new Mongo.Collection('astronomy_mongo_test');

export const events = [];
const record = (name) => () => events.push(name);

export const MongoDoc = Class.create({
  name: 'MongoDoc',
  collection: docs,
  secured: false,
  fields: {
    title: String,
    count: { type: Number, default: 0 },
  },
  events: {
    beforeSave: record('beforeSave'),
    beforeInsert: record('beforeInsert'),
    afterInsert: record('afterInsert'),
    beforeUpdate: record('beforeUpdate'),
    afterUpdate: record('afterUpdate'),
    afterSave: record('afterSave'),
    beforeRemove: record('beforeRemove'),
    afterRemove: record('afterRemove'),
  },
});

// Reports a rejected promise as a test failure.
export const mongoTest = (name, run) => Tinytest.addAsync(name, async (test) => {
  // tests that call reset() empty the class registry
  Class.classes[MongoDoc.getName()] = MongoDoc;
  try {
    await run(test);
  } catch (error) {
    test.fail({ type: 'exception', message: String(error && error.stack || error) });
  }
});
