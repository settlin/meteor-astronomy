import documentValidate from '../utils/document_validate.js';
import { documentValidateAsync } from '../utils/document_validate_async.js';
import { Meteor } from 'meteor/meteor';

function validate(args) {
  // Meteor 3 has no sync collection calls on the server.
  if (Meteor.isServer && Meteor.isFibersDisabled) {
    return documentValidateAsync(args);
  }

  return documentValidate(args);
}

export default validate;
