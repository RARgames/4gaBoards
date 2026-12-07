import EntryActionTypes from '../constants/EntryActionTypes';

const addCustomFieldToCard = (cardId, customFieldId, value) => ({
  type: EntryActionTypes.CUSTOM_FIELD_TO_CARD_ADD,
  payload: {
    cardId,
    customFieldId,
    value,
  },
});

const handleAddCustomFieldToCard = (cardCustomField) => ({
  type: EntryActionTypes.CUSTOM_FIELD_TO_CARD_ADD_HANDLE,
  payload: {
    cardCustomField,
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

const handleUpdateCustomFieldValue = (cardCustomField) => ({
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

const handleRemoveCustomFieldFromCard = (cardCustomField) => ({
  type: EntryActionTypes.CUSTOM_FIELD_FROM_CARD_REMOVE_HANDLE,
  payload: {
    cardCustomField,
  },
});

export default {
  addCustomFieldToCard,
  handleAddCustomFieldToCard,
  updateCustomFieldValue,
  handleUpdateCustomFieldValue,
  removeCustomFieldFromCard,
  handleRemoveCustomFieldFromCard,
};
