import clientArgs from '../utils/client_args.js';
import classUpdate from '../utils/class_update.js';
import { classUpdateAsync } from '../utils/class_update_async.js';
import { check, Match } from 'meteor/check';
import { Meteor } from 'meteor/meteor';

function update(args) {
  check(args, Match.Any);

  // Meteor 3 has no sync collection calls on the server.
  if (Meteor.isServer && Meteor.isFibersDisabled) {
    return classUpdateAsync(clientArgs(args));
  }

  return classUpdate(clientArgs(args));
};

export default update;