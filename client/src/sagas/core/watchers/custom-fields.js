import { all, takeEvery } from 'redux-saga/effects';

import EntryActionTypes from '../../../constants/EntryActionTypes';
import services from '../services';

export default function* customFieldsWatchers() {
  yield all([
    takeEvery(EntryActionTypes.CUSTOM_FIELD_TO_CARD_ADD, ({ payload: { cardId, customFieldId, value } }) => services.addCustomFieldToCard(cardId, customFieldId, value)),
    takeEvery(EntryActionTypes.CUSTOM_FIELD_TO_CARD_ADD_HANDLE, ({ payload: { cardCustomField, customField } }) => services.handleCustomFieldToCardAdd(cardCustomField, customField)),
    takeEvery(EntryActionTypes.CUSTOM_FIELD_VALUE_UPDATE, ({ payload: { cardId, customFieldId, value } }) => services.updateCustomFieldValue(cardId, customFieldId, value)),
    takeEvery(EntryActionTypes.CUSTOM_FIELD_VALUE_UPDATE_HANDLE, ({ payload: { cardCustomField } }) => services.handleCustomFieldValueUpdate(cardCustomField)),
    takeEvery(EntryActionTypes.CUSTOM_FIELD_FROM_CARD_REMOVE, ({ payload: { cardId, customFieldId } }) => services.removeCustomFieldFromCard(cardId, customFieldId)),
    takeEvery(EntryActionTypes.CUSTOM_FIELD_FROM_CARD_REMOVE_HANDLE, ({ payload: { cardCustomField } }) => services.handleCustomFieldFromCardRemove(cardCustomField)),
  ]);
}
