const { getActivityTransProps } = require('@4gaboards/locales/renderer');
const webPush = require('web-push');

const { getI18nextTranslator, getLocaleByLanguage, loadRendererModules } = require('../../../utils/activity-i18n');
const { buildActionLinks } = require('../../../utils/activity-rendering');

const getActionBody = async (action, notification, userPrefs) => {
  try {
    const rendererModules = await loadRendererModules();
    const locale = getLocaleByLanguage(rendererModules.locales, userPrefs?.language || 'en');
    const activityLocale = rendererModules.activityLocales[locale?.language] || rendererModules.activityLocales.en;
    if (!locale?.language || !activityLocale) return action.type;

    const t = await getI18nextTranslator(locale.language, activityLocale);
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
    let url = sails.config.custom.clientUrl;

    if (inputs.systemNotification) {
      title = inputs.systemNotification.title;
      body = inputs.systemNotification.content || body;
    } else if (inputs.action) {
      body = await getActionBody(inputs.action, inputs.notification, userPrefs);
      const links = buildActionLinks(inputs.action, sails.config.custom.clientUrl);
      url = links.card || links.board || links.project || url;
    }

    const iconUrl = new URL('4gaboards192w.png', `${sails.config.custom.clientUrl}/`).toString();
    const badgeUrl = new URL('4gaboards-badge.png', `${sails.config.custom.clientUrl}/`).toString();
    const payload = JSON.stringify({
      title,
      body,
      icon: iconUrl,
      badge: badgeUrl,
      tag: `4gaboards-notification-${inputs.notification.id}`,
      url,
    });

    webPush.setVapidDetails(pushNotificationsSubject, pushNotificationsPublicKey, pushNotificationsPrivateKey);

    await Promise.all(
      subscriptions.map(async (subscription) => {
        try {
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
        } catch (error) {
          if (error.statusCode === 404 || error.statusCode === 410) {
            await PushSubscription.destroyOne({ id: subscription.id });
            sails.log.info(`PushNotifications: Removed expired subscription ${subscription.id}`);
            return;
          }

          sails.log.error(`PushNotifications: Failed to send notification ${inputs.notification.id} to subscription ${subscription.id}:`, error);
        }
      }),
    );
  },
};
