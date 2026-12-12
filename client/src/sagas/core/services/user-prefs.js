import { put, call, select } from 'redux-saga/effects';

import actions from '../../../actions';
import api from '../../../api';
import selectors from '../../../selectors';
import { getPushNotificationsEndpoint, getPushNotificationsPromptKey, subscribeToPushNotifications, unsubscribeFromPushNotifications } from '../../../utils/push-notifications';
import request from '../request';
import { changeCoreLanguage } from './core';

export function* updateCurrentUserPrefs(data) {
  const currentUserId = yield select(selectors.selectCurrentUserId);
  const oldUserPrefs = yield select(selectors.selectCurrentUserPrefs);

  yield put(actions.updateUserPrefs(currentUserId, data));
  if ('language' in data) {
    yield call(changeCoreLanguage, data.language);
  }

  let userPrefs;
  try {
    ({ item: userPrefs } = yield call(request, api.updateUserPrefs, currentUserId, data));
  } catch (error) {
    yield put(actions.updateUserPrefs.failure(error, oldUserPrefs));
    return;
  }

  yield put(actions.updateUserPrefs.success(userPrefs));
}

export function* handleUserPrefsUpdate(userPrefs) {
  const oldUserPrefs = yield select(selectors.selectCurrentUserPrefs);
  if (userPrefs.language !== oldUserPrefs.language) {
    yield call(changeCoreLanguage, userPrefs.language);
  }

  yield put(actions.handleUserPrefsUpdate(userPrefs));
}

export function* updateCurrentUserPushNotifications(enabled) {
  const currentUserId = yield select(selectors.selectCurrentUserId);
  try {
    window.localStorage.setItem(getPushNotificationsPromptKey(currentUserId), 'true');
  } catch (error) {
    console.error('Failed to remember push notification preference:', error); // eslint-disable-line no-console
  }

  const oldEnabled = yield select(selectors.selectIsPushNotificationsEnabled);
  yield put(actions.updatePushNotificationsDevice(enabled));

  if (enabled) {
    try {
      const { pushNotificationsPublicKey } = yield select(selectors.selectCoreSettings);
      const subscription = yield call(subscribeToPushNotifications, pushNotificationsPublicKey);
      yield call(request, api.subscribePushNotifications, subscription);
    } catch (error) {
      console.error('Failed to enable push notification subscription:', error); // eslint-disable-line no-console
      yield put(actions.updatePushNotificationsDevice(oldEnabled));
    }
  } else {
    try {
      const endpoint = yield call(getPushNotificationsEndpoint);
      if (endpoint) {
        yield call(request, api.unsubscribePushNotifications, endpoint);
        yield call(unsubscribeFromPushNotifications);
      }
    } catch (error) {
      console.error('Failed to remove push notification subscription:', error); // eslint-disable-line no-console
      yield put(actions.updatePushNotificationsDevice(oldEnabled));
    }
  }
}

export default {
  updateCurrentUserPrefs,
  handleUserPrefsUpdate,
  updateCurrentUserPushNotifications,
};
