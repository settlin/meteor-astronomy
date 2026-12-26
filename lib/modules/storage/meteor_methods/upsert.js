import clientArgs from '../utils/client_args.js';
import classUpsert from '../utils/class_upsert.js';
import { classUpsertAsync } from '../utils/class_upsert_async.js';
import { check, Match } from 'meteor/check';
import { Meteor } from 'meteor/meteor';

function upsert(args) {
  check(args, Match.Any);

  // Meteor 3 has no sync collection calls on the server.
  if (Meteor.isServer && Meteor.isFibersDisabled) {
    return classUpsertAsync(clientArgs(args));
  }

  return classUpsert(clientArgs(args));
};

export default upsert;