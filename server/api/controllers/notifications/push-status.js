module.exports = {
  inputs: {
    endpoint: {
      type: 'string',
      isNotEmptyString: true,
      required: true,
    },
  },

  async fn(inputs) {
    const { currentUser } = this.req;
    const subscription = await PushSubscription.findOne({
      userId: currentUser.id,
      endpoint: inputs.endpoint,
    });

    return {
      item: !!subscription,
    };
  },
};
