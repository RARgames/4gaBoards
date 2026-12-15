import { eventChannel } from 'redux-saga';
import { call, fork, put, race, select, take } from 'redux-saga/effects';

import actions from '../../../actions';
import api from '../../../api';
import EntryActionTypes from '../../../constants/EntryActionTypes';
import entryActions from '../../../entry-actions';
import i18n from '../../../i18n';
import selectors from '../../../selectors';
import { initializeHyperDX, setHyperDXUserInfo } from '../../../utils/hyperdx-init';
import { getPushNotificationsPromptKey, getPushNotificationsSubscriptionData, isPushNotificationSupported } from '../../../utils/push-notifications';
import request from '../request';
import requests from '../requests';

const createPushPermissionChannel = (promptKey) =>
  eventChannel((emit) => {
    const handleClick = (event) => {
      try {
        if (event.target instanceof window.Element && event.target.closest('[data-push-notification-control]')) return;
        if (window.localStorage.getItem(promptKey)) return;
        window.localStorage.setItem(promptKey, 'true');
        emit({ permission: window.Notification.requestPermission() });
      } catch (error) {
        emit({ error });
      }
    };

    document.addEventListener('click', handleClick, true);
    return () => document.removeEventListener('click', handleClick, true);
  });

export function* reconcilePushNotificationsSubscription(userId, available) {
  try {
    const subscription = yield call(getPushNotificationsSubscriptionData);
    if (subscription) {
      yield call(request, api.subscribePushNotifications, subscription);
      yield put(actions.updatePushNotificationsDevice(true));
      return;
    }

    if (!available || !isPushNotificationSupported() || window.Notification.permission === 'denied') return;

    const promptKey = getPushNotificationsPromptKey(userId);
    if (window.localStorage.getItem(promptKey)) return;
    const channel = yield call(createPushPermissionChannel, promptKey);
    try {
      const { result } = yield race({
        result: take(channel),
        changed: take(EntryActionTypes.CURRENT_USER_PUSH_NOTIFICATIONS_UPDATE),
      });
      if (!result) return;
      if (result.error) throw result.error;

      const { permission } = yield race({
        permission: call(() => result.permission),
        changed: take(EntryActionTypes.CURRENT_USER_PUSH_NOTIFICATIONS_UPDATE),
      });
      if (permission === 'granted') {
        yield put(entryActions.updateCurrentUserPushNotifications(true));
      }
    } finally {
      channel.close();
    }
  } catch (error) {
    console.error('Failed to reconcile push notification subscription:', error); // eslint-disable-line no-console
  }
}

export function* initializeCore() {
  const {
    user,
    board,
    users,
    projects,
    projectManagers,
    projectMemberships,
    boards,
    boardMemberships,
    labels,
    lists,
    mailTokens,
    cards,
    comments,
    core,
    cardMemberships,
    cardLabels,
    tasks,
    taskMemberships,
    attachments,
    activities,
    notifications,
    userPrefs,
    apiClients,
    boardTemplates,
    customFields,
    cardCustomFields,
  } = yield call(requests.fetchCore); // TODO: handle error

  yield call(i18n.changeLanguage, userPrefs.language);
  yield call(i18n.loadCoreLocale);

  setHyperDXUserInfo(user.id, user.email, user.username);

  yield put(
    actions.initializeCore(
      user,
      board,
      users,
      projects,
      projectManagers,
      projectMemberships,
      boards,
      boardMemberships,
      labels,
      lists,
      mailTokens,
      cards,
      comments,
      core,
      cardMemberships,
      cardLabels,
      tasks,
      taskMemberships,
      attachments,
      activities,
      notifications,
      userPrefs,
      apiClients,
      boardTemplates,
      customFields,
      cardCustomFields,
    ),
  );

  yield fork(reconcilePushNotificationsSubscription, user.id, core.item.pushNotificationsAvailable);
}

export function* changeCoreLanguage(language) {
  if (language === null) {
    yield call(i18n.detectLanguage);
    yield call(i18n.loadCoreLocale);
    yield call(i18n.changeLanguage, i18n.resolvedLanguage);
  } else {
    yield call(i18n.loadCoreLocale, language);
    yield call(i18n.changeLanguage, language);
  }
}

export function* logout(invalidateAccessToken = true) {
  if (invalidateAccessToken) {
    yield put(actions.logout.invalidateAccessToken());

    try {
      yield call(request, api.deleteCurrentAccessToken);
    } catch {} // eslint-disable-line no-empty
  }

  yield put(actions.logout());
  yield take();
}

export function* fetchCoreSettingsPublic() {
  const { item: coreSettings } = yield call(api.getCoreSettingsPublic);

  const { hyperdxEnabled, hyperdxApiKey, hyperdxInstanceName, hyperdxTracePropagationTargets, otelUrl, otelUrlFormat } = coreSettings;
  initializeHyperDX(hyperdxEnabled, hyperdxApiKey, hyperdxInstanceName, hyperdxTracePropagationTargets, otelUrl, otelUrlFormat);

  yield put(actions.fetchCoreSettingsPublic(coreSettings));
}

export function* updateCoreSettings(data) {
  const currentCoreSettings = yield select(selectors.selectCoreSettings);
  yield put(actions.updateCoreSettings(data));

  let core;
  try {
    ({ item: core } = yield call(request, api.updateCoreSettings, data));
  } catch (error) {
    yield put(actions.updateCoreSettings.failure(error, currentCoreSettings));
    return;
  }

  yield put(actions.updateCoreSettings.success(core));
}

export function* handleCoreSettingsUpdate(data) {
  const { ssoUrls } = yield select(selectors.selectCoreSettings); // Preserve existing ssoUrls - might contain url for another client, we only accept the update directly from the user
  yield put(actions.handleCoreSettingsUpdate({ ...data, ssoUrls }));
}

export default {
  initializeCore,
  changeCoreLanguage,
  logout,
  fetchCoreSettingsPublic,
  updateCoreSettings,
  handleCoreSettingsUpdate,
};
