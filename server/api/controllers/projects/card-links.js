const Errors = {
  PROJECT_NOT_FOUND: { projectNotFound: 'Project not found' },
};

module.exports = {
  inputs: {
    id: {
      type: 'string',
      regex: /^[0-9]+$/,
      required: true,
    },
  },

  exits: {
    projectNotFound: { responseType: 'notFound' },
  },

  async fn(inputs) {
    const { currentUser } = this.req;

    const project = await Project.findOne(inputs.id);

    if (!project) {
      throw Errors.PROJECT_NOT_FOUND;
    }

    let boards = await sails.helpers.projects.getBoards(project.id);
    let boardIds = sails.helpers.utils.mapRecords(boards);

    const isProjectManager = await sails.helpers.users.isProjectManager(currentUser.id, project.id);

    if (!isProjectManager) {
      const boardMemberships = await sails.helpers.boardMemberships.getMany({
        boardId: boardIds,
        userId: currentUser.id,
      });

      if (boardMemberships.length === 0) {
        throw Errors.PROJECT_NOT_FOUND; // Forbidden
      }

      boardIds = sails.helpers.utils.mapRecords(boardMemberships, 'boardId');
      boards = boards.filter((board) => boardIds.includes(board.id));
    }

    const lists = boardIds.length > 0 ? await sails.helpers.boards.getLists(boardIds) : [];
    const cards = boardIds.length > 0 ? await sails.helpers.boards.getCards(boardIds) : [];
    const cardLinks = await sails.helpers.cards.getLinks(cards);

    return {
      items: cardLinks,
      included: {
        boards: boards.map((board) => _.pick(board, ['id', 'projectId', 'name', 'position'])),
        lists: lists.map((list) => _.pick(list, ['id', 'boardId', 'name', 'position', 'isCompleted'])),
        cards: cards.map((card) => _.pick(card, ['id', 'boardId', 'listId', 'name', 'position', 'isCompleted', 'dueDate'])),
      },
    };
  },
};
