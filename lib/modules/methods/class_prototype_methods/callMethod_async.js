import { applyMethodAsync } from './applyMethod_async';

export function callMethodAsync(methodName, ...methodArgs) {
  return applyMethodAsync.call(this, methodName, methodArgs);
}
