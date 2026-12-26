import clientArgs from '../utils/client_args.js';
import classInsert from '../utils/class_insert.js';
import { classInsertAsync } from '../utils/class_insert_async.js';
import { check, Match } from 'meteor/check';
import { Meteor } from 'meteor/meteor';

function insert(args) {
  check(args, Match.Any);

  // Meteor 3 has no sync collection calls on the server.
  if (Meteor.isServer && Meteor.isFibersDisabled) {
    return classInsertAsync(clientArgs(args));
  }

  return classInsert(clientArgs(args));
};

export default insert;