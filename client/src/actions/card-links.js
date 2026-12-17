import ActionTypes from '../constants/ActionTypes';

const fetchCardLinks = (projectId) => ({
  type: ActionTypes.CARD_LINKS_FETCH,
  payload: {
    projectId,
  },
});

fetchCardLinks.success = (projectId, cardLinks, boards, lists, cards) => ({
  type: ActionTypes.CARD_LINKS_FETCH__SUCCESS,
  payload: {
    projectId,
    cardLinks,
    boards,
    lists,
    cards,
  },
});

fetchCardLinks.failure = (projectId, error) => ({
  type: ActionTypes.CARD_LINKS_FETCH__FAILURE,
  payload: {
    projectId,
    error,
  },
});

export default {
  fetchCardLinks,
};
