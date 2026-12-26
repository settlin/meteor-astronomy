import { dispatchTrigger } from "../../events/utils/dispatch_trigger.js";

function triggerBeforeUpdate(args, dispatch = dispatchTrigger) {
  const {
    doc,
    stopOnFirstError,
    fields,
    simulation,
    forceUpdate,
    trusted,
    oldDoc
  } = args;
  // Trigger the "beforeUpdate" event handlers.
  return dispatch(doc, "beforeUpdate", {
    cancelable: true,
    propagates: true,
    doc,
    stopOnFirstError,
    fields,
    simulation,
    forceUpdate,
    trusted,
    oldDoc
  });
}

export default triggerBeforeUpdate;
