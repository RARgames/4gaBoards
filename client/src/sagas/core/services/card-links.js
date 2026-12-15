import { call, put, select, take } from 'redux-saga/effects';

import actions from '../../../actions';
import api from '../../../api';
import ActionTypes from '../../../constants/ActionTypes';
import Paths from '../../../constants/Paths';
import selectors from '../../../selectors';
import { withPathView } from '../../../utils/path-view';
import request from '../request';
import { goToCard, goToPath } from './router';

export function* fetchCardLinks(projectId) {
  yield put(actions.fetchCardLinks(projectId));

  let cardLinks;
  let boards;
  let lists;
  let cards;

  try {
    ({
      items: cardLinks,
      included: { boards, lists, cards },
    } = yield call(request, api.getCardLinks, projectId));
  } catch (error) {
    yield put(actions.fetchCardLinks.failure(projectId, error));
    return;
  }

  yield put(actions.fetchCardLinks.success(projectId, cardLinks, boards, lists, cards));
}

export function* fetchCardLinksInCurrentProject() {
  const { projectId } = yield select(selectors.selectPath);

  yield call(fetchCardLinks, projectId);
}

export function* openLinkedCard(cardId, boardId) {
  const card = yield select(selectors.selectCardById, cardId);

  // Cards are fetched together with their board, so the board has to be opened first
  if (!card) {
    const view = yield select(selectors.selectPathView);

    yield call(goToPath, withPathView(Paths.BOARDS.replace(':id', boardId), view));
    yield take(ActionTypes.LOCATION_CHANGE_HANDLE);

    const { boardId: currentBoardId } = yield select(selectors.selectPath);

    // User could have left the board while it was being fetched
    if (currentBoardId !== boardId) {
      return;
    }
  }

  yield call(goToCard, cardId);
}

export default {
  fetchCardLinks,
  fetchCardLinksInCurrentProject,
  openLinkedCard,
};
