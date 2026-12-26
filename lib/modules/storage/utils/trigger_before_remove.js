import { dispatchTrigger } from "../../events/utils/dispatch_trigger.js";

function triggerBeforeRemove(args, dispatch = dispatchTrigger) {
  const { doc, simulation, trusted } = args;
  // Trigger the "beforeRemove" event handlers.
  return dispatch(doc, "beforeRemove", {
    cancelable: true,
    propagates: true,
    doc,
    simulation,
    trusted
  });
}

export default triggerBeforeRemove;
