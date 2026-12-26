import { Meteor } from 'meteor/meteor';
import Event from '../event.js';
import { dispatchEventAsync } from '../class_prototype_methods/dispatch_event.js';

// Only a cancelable event can be refused.
function throwIfPrevented(allowed, eventName) {
  if (!allowed) {
    throw new Meteor.Error('prevented', 'Operation prevented', { eventName });
  }
}

export function dispatchTrigger(doc, eventName, data) {
  throwIfPrevented(doc.dispatchEvent(new Event(eventName, data)), eventName);
}

export async function dispatchTriggerAsync(doc, eventName, data) {
  throwIfPrevented(await dispatchEventAsync(doc, new Event(eventName, data)), eventName);
}
