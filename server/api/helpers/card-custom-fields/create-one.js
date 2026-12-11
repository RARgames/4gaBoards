const valuesValidator = (values) =>
  _.isPlainObject(values) && _.isPlainObject(values.card) && _.isPlainObject(values.customField) && values.card.boardId === values.customField.boardId && !_.isUndefined(values.value);

module.exports = {
  inputs: {
    values: {
      type: 'ref',
      custom: valuesValidator,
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

  exits: {
    customFieldAlreadyInCard: {},
    invalidValue: {},
  },

  async fn(inputs) {
    const { values, currentUser, skipMetaUpdate } = inputs;

    const isValid = await sails.helpers.customFields.isValidValue(values.customField, values.value);
    if (!isValid) {
      throw 'invalidValue';
    }

    const cardCustomField = await CardCustomField.create({
      cardId: values.card.id,
      customFieldId: values.customField.id,
      value: values.value,
      createdById: currentUser.id,
    })
      .intercept('E_UNIQUE', 'customFieldAlreadyInCard')
      .fetch();

    if (cardCustomField) {
      sails.sockets.broadcast(`board:${values.card.boardId}`, 'cardCustomFieldCreate', { item: cardCustomField }, inputs.request);

      await sails.helpers.cards.updateMeta.with({ id: cardCustomField.cardId, currentUser, skipMetaUpdate });
    }

    return cardCustomField;
  },
};
