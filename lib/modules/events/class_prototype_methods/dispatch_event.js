import _isArray from 'lodash/isArray';
import Event from '../event.js';
import throwParseError from '../../core/utils/throw_parse_error.js';
import { default as AstroClass } from '../../../core/class.js';
import { Match } from 'meteor/check';

function returnFromDispatchEvent(event) {
  // If an event is cancelable and it had been canceled with the
  // "preventDefault" method call, then we return false.
  if (event.cancelable) {
    return !event.defaultPrevented;
  }
  return true;
}

// Runs the handlers of a document and of its nested documents, and yields what
// each one returns. The caller decides whether to wait before the next handler
// runs; the event flags are read only after it resumes the generator.
function* runHandlers(doc, event) {
  const Class = doc.constructor;

  if (!Match.test(event, Event)) {
    throwParseError([{
        'class': Class.getName()
      }, {
        'method': 'dispatchEvent'
      },
      'The first argument has to be an event object'
    ]);
  }

  // Attach a document to the event as a target.
  if (event.target === null) {
    event.target = doc;
  }
  if (event.currentTarget === null) {
    event.currentTarget = doc;
  }

  // Get all event handlers of a given type.
  const eventHandlers = Class.getEvents(event.type);

  // Lengths are read once, so what a handler appends does not run in this
  // dispatch.
  for (let i = 0, length = eventHandlers.length; i < length; i++) {
    yield eventHandlers[i](event);

    // Stop execution of the following event handlers, if a flag is set.
    if (event.immediatePropagationStopped) {
      break;
    }
  }

  // If propagation was stopped or bubbling is turned off, then we don't go
  // deeper into nested fields.
  if (event.propagationStopped || !event.propagates) {
    return;
  }

  // Object fields.
  for (const field of Class.getObjectFields()) {
    const value = doc[field.name];
    if (value instanceof AstroClass) {
      event.currentTarget = value;
      yield* runHandlers(value, event);
    }
  }

  // List fields.
  for (const field of Class.getListFields()) {
    const value = doc[field.name];
    if (field.isClass && _isArray(value)) {
      for (let i = 0, length = value.length; i < length; i++) {
        const element = value[i];
        if (element instanceof AstroClass) {
          event.currentTarget = element;
          yield* runHandlers(element, event);
        }
      }
    }
  }
}

function dispatchEvent(event) {
  for (const result of runHandlers(this, event)) {
    // The sync API does not wait for handlers.
  }

  return returnFromDispatchEvent(event);
}

// Like "dispatchEvent", but waits for a handler that returns a promise before
// running the next one. Sync handlers run without a pause between them.
export async function dispatchEventAsync(doc, event) {
  for (const result of runHandlers(doc, event)) {
    if (result && typeof result.then === 'function') {
      await result;
    }
  }

  return returnFromDispatchEvent(event);
}

export default dispatchEvent;
