import { dispatchTrigger } from "../../events/utils/dispatch_trigger.js";

function triggerBeforeSave(args, dispatch = dispatchTrigger) {
  const {
    doc,
    stopOnFirstError,
    fields,
    simulation,
    forceUpdate,
    trusted,
    oldDoc
  } = args;
  // Trigger the "beforeSave" event handlers.
  return dispatch(doc, "beforeSave", {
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

export default triggerBeforeSave;
