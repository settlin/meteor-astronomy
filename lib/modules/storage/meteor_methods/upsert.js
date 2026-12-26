import clientArgs from '../utils/client_args.js';
import classUpsert from '../utils/class_upsert.js';
import { check, Match } from 'meteor/check';

function upsert(args) {
  check(args, Match.Any);

  return classUpsert(clientArgs(args));
};

export default upsert;