// Arguments of the "/Astronomy/*" methods come from the caller. "trusted" is set
// only by the package's own server code, which does not go through the methods.
function clientArgs(args) {
  return { ...args, trusted: false };
}

export default clientArgs;
