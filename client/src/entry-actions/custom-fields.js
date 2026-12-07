import EntryActionTypes from '../constants/EntryActionTypes';

const addCustomFieldToCard = (cardId, customFieldId, value) => ({
  type: EntryActionTypes.CUSTOM_FIELD_TO_CARD_ADD,
  payload: {
    cardId,
    customFieldId,
    value,
  },
});

const handleCustomFieldToCardAdd = (cardCustomField, customField) => ({
  type: EntryActionTypes.CUSTOM_FIELD_TO_CARD_ADD_HANDLE,
  payload: {
    cardCustomField,
    customField,
  },
});

const updateCustomFieldValue = (cardId, customFieldId, value) => ({
  type: EntryActionTypes.CUSTOM_FIELD_VALUE_UPDATE,
  payload: {
    cardId,
    customFieldId,
    value,
  },
});

const handleCustomFieldValueUpdate = (cardCustomField) => ({
  type: EntryActionTypes.CUSTOM_FIELD_VALUE_UPDATE_HANDLE,
  payload: {
    cardCustomField,
  },
});

const removeCustomFieldFromCard = (cardId, customFieldId) => ({
  type: EntryActionTypes.CUSTOM_FIELD_FROM_CARD_REMOVE,
  payload: {
    cardId,
    customFieldId,
  },
});

const handleCustomFieldFromCardRemove = (cardCustomField) => ({
  type: EntryActionTypes.CUSTOM_FIELD_FROM_CARD_REMOVE_HANDLE,
  payload: {
    cardCustomField,
  },
});

const setCardPriority = (cardId, { definition, assignment }, value) => {
  if (!value) {
    return removeCustomFieldFromCard(cardId, definition.id);
  }
  if (assignment) {
    return updateCustomFieldValue(cardId, definition.id, value);
  }

  return addCustomFieldToCard(cardId, definition.id, value);
};

export default {
  setCardPriority,
  addCustomFieldToCard,
  handleCustomFieldToCardAdd,
  updateCustomFieldValue,
  handleCustomFieldValueUpdate,
  removeCustomFieldFromCard,
  handleCustomFieldFromCardRemove,
};
