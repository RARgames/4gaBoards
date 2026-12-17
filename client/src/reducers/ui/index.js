import { combineReducers } from 'redux';

import authenticateForm from './authenticate-form';
import cardLinks from './card-links';
import projectCreateForm from './project-create-form';
import registerForm from './register-form';
import userCreateForm from './user-create-form';

export default combineReducers({
  authenticateForm,
  cardLinks,
  projectCreateForm,
  registerForm,
  userCreateForm,
});
