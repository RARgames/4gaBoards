const Errors = {
  CARD_NOT_FOUND: { cardNotFound: 'Card not found' },
  NOT_ENOUGH_RIGHTS: { notEnoughRights: 'Not enough rights' },
  ASSIGNMENT_NOT_FOUND: { assignmentNotFound: 'Custom field assignment not found' },
};

module.exports = {
  inputs: {
    cardId: {
      type: 'string',
      regex: /^[0-9]+$/,
      required: true,
    },
    customFieldId: { type: 'string', regex: /^[0-9]+$/, required: true },
  },
  exits: {
    cardNotFound: { responseType: 'notFound' },
    notEnoughRights: { responseType: 'forbidden' },
    assignmentNotFound: { responseType: 'notFound' },
  },
  async fn(inputs) {
    const { currentUser } = this.req;
    const { card } = await sails.helpers.cards.getProjectPath(inputs.cardId).intercept('pathNotFound', () => Errors.CARD_NOT_FOUND);
    const membership = await BoardMembership.findOne({ boardId: card.boardId, userId: currentUser.id });

    if (!membership) {
      throw Errors.CARD_NOT_FOUND;
    }

    if (membership.role !== BoardMembership.Roles.EDITOR) {
      throw Errors.NOT_ENOUGH_RIGHTS;
    }

    const customField = await CustomField.findOne({ id: inputs.customFieldId, boardId: card.boardId });
    if (!customField) throw Errors.ASSIGNMENT_NOT_FOUND;

    const record = await CardCustomField.findOne({ cardId: card.id, customFieldId: customField.id });
    if (!record) throw Errors.ASSIGNMENT_NOT_FOUND;
    const item = await sails.helpers.cardCustomFields.deleteOne.with({ record, board: { id: card.boardId }, currentUser, request: this.req });
    if (!item) throw Errors.ASSIGNMENT_NOT_FOUND;
    return { item };
  },
};
