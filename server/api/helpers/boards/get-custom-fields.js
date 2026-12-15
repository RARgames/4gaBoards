const idOrIdsValidator = (value) => _.isString(value) || (_.isArray(value) && _.every(value, _.isString));

module.exports = {
  inputs: {
    idOrIds: {
      type: 'json',
      custom: idOrIdsValidator,
      required: true,
    },
  },

  // field definitions available on a board
  async fn(inputs) {
    return CustomField.find({ boardId: inputs.idOrIds });
  },
};
