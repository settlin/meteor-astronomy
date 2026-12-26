import { dispatchTrigger } from "../../events/utils/dispatch_trigger.js";

function triggerAfterRemove(args, dispatch = dispatchTrigger) {
  const { doc, simulation, trusted } = args;
  // Trigger the "afterRemove" event handlers.
  return dispatch(doc, "afterRemove", {
    propagates: true,
    doc,
    simulation,
    trusted
  });
}

export default triggerAfterRemove;
