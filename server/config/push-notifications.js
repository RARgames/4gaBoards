const validator = require('validator');
const webPush = require('web-push');

const isValidSubject = (subject) => {
  if (!_.isString(subject) || subject.length === 0) {
    return false;
  }

  if (subject.startsWith('mailto:')) {
    return validator.isEmail(subject.slice('mailto:'.length));
  }

  return validator.isURL(subject, {
    protocols: ['https'],
    require_protocol: true,
  });
};

const setupPushNotifications = async () => {
  try {
    const configuredPublicKey = sails.config.custom.pushNotificationsPublicKey;
    const configuredPrivateKey = sails.config.custom.pushNotificationsPrivateKey;
    const configuredSubject = sails.config.custom.pushNotificationsSubject;

    if (!isValidSubject(configuredSubject)) {
      sails.log.warn('PushNotifications: PUSH_NOTIFICATIONS_SUBJECT must be a valid mailto email address or HTTPS URL, skipping setup');
      sails.config.custom.pushNotificationsPublicKey = undefined;
      sails.config.custom.pushNotificationsPrivateKey = undefined;
      return;
    }

    if (configuredPublicKey || configuredPrivateKey) {
      if (!configuredPublicKey || !configuredPrivateKey) {
        sails.log.warn('PushNotifications: Incomplete environment configuration, both PUSH_NOTIFICATIONS_PUBLIC_KEY and PUSH_NOTIFICATIONS_PRIVATE_KEY are required');
        sails.config.custom.pushNotificationsPublicKey = undefined;
        sails.config.custom.pushNotificationsPrivateKey = undefined;
        return;
      }

      sails.log.info('PushNotifications: Using VAPID keys from environment configuration');
      return;
    }

    let core = await Core.findOne({ id: 0 });
    if (!core) {
      sails.log.warn('PushNotifications: Core record not found, skipping setup');
      return;
    }

    if (!core.pushNotificationsPublicKey || !core.pushNotificationsPrivateKey) {
      const keys = webPush.generateVAPIDKeys();
      const originalKeyPairCriteria = {
        pushNotificationsPublicKey: core.pushNotificationsPublicKey || null,
        pushNotificationsPrivateKey: core.pushNotificationsPrivateKey || null,
      };

      const updatedCore = await Core.updateOne({
        id: 0,
        ...originalKeyPairCriteria,
      }).set({
        pushNotificationsPublicKey: keys.publicKey,
        pushNotificationsPrivateKey: keys.privateKey,
      });

      core = await Core.findOne({ id: 0 });
      if (updatedCore) {
        sails.log.info('PushNotifications: Generated and stored VAPID key pair');
      } else {
        sails.log.info('PushNotifications: VAPID keys were initialized concurrently');
      }
    }

    if (!core.pushNotificationsPublicKey || !core.pushNotificationsPrivateKey) {
      sails.log.warn('PushNotifications: VAPID key pair is incomplete, push notifications are disabled');
      return;
    }

    sails.config.custom.pushNotificationsPublicKey = core.pushNotificationsPublicKey;
    sails.config.custom.pushNotificationsPrivateKey = core.pushNotificationsPrivateKey;
    sails.log.info('PushNotifications: Setup completed successfully');
  } catch (err) {
    sails.log.error('PushNotifications: Setup failed:', err);
  }
};

module.exports = {
  setupPushNotifications,
};
