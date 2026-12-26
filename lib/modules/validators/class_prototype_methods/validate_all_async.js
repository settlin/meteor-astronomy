import _extend from 'lodash/extend';

export async function validateAllAsync(options = {}) {
  let doc = this;
  let Class = doc.constructor;

  _extend(options, {
    fields: Class.getValidationOrder(),
    stopOnFirstError: false
  });

  return doc.validateAsync(options);
}

export default validateAllAsync;
