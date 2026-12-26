import clientArgs from '../utils/client_args.js';
import classRemove from '../utils/class_remove.js';
import { check, Match } from 'meteor/check';

function remove(args) {
  check(args, Match.Any);

  return classRemove(clientArgs(args));
};

export default remove;