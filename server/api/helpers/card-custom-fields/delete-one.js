module.exports = {
  inputs: {
    record: {
      type: 'ref',
      required: true,
    },
    board: {
      type: 'ref',
      required: true,
    },
    currentUser: {
      type: 'ref',
      required: true,
    },
    skipMetaUpdate: {
      type: 'boolean',
      defaultsTo: false,
    },
    request: {
      type: 'ref',
    },
  },

  async fn(inputs) {
    const cardCustomField = await CardCustomField.destroyOne(inputs.record.id);
    if (cardCustomField) {
      sails.sockets.broadcast(
        `board:${inputs.board.id}`,
        'cardCustomFieldDelete',
        {
          item: cardCustomField,
        },
        inputs.request,
      );

      await sails.helpers.cards.updateMeta.with({ id: cardCustomField.cardId, currentUser: inputs.currentUser, skipMetaUpdate: inputs.skipMetaUpdate });
    }
    return cardCustomField;
  },
};
