import clientArgs from '../utils/client_args.js';
import { classUpsertAsync } from '../utils/class_upsert_async.js';
import classUpsert from '../utils/class_upsert.js';
import { check, Match } from 'meteor/check';
import { Meteor } from 'meteor/meteor';

// Not an async function: Meteor only rolls back the writes a client stub makes
// before it returns, so the simulation has to write synchronously.
export function upsertAsync(args) {
  check(args, Match.Any);

  if (Meteor.isClient) {
    return classUpsert(clientArgs(args));
  }

  return classUpsertAsync(clientArgs(args));
};
