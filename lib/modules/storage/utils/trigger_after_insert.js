import { dispatchTrigger } from "../../events/utils/dispatch_trigger.js";

function triggerAfterInsert(args, dispatch = dispatchTrigger) {
  const { doc, stopOnFirstError, fields, simulation, trusted } = args;
  // Trigger the "afterInsert" event handlers.
  return dispatch(doc, "afterInsert", {
    propagates: true,
    doc,
    stopOnFirstError,
    fields,
    simulation,
    trusted
  });
}

export default triggerAfterInsert;
