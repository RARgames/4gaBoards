const { expect } = require('chai');

const createApiClient = require('../../../api/controllers/api-clients/create');

describe('api-clients/create', () => {
  const create = async (inputs) => {
    try {
      return await createApiClient.fn.call({ req: { currentUser: { id: '1' } } }, inputs);
    } catch (error) {
      return error;
    }
  };

  [
    ['missing', { name: 'test' }],
    ['null', { name: 'test', permissions: null }],
    ['an empty array', { name: 'test', permissions: [] }],
    ['not an array', { name: 'test', permissions: 'cards.create' }],
  ].forEach(([description, inputs]) => {
    it(`should reject the request when permissions is ${description}`, async () => {
      expect(await create(inputs)).to.deep.equal({ invalidPermissions: 'Invalid permissions' });
    });
  });
});
