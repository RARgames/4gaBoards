import ActionTypes from '../../constants/ActionTypes';

const initialState = {
  projectId: null,
  isFetching: false,
  error: null,
  cardLinks: [],
  boards: [],
  lists: [],
  cards: [],
};

// eslint-disable-next-line default-param-last
export default (state = initialState, { type, payload }) => {
  switch (type) {
    case ActionTypes.PROJECT_CARD_LINKS_FETCH:
      return {
        ...(payload.id === state.projectId ? state : initialState),
        projectId: payload.id,
        isFetching: true,
        error: null,
      };
    case ActionTypes.PROJECT_CARD_LINKS_FETCH__SUCCESS:
      if (payload.id !== state.projectId) {
        return state;
      }

      return {
        ...state,
        isFetching: false,
        cardLinks: payload.cardLinks,
        boards: payload.boards,
        lists: payload.lists,
        cards: payload.cards,
      };
    case ActionTypes.PROJECT_CARD_LINKS_FETCH__FAILURE:
      if (payload.id !== state.projectId) {
        return state;
      }

      return {
        ...state,
        isFetching: false,
        error: payload.error,
      };
    case ActionTypes.LOGOUT__ACCESS_TOKEN_INVALIDATE:
    case ActionTypes.LOGOUT:
      return initialState;
    default:
      return state;
  }
};
