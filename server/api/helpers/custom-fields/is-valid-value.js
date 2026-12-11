const { PriorityValues } = require('@4gaboards/enums');

module.exports = {
  inputs: {
    customField: {
      type: 'ref',
      required: true,
    },
    value: {
      type: 'ref',
      required: true,
    },
  },

  sync: true,

  fn({ customField, value }) {
    if (customField.preset === 'priority' && customField.type === 'single_select') {
      return Object.values(PriorityValues).includes(value);
    }

    return false;
  },
};
