import ActionTypes from '../../constants/ActionTypes';

const initialState = {
  projectId: null,
  isFetching: null,
  error: null,
  cardLinks: [],
  boards: [],
  lists: [],
  cards: [],
};

// eslint-disable-next-line default-param-last
export default (state = initialState, { type, payload }) => {
  switch (type) {
    case ActionTypes.LOGOUT__ACCESS_TOKEN_INVALIDATE:
      return initialState;
    case ActionTypes.CARD_LINKS_FETCH:
      return {
        ...(payload.projectId === state.projectId ? state : initialState), // Keep showing the previous data while refetching
        projectId: payload.projectId,
        isFetching: true,
        error: null,
      };
    case ActionTypes.CARD_LINKS_FETCH__SUCCESS:
      if (payload.projectId !== state.projectId) {
        return state; // Response for the previously opened project
      }

      return {
        ...state,
        ...payload,
        isFetching: false,
      };
    case ActionTypes.CARD_LINKS_FETCH__FAILURE:
      if (payload.projectId !== state.projectId) {
        return state;
      }

      return {
        ...state,
        isFetching: false,
        error: payload.error,
      };
    default:
      return state;
  }
};
