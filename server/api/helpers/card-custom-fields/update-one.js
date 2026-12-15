module.exports = {
  inputs: {
    record: { type: 'ref', required: true },
    customField: { type: 'ref', required: true },
    card: { type: 'ref', required: true },
    value: { type: 'ref', required: true },
    currentUser: { type: 'ref', required: true },
    skipMetaUpdate: { type: 'boolean', defaultsTo: false },
    request: { type: 'ref' },
  },
  exits: {
    invalidValue: {},
    invalidAssignment: {},
  },
  async fn(inputs) {
    const { record, customField, card, value, currentUser, skipMetaUpdate } = inputs;
    if (record.cardId !== card.id || record.customFieldId !== customField.id || card.boardId !== customField.boardId) {
      throw 'invalidAssignment';
    }
    if (!sails.helpers.customFields.isValidValue(customField, value)) {
      throw 'invalidValue';
    }

    const cardCustomField = await CardCustomField.updateOne(record.id).set({ value, updatedById: currentUser.id });
    if (cardCustomField) {
      sails.sockets.broadcast(`board:${card.boardId}`, 'cardCustomFieldUpdate', { item: cardCustomField }, inputs.request);
      await sails.helpers.cards.updateMeta.with({ id: card.id, currentUser, skipMetaUpdate });
    }
    return cardCustomField;
  },
};
