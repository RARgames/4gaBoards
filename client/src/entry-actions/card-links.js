import EntryActionTypes from '../constants/EntryActionTypes';

const fetchCardLinksInCurrentProject = () => ({
  type: EntryActionTypes.CARD_LINKS_IN_CURRENT_PROJECT_FETCH,
  payload: {},
});

const openLinkedCard = (cardId, boardId) => ({
  type: EntryActionTypes.LINKED_CARD_OPEN,
  payload: {
    cardId,
    boardId,
  },
});

export default {
  fetchCardLinksInCurrentProject,
  openLinkedCard,
};
