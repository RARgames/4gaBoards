import { attr, fk } from 'redux-orm';

import ActionTypes from '../constants/ActionTypes';
import BaseModel from './BaseModel';

export default class extends BaseModel {
  static modelName = 'CardCustomField';

  static fields = {
    id: attr(),
    cardId: fk({
      to: 'Card',
      as: 'card',
      relatedName: 'cardCustomFields', // assignments belonging to that card
    }),
    customFieldId: fk({
      to: 'CustomField',
      as: 'customField',
      relatedName: 'cardCustomFields', // all assignments that use that definition, e.g. priority: high
    }),
    value: attr(),
  };

  static reducer({ type, payload }, CardCustomField) {
    switch (type) {
      case ActionTypes.SOCKET_RECONNECT_HANDLE:
        CardCustomField.all().delete();
      // fall through
      case ActionTypes.LOCATION_CHANGE_HANDLE:
      case ActionTypes.CORE_INITIALIZE:
      case ActionTypes.PROJECT_MANAGER_CREATE_HANDLE:
      case ActionTypes.BOARD_MEMBERSHIP_CREATE_HANDLE:
      case ActionTypes.BOARD_FETCH__SUCCESS:
      case ActionTypes.CARD_FETCH__SUCCESS:
      case ActionTypes.CARD_DUPLICATE__SUCCESS:
        if (payload.cardCustomFields) {
          const cardIds = (payload.cards || (payload.card ? [payload.card] : [])).map((card) => card.id);
          CardCustomField.all()
            .toModelArray()
            .filter((field) => cardIds.includes(field.cardId))
            .forEach((field) => field.delete());
          payload.cardCustomFields.forEach((field) => CardCustomField.upsert(field));
        }
        break;
      case ActionTypes.CUSTOM_FIELD_TO_CARD_ADD:
        CardCustomField.upsert(payload.cardCustomField);
        break;
      case ActionTypes.CUSTOM_FIELD_TO_CARD_ADD__SUCCESS:
        CardCustomField.withId(payload.localId)?.delete();
        CardCustomField.upsert(payload.cardCustomField);
        break;
      case ActionTypes.CUSTOM_FIELD_CARD_VALUE_UPDATE: {
        const field = CardCustomField.filter({ cardId: payload.cardId, customFieldId: payload.customFieldId }).first();
        field?.update({ value: payload.value });
        break;
      }
      case ActionTypes.CUSTOM_FIELD_CARD_VALUE_UPDATE__SUCCESS:
      case ActionTypes.CUSTOM_FIELD_TO_CARD_ADD_HANDLE:
      case ActionTypes.CUSTOM_FIELD_CARD_VALUE_UPDATE_HANDLE:
        CardCustomField.upsert(payload.cardCustomField);
        break;
      case ActionTypes.CUSTOM_FIELD_FROM_CARD_REMOVE:
        CardCustomField.filter({ cardId: payload.cardId, customFieldId: payload.customFieldId }).delete();
        break;
      case ActionTypes.CUSTOM_FIELD_FROM_CARD_REMOVE__SUCCESS:
      case ActionTypes.CUSTOM_FIELD_FROM_CARD_REMOVE_HANDLE:
        CardCustomField.withId(payload.cardCustomField.id)?.delete();
        break;
      case ActionTypes.CARD_DELETE__SUCCESS:
      case ActionTypes.CARD_DELETE_HANDLE:
        CardCustomField.filter({ cardId: payload.card.id }).delete();
        break;
      default:
    }
  }
}
