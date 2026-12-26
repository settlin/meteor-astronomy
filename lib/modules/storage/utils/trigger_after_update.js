import { dispatchTrigger } from "../../events/utils/dispatch_trigger.js";

function triggerAfterUpdate(args, dispatch = dispatchTrigger) {
  const {
    doc,
    stopOnFirstError,
    fields,
    simulation,
    forceUpdate,
    trusted,
    oldDoc
  } = args;
  // Trigger the "afterUpdate" event handlers.
  return dispatch(doc, "afterUpdate", {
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

export default triggerAfterUpdate;
