import { all, takeEvery } from 'redux-saga/effects';

import EntryActionTypes from '../../../constants/EntryActionTypes';
import services from '../services';

export default function* cardLinksWatchers() {
  yield all([
    takeEvery(EntryActionTypes.CARD_LINKS_IN_CURRENT_PROJECT_FETCH, () => services.fetchCardLinksInCurrentProject()),
    takeEvery(EntryActionTypes.LINKED_CARD_OPEN, ({ payload: { cardId, boardId } }) => services.openLinkedCard(cardId, boardId)),
  ]);
}
