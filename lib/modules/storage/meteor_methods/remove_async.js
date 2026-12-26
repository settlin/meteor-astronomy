import clientArgs from '../utils/client_args.js';
import { classRemoveAsync } from '../utils/class_remove_async.js';
import classRemove from '../utils/class_remove.js';
import { check, Match } from 'meteor/check';
import { Meteor } from 'meteor/meteor';

// Not an async function: Meteor only rolls back the writes a client stub makes
// before it returns, so the simulation has to write synchronously.
export function removeAsync(args) {
  check(args, Match.Any);

  if (Meteor.isClient) {
    return classRemove(clientArgs(args));
  }

  return classRemoveAsync(clientArgs(args));
};
