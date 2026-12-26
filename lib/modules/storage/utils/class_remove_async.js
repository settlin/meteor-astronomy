import AstroClass from '../../../core/class.js';
import alreadyInSimulation from './already_in_simulation.js';
import throwIfSelectorIsNotId from './throw_if_selector_is_not_id.js';
import documentRemoveAsync from './document_remove_async.js';
import { Meteor } from 'meteor/meteor';

export async function classRemoveAsync(args = {}) {
  const {
    className,
    selector,
    options,
    simulation = true,
    trusted = false
  } = args;

  // Stop execution, if we are not on the server, when the "simulation" flag is
  // not set.
  if (!simulation && !Meteor.isServer) {
    return;
  }

  // Throw exception if we are trying to perform an operation on more than one
  // document at once and it's not trusted call.
  if (!trusted && !alreadyInSimulation()) {
    throwIfSelectorIsNotId(selector, 'remove');
  }

  const Class = AstroClass.get(className);
  // Get all documents matching selector.
  const docs = await Class.find(selector, options).fetchAsync();
  // Prepare result of the method execution.
  let result = 0;

  for (const doc of docs) {
    // Update a document.
    result += await documentRemoveAsync({
      doc,
      simulation,
      trusted
    });
  }

  return result;
};
