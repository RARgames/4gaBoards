import { call, put } from 'redux-saga/effects';

import actions from '../../../actions';
import api from '../../../api';
import { createLocalId } from '../../../utils/local-id';
import request from '../request';

export function* addCustomFieldToCard(cardId, customFieldId, value) {
  const localId = yield call(createLocalId);

  yield put(
    actions.addCustomFieldToCard({
      id: localId,
      cardId,
      customFieldId,
      value,
    }),
  );

  let cardCustomField;
  try {
    ({ item: cardCustomField } = yield call(request, api.createCardCustomField, cardId, customFieldId, value));
  } catch (error) {
    yield put(actions.addCustomFieldToCard.failure(cardId, customFieldId, error));
    return;
  }

  yield put(actions.addCustomFieldToCard.success(cardCustomField, localId));
}

export function* handleCustomFieldToCardAdd(cardCustomField, customField) {
  yield put(actions.handleCustomFieldToCardAdd(cardCustomField, customField));
}

export function* updateCustomFieldValue(cardId, customFieldId, value) {
  yield put(actions.updateCustomFieldValue(cardId, customFieldId, value));

  let cardCustomField;
  try {
    ({ item: cardCustomField } = yield call(request, api.updateCardCustomField, cardId, customFieldId, value));
  } catch (error) {
    yield put(actions.updateCustomFieldValue.failure(cardId, customFieldId, error));
    return;
  }
  yield put(actions.updateCustomFieldValue.success(cardCustomField));
}

export function* handleCustomFieldValueUpdate(cardCustomField) {
  yield put(actions.handleCustomFieldValueUpdate(cardCustomField));
}

export function* removeCustomFieldFromCard(cardId, customFieldId) {
  yield put(actions.removeCustomFieldFromCard(cardId, customFieldId));

  let cardCustomField;
  try {
    ({ item: cardCustomField } = yield call(request, api.deleteCardCustomField, cardId, customFieldId));
  } catch (error) {
    yield put(actions.removeCustomFieldFromCard.failure(cardId, customFieldId, error));
    return;
  }
  yield put(actions.removeCustomFieldFromCard.success(cardCustomField));
}

export function* handleCustomFieldFromCardRemove(cardCustomField) {
  yield put(actions.handleCustomFieldFromCardRemove(cardCustomField));
}

export default {
  addCustomFieldToCard,
  handleCustomFieldToCardAdd,
  updateCustomFieldValue,
  handleCustomFieldValueUpdate,
  removeCustomFieldFromCard,
  handleCustomFieldFromCardRemove,
};
