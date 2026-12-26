import AstroClass from '../../../core/class';

// Runs a model method with sync reads, for Meteor 2 and for client stubs.
function execute(args) {
  const {
    className,
    rawDoc,
    methodName,
    methodArgs
  } = args;

  const Class = AstroClass.get(className);
  let doc;
  if (rawDoc._id) {
    doc = Class.findOne(rawDoc._id);
  }
  if (doc) {
    doc.set(rawDoc);
  }
  else {
    doc = new Class(rawDoc, {
      clone: false
    });
  }

  // Get a method from the class. In some cases method may not be present,
  // because it might be defined only on the server.
  const method = Class.getMeteorMethod(methodName);
  if (!method) {
    return;
  }

  return method.apply(doc, methodArgs);
}

export default execute;
