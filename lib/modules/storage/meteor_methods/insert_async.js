import clientArgs from '../utils/client_args.js';
import { classInsertAsync } from '../utils/class_insert_async.js';
import classInsert from '../utils/class_insert.js';
import { check, Match } from 'meteor/check';
import { Meteor } from 'meteor/meteor';

// Not an async function: Meteor only rolls back the writes a client stub makes
// before it returns, so the simulation has to write synchronously.
export function insertAsync(args) {
  check(args, Match.Any);

  if (Meteor.isClient) {
    return classInsert(clientArgs(args));
  }

  return classInsertAsync(clientArgs(args));
};
