const idOrIdsValidator = (value) => _.isString(value) || (_.isArray(value) && _.every(value, _.isString));

module.exports = {
  inputs: {
    idOrIds: {
      type: 'json',
      custom: idOrIdsValidator,
      required: true,
    },
  },

  // assignments and custom field values on cards
  async fn(inputs) {
    return CardCustomField.find({
      cardId: inputs.idOrIds,
    }).sort('id');
  },
};
