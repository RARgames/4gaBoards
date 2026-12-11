const Errors = {
  NOT_ENOUGH_RIGHTS: { notEnoughRights: 'Not enough rights' },
  CARD_NOT_FOUND: { cardNotFound: 'Card not found' },
  CUSTOM_FIELD_NOT_FOUND: { customFieldNotFound: 'Custom Field not found' },
  CUSTOM_FIELD_ALREADY_IN_CARD: { customFieldAlreadyInCard: 'Custom field already in card' },
  INVALID_VALUE: { invalidValue: 'Invalid custom field value' },
};

module.exports = {
  inputs: {
    cardId: {
      type: 'string',
      regex: /^[0-9]+$/,
      required: true,
    },
    customFieldId: {
      type: 'string',
      regex: /^[0-9]+$/,
      required: true,
    },
    value: {
      type: 'string',
      required: true,
    },
  },

  exits: {
    notEnoughRights: { responseType: 'forbidden' },
    cardNotFound: { responseType: 'notFound' },
    customFieldNotFound: { responseType: 'notFound' },
    customFieldAlreadyInCard: { responseType: 'conflict' },
    invalidValue: { responseType: 'unprocessableEntity' },
  },

  async fn(inputs) {
    const { currentUser } = this.req;

    const { card } = await sails.helpers.cards.getProjectPath(inputs.cardId).intercept('pathNotFound', () => Errors.CARD_NOT_FOUND);

    const boardMembership = await BoardMembership.findOne({
      boardId: card.boardId,
      userId: currentUser.id,
    });

    if (!boardMembership) {
      throw Errors.CARD_NOT_FOUND; // Forbidden
    }

    if (boardMembership.role !== BoardMembership.Roles.EDITOR) {
      throw Errors.NOT_ENOUGH_RIGHTS;
    }

    const customField = await CustomField.findOne({
      id: inputs.customFieldId,
      boardId: card.boardId,
    });

    if (!customField) {
      throw Errors.CUSTOM_FIELD_NOT_FOUND;
    }

    const cardCustomField = await sails.helpers.cardCustomFields.createOne
      .with({
        values: {
          card,
          customField,
          value: inputs.value,
        },
        currentUser,
        request: this.req,
      })
      .intercept('customFieldAlreadyInCard', () => Errors.CUSTOM_FIELD_ALREADY_IN_CARD)
      .intercept('invalidValue', () => Errors.INVALID_VALUE);

    return {
      item: cardCustomField,
    };
  },
};
