const validator = require('validator');

const Errors = {
  PUSH_NOTIFICATIONS_UNAVAILABLE: { pushNotificationsUnavailable: 'Push notifications are not configured on this instance' },
};

const subscriptionValidator = (value) =>
  _.isPlainObject(value) &&
  _.isString(value.endpoint) &&
  validator.isURL(value.endpoint, { protocols: ['https'], require_protocol: true }) &&
  _.isPlainObject(value.keys) &&
  _.isString(value.keys.p256dh) &&
  value.keys.p256dh.length > 0 &&
  _.isString(value.keys.auth) &&
  value.keys.auth.length > 0;

module.exports = {
  inputs: {
    subscription: {
      type: 'ref',
      required: true,
      custom: subscriptionValidator,
    },
    previousEndpoint: {
      type: 'string',
      isNotEmptyString: true,
    },
    isMobile: {
      type: 'boolean',
    },
  },

  exits: {
    pushNotificationsUnavailable: { responseType: 'badRequest' },
  },

  async fn(inputs) {
    if (!sails.config.custom.pushNotificationsPublicKey || !sails.config.custom.pushNotificationsPrivateKey || !sails.config.custom.pushNotificationsSubject) {
      throw Errors.PUSH_NOTIFICATIONS_UNAVAILABLE;
    }

    const { currentUser } = this.req;
    const previous = inputs.previousEndpoint ? await PushSubscription.findOne({ userId: currentUser.id, endpoint: inputs.previousEndpoint }) : null;
    const existing = await PushSubscription.findOne({ endpoint: inputs.subscription.endpoint });
    const values = {
      userId: currentUser.id,
      endpoint: inputs.subscription.endpoint,
      p256dh: inputs.subscription.keys.p256dh,
      auth: inputs.subscription.keys.auth,
      userAgent: this.req.headers['user-agent'] || null,
      isMobile: inputs.isMobile ?? previous?.isMobile ?? (existing?.userId === currentUser.id ? existing.isMobile : false),
    };

    const item = existing ? await PushSubscription.updateOne({ id: existing.id }).set(values) : await PushSubscription.create(values).fetch();

    if (inputs.previousEndpoint && inputs.previousEndpoint !== item.endpoint) {
      await PushSubscription.destroy({
        userId: currentUser.id,
        endpoint: inputs.previousEndpoint,
      });
    }

    return {
      item: {
        id: item.id,
        endpoint: item.endpoint,
      },
    };
  },
};
