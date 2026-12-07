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
    await PushSubscription.destroy({
      userId: currentUser.id,
      endpoint: inputs.endpoint,
    });

    return {
      success: true,
    };
  },
};
