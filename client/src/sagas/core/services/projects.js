import { call, put, select, take } from 'redux-saga/effects';

import actions from '../../../actions';
import api from '../../../api';
import ActionTypes from '../../../constants/ActionTypes';
import Paths from '../../../constants/Paths';
import selectors from '../../../selectors';
import { withPathView } from '../../../utils/path-view';
import request from '../request';
import { updateProjectMembership } from './project-memberships';
import { goToBoard, goToCard, goToPath, goToProject, goToRoot } from './router';

export function* createProject(data) {
  yield put(actions.createProject(data));

  let project;
  let projectManagers;

  try {
    ({
      item: project,
      included: { projectManagers },
    } = yield call(request, api.createProject, data));
  } catch (error) {
    yield put(actions.createProject.failure(error));
    return;
  }

  yield put(actions.createProject.success(project, projectManagers));
  yield call(goToProject, project.id);
}

export function* handleProjectCreate({ id }) {
  let project;
  let users;
  let projectManagers;
  let boards;
  let boardMemberships;

  try {
    ({
      item: project,
      included: { users, projectManagers, boards, boardMemberships },
    } = yield call(request, api.getProject, id));
  } catch {
    return;
  }

  yield put(actions.handleProjectCreate(project, users, projectManagers, boards, boardMemberships));
}

export function* updateProject(id, data) {
  yield put(actions.updateProject(id, data));

  let project;
  try {
    ({ item: project } = yield call(request, api.updateProject, id, data));
  } catch (error) {
    yield put(actions.updateProject.failure(id, error));
    return;
  }

  yield put(actions.updateProject.success(project));
}

export function* updateCurrentProject(data) {
  const { projectId } = yield select(selectors.selectPath);

  yield call(updateProject, projectId, data);
}

export function* handleProjectUpdate(project) {
  yield put(actions.handleProjectUpdate(project));
}

export function* moveProject(id, index) {
  const position = yield select(selectors.selectNextProjectPosition, index, id);

  yield call(updateProjectMembership, id, { position });
}

export function* updateProjectBackgroundImage(id, data) {
  yield put(actions.updateProjectBackgroundImage(id));

  let project;
  try {
    ({ item: project } = yield call(request, api.updateProjectBackgroundImage, id, data));
  } catch (error) {
    yield put(actions.updateProjectBackgroundImage.failure(id, error));
    return;
  }

  yield put(actions.updateProjectBackgroundImage.success(project));
}

export function* updateCurrentProjectBackgroundImage(data) {
  const { projectId } = yield select(selectors.selectPath);

  yield call(updateProjectBackgroundImage, projectId, data);
}

export function* deleteProject(id) {
  const { projectId } = yield select(selectors.selectPath);

  if (id === projectId) {
    yield call(goToRoot);
  }

  yield put(actions.deleteProject(id));

  let project;
  try {
    ({ item: project } = yield call(request, api.deleteProject, id));
  } catch (error) {
    yield put(actions.deleteProject.failure(id, error));
    return;
  }

  yield put(actions.deleteProject.success(project));
}

export function* deleteCurrentProject() {
  const { projectId } = yield select(selectors.selectPath);

  yield call(deleteProject, projectId);
}

export function* handleProjectDelete(project) {
  const { projectId } = yield select(selectors.selectPath);

  if (project.id === projectId) {
    yield call(goToRoot);
  }

  yield put(actions.handleProjectDelete(project));
}

export function* importGettingStartedProject(data, userRequested = false) {
  yield put(actions.importGettingStartedProject(data));

  let project;
  let projectManagers;
  let boards;
  let boardMemberships;

  try {
    ({
      item: project,
      included: { projectManagers, boards, boardMemberships },
    } = yield call(request, api.importGettingStartedProject, data));
  } catch (error) {
    yield put(actions.importGettingStartedProject.failure(error));
    return;
  }

  yield put(actions.importGettingStartedProject.success(project, projectManagers, boards, boardMemberships));
  if (userRequested && boards.length > 0) {
    yield call(goToBoard, boards[0].id);
  }
}

export function* fetchProjectCardLinks(id) {
  yield put(actions.fetchProjectCardLinks(id));

  let cardLinks;
  let boards;
  let lists;
  let cards;

  try {
    ({
      items: cardLinks,
      included: { boards, lists, cards },
    } = yield call(request, api.getProjectCardLinks, id));
  } catch (error) {
    yield put(actions.fetchProjectCardLinks.failure(id, error));
    return;
  }

  yield put(actions.fetchProjectCardLinks.success(id, cardLinks, boards, lists, cards));
}

export function* fetchCurrentProjectCardLinks() {
  const { projectId } = yield select(selectors.selectPath);

  if (projectId) {
    yield call(fetchProjectCardLinks, projectId);
  }
}

// Cards of a board are loaded together with the board, so a card of another board needs its board first
export function* openLinkedCard(cardId, boardId) {
  if (!(yield select(selectors.selectCardById, cardId))) {
    const view = yield select(selectors.selectPathView);

    yield call(goToPath, withPathView(Paths.BOARDS.replace(':id', boardId), view));
    yield take(ActionTypes.LOCATION_CHANGE_HANDLE);

    const { boardId: currentBoardId } = yield select(selectors.selectPath);

    if (currentBoardId !== boardId || !(yield select(selectors.selectCardById, cardId))) {
      return;
    }
  }

  yield call(goToCard, cardId);
}

export default {
  createProject,
  handleProjectCreate,
  updateProject,
  updateCurrentProject,
  handleProjectUpdate,
  moveProject,
  updateProjectBackgroundImage,
  updateCurrentProjectBackgroundImage,
  deleteProject,
  deleteCurrentProject,
  handleProjectDelete,
  importGettingStartedProject,
  fetchProjectCardLinks,
  fetchCurrentProjectCardLinks,
  openLinkedCard,
};
