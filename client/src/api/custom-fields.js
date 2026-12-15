import socket from './socket';

/* Actions */

const createCardCustomField = (cardId, customFieldId, value, headers) => socket.post(`/cards/${cardId}/custom-fields`, { customFieldId, value }, headers);

const updateCardCustomField = (cardId, customFieldId, value, headers) => socket.patch(`/cards/${cardId}/custom-fields/${customFieldId}`, { value }, headers);

const deleteCardCustomField = (cardId, customFieldId, headers) => socket.delete(`/cards/${cardId}/custom-fields/${customFieldId}`, undefined, headers);

export default {
  createCardCustomField,
  updateCardCustomField,
  deleteCardCustomField,
};
