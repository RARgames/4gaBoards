const Errors = {
  CARD_NOT_FOUND: { cardNotFound: 'Card not found' },
  NOT_ENOUGH_RIGHTS: { notEnoughRights: 'Not enough rights' },
  ASSIGNMENT_NOT_FOUND: { assignmentNotFound: 'Custom field assignment not found' },
  INVALID_VALUE: { invalidValue: 'Invalid custom field value' },
};

module.exports = {
  inputs: {
    cardId: { type: 'string', regex: /^[0-9]+$/, required: true },
    customFieldId: { type: 'string', regex: /^[0-9]+$/, required: true },
    value: { type: 'string', required: true },
  },
  exits: {
    cardNotFound: { responseType: 'notFound' },
    notEnoughRights: { responseType: 'forbidden' },
    assignmentNotFound: { responseType: 'notFound' },
    invalidValue: { responseType: 'unprocessableEntity' },
  },
  async fn(inputs) {
    const { currentUser } = this.req;
    const { card } = await sails.helpers.cards.getProjectPath(inputs.cardId).intercept('pathNotFound', () => Errors.CARD_NOT_FOUND);
    const membership = await BoardMembership.findOne({ boardId: card.boardId, userId: currentUser.id });

    if (!membership) throw Errors.CARD_NOT_FOUND;
    if (membership.role !== BoardMembership.Roles.EDITOR) throw Errors.NOT_ENOUGH_RIGHTS;

    const customField = await CustomField.findOne({ id: inputs.customFieldId, boardId: card.boardId });
    if (!customField) {
      throw Errors.ASSIGNMENT_NOT_FOUND;
    }

    const record = await CardCustomField.findOne({ cardId: card.id, customFieldId: customField.id });
    if (!record) {
      throw Errors.ASSIGNMENT_NOT_FOUND;
    }

    const item = await sails.helpers.cardCustomFields.updateOne
      .with({ record, customField, card, value: inputs.value, currentUser, request: this.req })
      .intercept('invalidValue', () => Errors.INVALID_VALUE)
      .intercept('invalidAssignment', () => Errors.ASSIGNMENT_NOT_FOUND);

    if (!item) {
      throw Errors.ASSIGNMENT_NOT_FOUND;
    }

    return { item };
  },
};
