import groupBy from 'lodash/groupBy';
import sortBy from 'lodash/sortBy';
import { createSelector as createReselectSelector } from 'reselect';

import LinkedBoardColors from '../constants/LinkedBoardColors';

export const selectLinkedBoards = createReselectSelector(
  ({ ui: { cardLinks } }) => cardLinks.boards,
  ({ ui: { cardLinks } }) => cardLinks.lists,
  ({ ui: { cardLinks } }) => cardLinks.cards,
  (boards, lists, cards) => {
    const listsByBoardId = groupBy(sortBy(lists, 'position'), 'boardId');
    const cardsByListId = groupBy(sortBy(cards, 'position'), 'listId');

    return sortBy(boards, 'position').map((board, index) => ({
      ...board,
      color: LinkedBoardColors[index % LinkedBoardColors.length],
      lists: (listsByBoardId[board.id] || []).map((list) => ({
        ...list,
        cards: cardsByListId[list.id] || [],
      })),
    }));
  },
);

// Cards can link to each other, such a pair is a single link
export const selectCardLinks = createReselectSelector(
  ({ ui: { cardLinks } }) => cardLinks.cardLinks,
  (cardLinks) => {
    const linkById = new Map();

    cardLinks.forEach(({ cardId, linkedCardId }) => {
      const cardIds = [cardId, linkedCardId].sort();
      const id = cardIds.join(':');

      linkById.set(id, { id, cardIds });
    });

    return [...linkById.values()];
  },
);

export default {
  selectLinkedBoards,
  selectCardLinks,
};
