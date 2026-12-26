// The stub of an async model method or validation returns a promise. The server
// result is what reaches the caller, so a rejection of the simulation must not
// be reported as unhandled.
function handleStubPromise(result) {
  if (result && typeof result.then === 'function') {
    result.then(undefined, () => {});
  }
  return result;
}

export default handleStubPromise;
