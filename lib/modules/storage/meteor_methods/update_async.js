import clientArgs from '../utils/client_args.js';
import { classUpdateAsync } from '../utils/class_update_async.js';
import classUpdate from '../utils/class_update.js';
import { check, Match } from 'meteor/check';
import { Meteor } from 'meteor/meteor';

// Not an async function: Meteor only rolls back the writes a client stub makes
// before it returns, so the simulation has to write synchronously.
export function updateAsync(args) {
  check(args, Match.Any);

  if (Meteor.isClient) {
    return classUpdate(clientArgs(args));
  }

  return classUpdateAsync(clientArgs(args));
};
