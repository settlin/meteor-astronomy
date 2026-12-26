import { Class } from 'meteor/settlin:astronomy';
import { Meteor } from 'meteor/meteor';
import { Mongo } from 'meteor/mongo';
import { mongoTest } from './classes.js';

export const methodDocs = new Mongo.Collection('astronomy_methods_test');

export const MethodDoc = Class.create({
  name: 'MethodDoc',
  collection: methodDocs,
  secured: false,
  fields: {
    title: String,
    locked: { type: Boolean, default: false },
  },
  events: {
    // The server refuses to change a locked document; the client simulation allows it.
    beforeSave(e) {
      if (Meteor.isServer && e.currentTarget.locked) {
        e.preventDefault();
      }
    },
  },
  meteorMethods: {
    greet(first, second) {
      return `${this.title}:${first}:${second}`;
    },
    fail() {
      throw new Meteor.Error('boom');
    },
    async failLater() {
      await new Promise((resolve) => setTimeout(resolve, 5));
      throw new Meteor.Error('boom later');
    },
    failOnServer() {
      if (Meteor.isServer) {
        throw new Meteor.Error('server boom');
      }
      return 'simulated';
    },
    rename(title) {
      this.title = title;
      return this.saveAsync();
    },
  },
});

export const methodTest = (name, run) => mongoTest(name, async (test) => {
  Class.classes[MethodDoc.getName()] = MethodDoc;
  await run(test);
});

export async function rejection(run) {
  try {
    await run();
  } catch (error) {
    return error;
  }
  return {};
}
