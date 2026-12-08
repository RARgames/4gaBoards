import { call, fork, put, select, take } from 'redux-saga/effects';

import actions from '../../../actions';
import api from '../../../api';
import i18n from '../../../i18n';
import selectors from '../../../selectors';
import { initializeHyperDX, setHyperDXUserInfo } from '../../../utils/hyperdx-init';
import { getPushNotificationsSubscriptionData } from '../../../utils/push-notifications';
import request from '../request';
import requests from '../requests';

function* reconcilePushNotificationsSubscription() {
  try {
    const subscription = yield call(getPushNotificationsSubscriptionData);
    if (!subscription) return;

    const { item } = yield call(request, api.getPushNotificationsStatus, subscription.endpoint);
    if (!item) {
      yield call(request, api.subscribePushNotifications, subscription);
    }

    yield put(actions.updatePushNotificationsDevice(true));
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
    ),
  );

  yield fork(reconcilePushNotificationsSubscription);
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
  yield put(actions.handleCoreSettingsUpdate(data));
}

export default {
  initializeCore,
  changeCoreLanguage,
  logout,
  fetchCoreSettingsPublic,
  updateCoreSettings,
  handleCoreSettingsUpdate,
};
