import { Meteor } from 'meteor/meteor';
import handleStubPromise from './handle_stub_promise';

const callMeteorMethod = (Class, methodName, methodArgs, callback) => {
  const Collection = Class.getCollection();
  let connection = Collection && Collection._connection;
  if (!connection && (!Collection || !Collection._name)) {
    connection = Meteor.connection || Meteor.server;
  }
  // Prepare meteor method options.
  const methodOptions = {
    throwStubExceptions: true,
    returnStubValue: true
	};
  const result = connection.apply(methodName, methodArgs, methodOptions, callback);
  // On the server this is the result of the method itself, left to the caller.
  return Meteor.isClient ? handleStubPromise(result) : result;
};

export default callMeteorMethod;
