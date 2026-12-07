import { ORM } from 'redux-orm';

import {
  Activity,
  ApiClient,
  Attachment,
  Board,
  BoardMembership,
  BoardTemplate,
  Card,
  CardCustomField,
  Comment,
  Core,
  CustomField,
  Label,
  List,
  MailToken,
  Notification,
  Project,
  ProjectManager,
  Task,
  User,
  UserPrefs,
} from './models';

const orm = new ORM({
  stateSelector: (state) => state.orm,
});

orm.register(
  User,
  UserPrefs,
  Project,
  ProjectManager,
  Board,
  BoardMembership,
  BoardTemplate,
  Label,
  List,
  MailToken,
  Card,
  Comment,
  Core,
  Task,
  Attachment,
  Activity,
  Notification,
  ApiClient,
  CardCustomField,
  CustomField,
);

export default orm;
