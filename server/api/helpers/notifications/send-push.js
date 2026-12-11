const { getActivityTransProps } = require('@4gaboards/locales/renderer');
const webPush = require('web-push');

const { getActivityScopeLabelKey, getI18nextTranslator, getLocaleByLanguage, loadRendererModules } = require('../../../utils/activity-i18n');
const { buildActionLinks, getNormalizedScope } = require('../../../utils/activity-rendering');
const { getRelatedDataEntries, resolveRelatedData } = require('../../../utils/notification-related-data');

const delay = (milliseconds) =>
  new Promise((resolve) => {
    setTimeout(resolve, milliseconds);
  });

const getActivityTranslator = async (notification, userPrefs) => {
  try {
    const rendererModules = await loadRendererModules();
    const locale = getLocaleByLanguage(rendererModules.locales, userPrefs?.language || 'en');
    const activityLocale = rendererModules.activityLocales[locale?.language] || rendererModules.activityLocales.en;
    if (!locale?.language || !activityLocale) {
      throw new Error('Activity translations are unavailable');
    }

    return await getI18nextTranslator(locale.language, activityLocale);
  } catch (error) {
    sails.log.warn(`PushNotifications: Failed to load translations for notification ${notification.id}:`, error);
    return null;
  }
};

const getActionText = (action, notification, t) => {
  if (!t) return action.type;

  try {
    const notificationAction = {
      ...action,
      isMentionedUser: [Action.Types.CARD_MENTION, Action.Types.CARD_COMMENT_MENTION].includes(action.type) && action.data?.userId === notification.userId,
    };
    const transProps = getActivityTransProps(t, notificationAction);
    if (!transProps) return action.type;

    return String(t(transProps.i18nKey, transProps.values || { action: action.type })).replace(/<[^>]+>/g, '');
  } catch (error) {
    sails.log.warn(`PushNotifications: Failed to localize notification ${notification.id}:`, error);
    return action.type;
  }
};

module.exports = {
  inputs: {
    notification: {
      type: 'ref',
      required: true,
    },
    action: {
      type: 'ref',
    },
    systemNotification: {
      type: 'ref',
    },
  },

  async fn(inputs) {
    const { pushNotificationsPublicKey, pushNotificationsPrivateKey, pushNotificationsSubject, pushNotificationsTtl } = sails.config.custom;
    if (!pushNotificationsPublicKey || !pushNotificationsPrivateKey || !pushNotificationsSubject) return;

    const [userPrefs, subscriptions] = await Promise.all([UserPrefs.findOne({ id: inputs.notification.userId }), PushSubscription.find({ userId: inputs.notification.userId })]);

    if (subscriptions.length === 0) return;

    let title = `${sails.config.custom.instanceName} - Notification`;
    let body = 'You have a new notification.';
    if (inputs.systemNotification) {
      title = inputs.systemNotification.title || title;
      body = inputs.systemNotification.content || body;
    } else if (inputs.action) {
      const { action } = inputs;
      const t = await getActivityTranslator(inputs.notification, userPrefs);
      body = getActionText(action, inputs.notification, t) || body;

      const relatedData = (await resolveRelatedData(action)) || {};
      const relatedDataEntries = getRelatedDataEntries(relatedData, t);
      const scope = getNormalizedScope(action.scope);
      const localizedScope = t ? t(getActivityScopeLabelKey(scope, Action.Scopes)) : scope;
      const relatedDataSubject = relatedDataEntries.map(({ value }) => value).join(' | ');
      const subjectScope = `[${localizedScope.toUpperCase()}] ${relatedDataSubject}`.trim();
      const notificationsLabel = t ? t('activity.notifications') : 'Notifications';
      title = `${subjectScope} - 4ga Boards ${notificationsLabel} (${sails.config.custom.instanceName})`;
    }

    webPush.setVapidDetails(pushNotificationsSubject, pushNotificationsPublicKey, pushNotificationsPrivateKey);

    await Promise.all(
      subscriptions.map(async (subscription) => {
        try {
          const clientUrl = (subscription.isMobile && sails.config.custom.mobileClientUrl) || sails.config.custom.clientUrl;
          const links = inputs.action ? buildActionLinks(inputs.action, clientUrl) : {};
          const iconUrl = new URL('4gaboards192w.png', `${sails.config.custom.clientUrl}/`).toString();
          const badgeUrl = new URL('4gaboards-badge.png', `${sails.config.custom.clientUrl}/`).toString();
          const payload = JSON.stringify({
            title,
            body,
            icon: iconUrl,
            badge: badgeUrl,
            tag: `4gaboards-notification-${inputs.notification.id}`,
            url: links.card || links.board || links.project || clientUrl,
          });

          let lastError;
          for (let attempt = 0; attempt < 3; attempt += 1) {
            try {
              // eslint-disable-next-line no-await-in-loop
              await webPush.sendNotification(
                {
                  endpoint: subscription.endpoint,
                  keys: {
                    p256dh: subscription.p256dh,
                    auth: subscription.auth,
                  },
                },
                payload,
                {
                  TTL: pushNotificationsTtl,
                  urgency: 'normal',
                },
              );
              lastError = null;
              break;
            } catch (error) {
              lastError = error;
              if (![408, 429, 500, 502, 503, 504].includes(error.statusCode) || attempt === 2) {
                break;
              }
              const retryAfter = Number(error.headers?.['retry-after']) * 1000;
              // eslint-disable-next-line no-await-in-loop
              await delay(Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter : 1000 * 2 ** attempt);
            }
          }

          if (lastError) {
            if (lastError.statusCode === 404 || lastError.statusCode === 410) {
              await PushSubscription.destroyOne({ id: subscription.id });
              sails.log.info(`PushNotifications: Removed expired subscription ${subscription.id}`);
              return;
            }

            sails.log.error(`PushNotifications: Failed to send notification ${inputs.notification.id} to subscription ${subscription.id}:`, lastError);
          }
        } catch (error) {
          sails.log.error(`PushNotifications: Failed to send notification ${inputs.notification.id} to subscription ${subscription.id}:`, error);
        }
      }),
    );
  },
};
