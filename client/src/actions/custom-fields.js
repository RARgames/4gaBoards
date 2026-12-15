import ActionTypes from '../constants/ActionTypes';

const addCustomFieldToCard = (cardCustomField) => ({
  type: ActionTypes.CUSTOM_FIELD_TO_CARD_ADD,
  payload: { cardCustomField },
});

addCustomFieldToCard.success = (cardCustomField, localId) => ({
  type: ActionTypes.CUSTOM_FIELD_TO_CARD_ADD__SUCCESS,
  payload: { cardCustomField, localId },
});

addCustomFieldToCard.failure = (cardId, customFieldId, error) => ({
  type: ActionTypes.CUSTOM_FIELD_TO_CARD_ADD__FAILURE,
  payload: {
    cardId,
    customFieldId,
    error,
  },
});

const handleCustomFieldToCardAdd = (cardCustomField, customField) => ({
  type: ActionTypes.CUSTOM_FIELD_TO_CARD_ADD_HANDLE,
  payload: {
    cardCustomField,
    customField,
  },
});

const updateCustomFieldValue = (cardId, customFieldId, value) => ({
  type: ActionTypes.CUSTOM_FIELD_CARD_VALUE_UPDATE,
  payload: {
    cardId,
    customFieldId,
    value,
  },
});

updateCustomFieldValue.success = (cardCustomField) => ({
  type: ActionTypes.CUSTOM_FIELD_CARD_VALUE_UPDATE__SUCCESS,
  payload: {
    cardCustomField,
  },
});

updateCustomFieldValue.failure = (cardId, customFieldId, error) => ({
  type: ActionTypes.CUSTOM_FIELD_CARD_VALUE_UPDATE__FAILURE,
  payload: {
    cardId,
    customFieldId,
    error,
  },
});

const handleCustomFieldValueUpdate = (cardCustomField) => ({
  type: ActionTypes.CUSTOM_FIELD_CARD_VALUE_UPDATE_HANDLE,
  payload: {
    cardCustomField,
  },
});

const removeCustomFieldFromCard = (cardId, customFieldId) => ({
  type: ActionTypes.CUSTOM_FIELD_FROM_CARD_REMOVE,
  payload: {
    cardId,
    customFieldId,
  },
});

removeCustomFieldFromCard.success = (cardCustomField) => ({
  type: ActionTypes.CUSTOM_FIELD_FROM_CARD_REMOVE__SUCCESS,
  payload: {
    cardCustomField,
  },
});

removeCustomFieldFromCard.failure = (cardId, customFieldId, error) => ({
  type: ActionTypes.CUSTOM_FIELD_FROM_CARD_REMOVE__FAILURE,
  payload: {
    cardId,
    customFieldId,
    error,
  },
});

const handleCustomFieldFromCardRemove = (cardCustomField) => ({
  type: ActionTypes.CUSTOM_FIELD_FROM_CARD_REMOVE_HANDLE,
  payload: {
    cardCustomField,
  },
});

export default {
  addCustomFieldToCard,
  handleCustomFieldToCardAdd,
  updateCustomFieldValue,
  handleCustomFieldValueUpdate,
  removeCustomFieldFromCard,
  handleCustomFieldFromCardRemove,
};
