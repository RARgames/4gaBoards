const Errors = {
  BOARD_NOT_FOUND: { boardNotFound: 'Board not found' },
};

module.exports = {
  inputs: {
    id: {
      type: 'string',
      regex: /^[0-9]+$/,
      required: true,
    },
    subscribe: {
      type: 'boolean',
    },
  },

  exits: {
    boardNotFound: { responseType: 'notFound' },
  },

  async fn(inputs) {
    const { currentUser } = this.req;

    const { board, project } = await sails.helpers.boards.getProjectPath(inputs.id).intercept('pathNotFound', () => Errors.BOARD_NOT_FOUND);

    const isBoardMember = await sails.helpers.users.isBoardMember(currentUser.id, board.id);
    const isProjectManager = await sails.helpers.users.isProjectManager(currentUser.id, project.id);

    if (!isBoardMember && !isProjectManager) {
      throw Errors.BOARD_NOT_FOUND; // Forbidden
    }

    const boardMemberships = await sails.helpers.boards.getBoardMemberships(board.id);

    const userIds = sails.helpers.utils.mapRecords(boardMemberships, 'userId');
    const users = await sails.helpers.users.getMany(userIds);
    const sanitizedUsers = await sails.helpers.users.sanitize(users, currentUser);

    const labels = await sails.helpers.boards.getLabels(board.id);
    const customFields = await sails.helpers.boards.getCustomFields(board.id);
    const lists = await sails.helpers.boards.getLists(board.id);
    const listIds = sails.helpers.utils.mapRecords(lists);

    const mailTokensBoard = await sails.helpers.mailTokens.getMany({ boardId: board.id, ...(!isProjectManager && { userId: currentUser.id }) });
    const mailTokensLists = await sails.helpers.mailTokens.getMany({ listId: listIds, ...(!isProjectManager && { userId: currentUser.id }) });
    const mailTokens = [...mailTokensBoard, ...mailTokensLists].map((mailToken) => ({
      ...mailToken,
      projectId: project.id,
    }));

    const cards = await sails.helpers.boards.getCards(board.id);
    const cardIds = sails.helpers.utils.mapRecords(cards);

    const cardSubscriptions = await sails.helpers.cardSubscriptions.getMany({
      cardId: cardIds,
      userId: currentUser.id,
    });

    const cardMemberships = await sails.helpers.cards.getCardMemberships(cardIds);
    const cardLabels = await sails.helpers.cards.getCardLabels(cardIds);
    const cardCustomFields = await sails.helpers.cards.getCardCustomFields(cardIds);
    const tasks = await sails.helpers.cards.getTasks(cardIds);
    const taskIds = sails.helpers.utils.mapRecords(tasks);
    const taskMemberships = await sails.helpers.cards.getTaskMemberships(taskIds);
    const attachments = await sails.helpers.cards.getAttachments(cardIds);

    const isSubscribedByCardId = cardSubscriptions.reduce(
      (result, cardSubscription) => ({
        ...result,
        [cardSubscription.cardId]: true,
      }),
      {},
    );

    cards.forEach((card) => {
      card.isSubscribed = isSubscribedByCardId[card.id] || false; // eslint-disable-line no-param-reassign
    });

    if (inputs.subscribe && this.req.isSocket) {
      sails.sockets.join(this.req, `board:${board.id}`);
    }

    return {
      item: board,
      included: {
        users: sanitizedUsers,
        boardMemberships,
        labels,
        lists,
        mailTokens,
        cards,
        cardMemberships,
        cardLabels,
        tasks,
        taskMemberships,
        attachments,
        customFields,
        cardCustomFields,
        projects: [project],
      },
    };
  },
};
