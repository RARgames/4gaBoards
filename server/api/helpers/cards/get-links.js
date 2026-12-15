const CARD_URL_REGEX = /\/cards\/([0-9]+)(?![0-9])/g;

const extractCardIds = (text) => {
  if (!_.isString(text) || !text.includes('/cards/')) {
    return [];
  }

  return [...text.matchAll(CARD_URL_REGEX)].map((match) => match[1]);
};

module.exports = {
  inputs: {
    cards: {
      type: 'ref',
      required: true,
    },
  },

  // Cards reference each other by pasting a card URL (…/cards/<id>) into a description, a task or a comment.
  // Returns one link per referencing/referenced pair, limited to the cards passed in.
  async fn(inputs) {
    const cardIds = sails.helpers.utils.mapRecords(inputs.cards);
    const cardIdSet = new Set(cardIds);
    const pairs = new Map();

    const addLinks = (cardId, text) => {
      extractCardIds(text).forEach((linkedCardId) => {
        if (linkedCardId === cardId || !cardIdSet.has(linkedCardId)) {
          return;
        }

        const key = `${cardId}:${linkedCardId}`;

        if (!pairs.has(key)) {
          pairs.set(key, { cardId, linkedCardId });
        }
      });
    };

    if (cardIds.length === 0) {
      return [];
    }

    inputs.cards.forEach((card) => addLinks(card.id, card.description));

    const tasks = await sails.helpers.tasks.getMany({ cardId: cardIds });
    tasks.forEach((task) => addLinks(task.cardId, task.name));

    const comments = await sails.helpers.comments.getMany({ cardId: cardIds, deletedAt: null });
    comments.forEach((comment) => addLinks(comment.cardId, comment.data && comment.data.text));

    return [...pairs.values()];
  },
};
