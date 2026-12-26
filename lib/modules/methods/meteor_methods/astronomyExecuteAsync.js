import AstroClass from '../../../core/class';
import { Match, check } from 'meteor/check';
import { Meteor } from 'meteor/meteor';
import execute from '../utils/execute';

// Not an async function: Meteor only rolls back the writes a client stub makes
// before it returns, so the simulation has to read and write synchronously.
export function astronomyExecuteAsync(args = {}) {
  check(args, Match.Any);

  if (Meteor.isClient) {
    try {
      return execute(args);
    } catch (error) {
      // The server still runs the method and its result reaches the caller.
      return Promise.reject(error);
    }
  }

  return executeAsync(args);
}

async function executeAsync(args) {
  const {
    className,
    rawDoc,
    methodName,
    methodArgs
  } = args;

  const Class = AstroClass.get(className);
  let doc;
  if (rawDoc._id) {
    doc = await Class.findOneAsync(rawDoc._id);
  }
  if (doc) {
    doc.set(rawDoc);
  }
  else {
    doc = new Class(rawDoc, {
      clone: false
    });
  }

  // Get a method from the class. In some cases method may not be present,
  // because it might be defined only on the server.
  const method = Class.getMeteorMethod(methodName);
  if (!method) {
    return;
  }

  return method.apply(doc, methodArgs);
}
