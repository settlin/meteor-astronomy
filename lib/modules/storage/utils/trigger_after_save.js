import { dispatchTrigger } from "../../events/utils/dispatch_trigger.js";

function triggerAfterSave(args, dispatch = dispatchTrigger) {
  const {
    doc,
    stopOnFirstError,
    fields,
    simulation,
    forceUpdate,
    trusted,
    oldDoc
  } = args;
  // Trigger the "afterSave" event handlers.
  return dispatch(doc, "afterSave", {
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

export default triggerAfterSave;
