import { all, call, put, select } from 'redux-saga/effects';

import actions from '../../../actions';
import api from '../../../api';
import selectors from '../../../selectors';
import { createLocalId } from '../../../utils/local-id';
import request from '../request';
import { addLabelToCard } from './labels';
import { goToBoard, goToCard } from './router';
import { addUserToCard } from './users';

const capitalizeCardTitle = (name) => {
  const firstCharacter = Array.from(name)[0];
  return firstCharacter ? firstCharacter.toUpperCase() + name.slice(firstCharacter.length) : name;
};

let descriptionOpenHandler = null;

export const registerDescriptionOpenHandler = (fn) => {
  descriptionOpenHandler = fn;
};

export function* createCard(listId, data, autoOpen, index) {
  const { boardId } = yield select(selectors.selectListById, listId);
  const { autoCapitalizeCardTitle } = yield select(selectors.selectCurrentUserPrefs);

  const nextData = {
    ...data,
    name: autoCapitalizeCardTitle ? capitalizeCardTitle(data.name) : data.name,
    position: yield select(selectors.selectNextCardPosition, listId, index),
  };
  const { isCompleted = false, ...requestData } = nextData;

  const localId = yield call(createLocalId);

  yield put(
    actions.createCard({
      ...requestData,
      isCompleted,
      boardId,
      listId,
      id: localId,
    }),
  );

  let card;
  try {
    ({ item: card } = yield call(request, api.createCard, listId, nextData));
  } catch (error) {
    yield put(actions.createCard.failure(localId, error));
    return;
  }

  yield put(actions.createCard.success(localId, card));

  if (autoOpen) {
    yield call(goToCard, card.id);
    setTimeout(() => {
      if (typeof descriptionOpenHandler === 'function') {
        descriptionOpenHandler();
      }
    }, 0);
  }

  const { labelIds = [], userIds = [] } = nextData;
  yield all([...labelIds.map((labelId) => call(addLabelToCard, labelId, card.id)), ...userIds.map((userId) => call(addUserToCard, userId, card.id))]);
}

export function* handleCardCreate(card) {
  yield put(actions.handleCardCreate(card));
}

export function* createCardMention(id, userId) {
  yield call(request, api.createCardMention, id, userId);
}

export function* updateCard(id, data) {
  yield put(actions.updateCard(id, data));

  let card;
  let tasks;
  try {
    ({ item: card, included: { tasks } = {} } = yield call(request, api.updateCard, id, data));
  } catch (error) {
    yield put(actions.updateCard.failure(id, error));
    return;
  }

  yield put(actions.updateCard.success(card));
  if (tasks) {
    yield all(tasks.map((task) => put(actions.handleTaskUpdate(task))));
  }
}

export function* updateCurrentCard(data) {
  const { cardId } = yield select(selectors.selectPath);

  yield call(updateCard, cardId, data);
}

// TODO: handle card transfer
export function* handleCardUpdate(card) {
  yield put(actions.handleCardUpdate(card));
}

export function* markCardCompleted(id, isCompleted) {
  yield put(actions.updateCard(id, { isCompleted }));

  let card;
  let tasks;
  try {
    ({ item: card, included: { tasks } = {} } = yield call(request, api.markCardCompleted, id, isCompleted));
  } catch (error) {
    yield put(actions.updateCard.failure(id, error));
    return;
  }

  yield put(actions.updateCard.success(card));
  if (tasks) {
    yield all(tasks.map((task) => put(actions.handleTaskUpdate(task))));
  }
}

export function* markCurrentCardCompleted(isCompleted) {
  const { cardId } = yield select(selectors.selectPath);

  yield call(markCardCompleted, cardId, isCompleted);
}

export function* moveCard(id, listId, index) {
  const position = yield select(selectors.selectNextCardPosition, listId, index, id, true); // index = undefined for last position in list after move

  yield call(updateCard, id, {
    listId,
    position,
  });
}

export function* moveCurrentCard(listId, index) {
  const { cardId } = yield select(selectors.selectPath);

  yield call(moveCard, cardId, listId, index);
}

// eslint-disable-next-line no-unused-vars
export function* transferCard(id, boardId, listId, index) {
  const { cardId: currentCardId, boardId: currentBoardId } = yield select(selectors.selectPath);
  const position = yield select(selectors.selectNextCardPosition, listId, undefined, id); // index = undefined for last position in list after transfer

  if (id === currentCardId) {
    yield call(goToBoard, currentBoardId);
  }

  yield call(updateCard, id, {
    boardId,
    listId,
    position,
  });
}

export function* transferCurrentCard(boardId, listId, index) {
  const { cardId } = yield select(selectors.selectPath);

  yield call(transferCard, cardId, boardId, listId, index);
}

export function* duplicateCard(id) {
  yield put(actions.duplicateCard(id));

  let card;
  let tasks;
  let taskMemberships;
  let attachments;
  let cardMemberships;
  let cardLabels;
  let coverAttachmentId;
  let cardCustomFields;
  try {
    ({
      item: card,
      included: { tasks, taskMemberships, attachments, cardMemberships, cardLabels, coverAttachmentId, cardCustomFields },
    } = yield call(request, api.duplicateCard, id));
  } catch (error) {
    yield put(actions.duplicateCard.failure(id, error));
    return;
  }

  yield put(actions.duplicateCard.success(card, tasks, taskMemberships, attachments, cardMemberships, cardLabels, coverAttachmentId, cardCustomFields));
}

export function* duplicateCurrentCard() {
  const { cardId } = yield select(selectors.selectPath);

  yield call(duplicateCard, cardId);
}

export function* handleCardDuplicate(card) {
  yield put(actions.handleCardDuplicate(card));
}

export function* deleteCard(id) {
  const { cardId, boardId } = yield select(selectors.selectPath);

  if (id === cardId) {
    yield call(goToBoard, boardId);
  }

  yield put(actions.deleteCard(id));

  let card;
  try {
    ({ item: card } = yield call(request, api.deleteCard, id));
  } catch (error) {
    yield put(actions.deleteCard.failure(id, error));
    return;
  }

  yield put(actions.deleteCard.success(card));
}

export function* deleteCurrentCard() {
  const { cardId } = yield select(selectors.selectPath);

  yield call(deleteCard, cardId);
}

export function* handleCardDelete(card) {
  const { cardId, boardId } = yield select(selectors.selectPath);

  if (card.id === cardId) {
    yield call(goToBoard, boardId);
  }

  yield put(actions.handleCardDelete(card));
}

export default {
  registerDescriptionOpenHandler,
  createCard,
  handleCardCreate,
  createCardMention,
  updateCard,
  updateCurrentCard,
  handleCardUpdate,
  markCardCompleted,
  markCurrentCardCompleted,
  moveCard,
  moveCurrentCard,
  transferCard,
  transferCurrentCard,
  duplicateCard,
  duplicateCurrentCard,
  handleCardDuplicate,
  deleteCard,
  deleteCurrentCard,
  handleCardDelete,
};
