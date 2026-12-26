import { dispatchTrigger } from "../../events/utils/dispatch_trigger.js";

function triggerBeforeInsert(args, dispatch = dispatchTrigger) {
  const { doc, stopOnFirstError, fields, simulation, trusted } = args;
  // Trigger the "beforeInsert" event handlers.
  return dispatch(doc, "beforeInsert", {
    cancelable: true,
    propagates: true,
    doc,
    stopOnFirstError,
    fields,
    simulation,
    trusted
  });
}

export default triggerBeforeInsert;
