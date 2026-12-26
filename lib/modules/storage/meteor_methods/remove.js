import clientArgs from '../utils/client_args.js';
import classRemove from '../utils/class_remove.js';
import { classRemoveAsync } from '../utils/class_remove_async.js';
import { check, Match } from 'meteor/check';
import { Meteor } from 'meteor/meteor';

function remove(args) {
  check(args, Match.Any);

  // Meteor 3 has no sync collection calls on the server.
  if (Meteor.isServer && Meteor.isFibersDisabled) {
    return classRemoveAsync(clientArgs(args));
  }

  return classRemove(clientArgs(args));
};

export default remove;