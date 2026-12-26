import clientArgs from '../utils/client_args.js';
import classUpdate from '../utils/class_update.js';
import { check, Match } from 'meteor/check';

function update(args) {
  check(args, Match.Any);

  return classUpdate(clientArgs(args));
};

export default update;