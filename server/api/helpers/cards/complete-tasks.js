module.exports = {
  inputs: {
    card: {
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
    request: {
      type: 'ref',
    },
  },

  async fn(inputs) {
    const { card, board, currentUser, request } = inputs;
    const userPrefs = await UserPrefs.findOne(currentUser.id);

    if (userPrefs && !userPrefs.completeTasksWithCard) {
      return [];
    }

    const tasks = await Task.find({
      cardId: card.id,
      isCompleted: false,
    });

    const completedTasks = await Promise.all(
      tasks.map((task) =>
        sails.helpers.tasks.updateOne.with({
          record: task,
          values: {
            isCompleted: true,
          },
          board,
          currentUser,
          request,
          skipMetaUpdate: true,
          skipStatsUpdate: true,
        }),
      ),
    );

    if (completedTasks.length > 0) {
      await sails.helpers.cards.updateMeta.with({ id: card.id, currentUser });
    }

    return completedTasks;
  },
};
