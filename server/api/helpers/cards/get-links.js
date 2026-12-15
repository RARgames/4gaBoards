const CARD_URL_REGEX = /\/cards\/([0-9]+)/g;

const getLinkedCardIds = (text) => [...(text || '').matchAll(CARD_URL_REGEX)].map((match) => match[1]);

module.exports = {
  inputs: {
    cards: {
      type: 'ref',
      required: true,
    },
  },

  // Cards are linked by card URLs in descriptions, task names and comments. Only links between the given cards are returned
  async fn(inputs) {
    const cardIds = sails.helpers.utils.mapRecords(inputs.cards);
    const tasks = await sails.helpers.tasks.getMany({ cardId: cardIds });
    const comments = await sails.helpers.comments.getMany({ cardId: cardIds, deletedAt: null });

    const texts = [
      ...inputs.cards.map((card) => ({ cardId: card.id, text: card.description })),
      ...tasks.map((task) => ({ cardId: task.cardId, text: task.name })),
      ...comments.map((comment) => ({ cardId: comment.cardId, text: comment.data.text })),
    ];

    const availableCardIds = new Set(cardIds);
    const cardLinks = texts.flatMap(({ cardId, text }) =>
      getLinkedCardIds(text)
        .filter((linkedCardId) => linkedCardId !== cardId && availableCardIds.has(linkedCardId))
        .map((linkedCardId) => ({ cardId, linkedCardId })),
    );

    return _.uniqBy(cardLinks, ({ cardId, linkedCardId }) => `${cardId}:${linkedCardId}`);
  },
};
