import { Match, check } from 'meteor/check';
import { Meteor } from 'meteor/meteor';
import execute from '../utils/execute';
import { astronomyExecuteAsync } from './astronomyExecuteAsync';

function astronomyExecute(args = {}) {
  check(args, Match.Any);

  // Meteor 3 has no sync collection calls on the server.
  if (Meteor.isServer && Meteor.isFibersDisabled) {
    return astronomyExecuteAsync(args);
  }

  return execute(args);
}

export default astronomyExecute;
