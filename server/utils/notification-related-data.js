const { getNormalizedScope } = require('./activity-rendering');

const resolveRelatedData = async (action) => {
  if (!action) {
    return null;
  }
  const scope = getNormalizedScope(action.scope);
  if (![Action.Scopes.CARD, Action.Scopes.LIST, Action.Scopes.BOARD, Action.Scopes.USER].includes(scope)) {
    return null;
  }

  let list = null;
  let card = null;
  let board = null;
  let project = null;
  let userAccount = null;

  if (scope === Action.Scopes.CARD && action.cardId) {
    card = await Card.findOne({ id: action.cardId });
  }

  if (scope === Action.Scopes.CARD && action.listId) {
    list = await List.findOne({ id: action.listId });
  }

  if ([Action.Scopes.CARD, Action.Scopes.LIST].includes(scope) && action.boardId) {
    board = await Board.findOne({ id: action.boardId });
  }

  if ([Action.Scopes.CARD, Action.Scopes.LIST, Action.Scopes.BOARD].includes(scope) && action.projectId) {
    project = await Project.findOne({ id: action.projectId });
  }

  if (scope === Action.Scopes.USER && action.userAccountId) {
    userAccount = await User.findOne({ id: action.userAccountId });
  }

  return {
    userName: userAccount?.name || null,
    cardName: card?.name || null,
    listName: list?.name || null,
    boardName: board?.name || null,
    projectName: project?.name || null,
  };
};

const getRelatedDataEntries = (relatedData, t) =>
  [
    { key: 'userName', labelKey: 'activity.user' },
    { key: 'cardName', labelKey: 'activity.card' },
    { key: 'listName', labelKey: 'activity.list' },
    { key: 'boardName', labelKey: 'activity.board' },
    { key: 'projectName', labelKey: 'activity.project' },
  ]
    .filter(({ key }) => relatedData[key] != null)
    .map(({ key, labelKey }) => {
      const label = t ? t(labelKey) : labelKey.split('.').pop();
      let value = relatedData[key];

      if (key === 'listName' && t && typeof value === 'string') {
        value = t(value, { defaultValue: value });
      }
      return { key, label, value };
    });

module.exports = {
  getRelatedDataEntries,
  resolveRelatedData,
};
