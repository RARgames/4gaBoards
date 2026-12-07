import { attr, fk } from 'redux-orm';

import ActionTypes from '../constants/ActionTypes';
import BaseModel from './BaseModel';

export default class extends BaseModel {
  static modelName = 'CustomField';

  static fields = {
    id: attr(),
    boardId: fk({
      to: 'Board',
      as: 'board',
      relatedName: 'customFields',
    }),
    name: attr(),
    description: attr(),
    color: attr(),
    type: attr(),
    preset: attr(),
    createdAt: attr(),
    createdById: fk({
      to: 'User',
      as: 'createdBy',
      relatedName: 'createdCustomFields',
    }),
    updatedAt: attr(),
    updatedById: fk({
      to: 'User',
      as: 'updatedBy',
      relatedName: 'updatedCustomFields',
    }),
  };

  static reducer({ type, payload }, CustomField) {
    switch (type) {
      case ActionTypes.LOCATION_CHANGE_HANDLE:
      case ActionTypes.CORE_INITIALIZE:
      case ActionTypes.PROJECT_MANAGER_CREATE_HANDLE:
      case ActionTypes.BOARD_MEMBERSHIP_CREATE_HANDLE:
        if (payload.customFields) {
          payload.customFields.forEach((customField) => {
            CustomField.upsert(customField); // load fetched state
          });
        }
        break;
      case ActionTypes.SOCKET_RECONNECT_HANDLE:
        CustomField.all().delete(); // clear (potentially stale) local state first
        if (payload.customFields) {
          payload.customFields.forEach((customField) => {
            CustomField.upsert(customField); // load fetched state
          });
        }
        break;
      case ActionTypes.BOARD_FETCH__SUCCESS:
        payload.customFields?.forEach((customField) => CustomField.upsert(customField));
        break;
      case ActionTypes.CUSTOM_FIELD_TO_CARD_ADD_HANDLE:
        if (payload.customField) {
          CustomField.upsert(payload.customField);
        }
        break;
      default:
    }
  }
}
