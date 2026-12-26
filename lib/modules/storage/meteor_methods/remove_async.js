import { classRemoveAsync } from '../utils/class_remove_async';
import classRemove from '../utils/class_remove';
import { check, Match } from 'meteor/check';
import { Meteor } from 'meteor/meteor';

// Not an async function: Meteor only rolls back the writes a client stub makes
// before it returns, so the simulation has to remove synchronously.
export function removeAsync(args) {
  check(args, Match.Any);

  if (Meteor.isClient) {
    return classRemove(args);
  }

  return classRemoveAsync(args);
};
