const { expect } = require('chai');

const BOARD = { name: 'a', position: 1, isGithubConnected: false };
const USER = { email: 'a@test.test', password: 'weak' };

// With a real name, each request passes validation and then fails with 404 (missing record) or 409 (weak password)
const REQUESTS = [
  ['POST /api/register', (name) => ({ ...USER, name, policy: true })],
  ['POST /api/users', (name) => ({ ...USER, name })],
  ['PATCH /api/users/999'],
  ['POST /api/projects'],
  ['PATCH /api/projects/999'],
  ['POST /api/projects/999/boards', (name) => ({ ...BOARD, name })],
  ['POST /api/projects/999/boards', (name) => ({ ...BOARD, lists: [{ name }] })],
  ['POST /api/projects/999/boards', (name) => ({ ...BOARD, labels: [{ name }] })],
  ['PATCH /api/boards/999'],
  ['POST /api/boards/999/labels', (name) => ({ name, color: '#f7d036' })],
  ['PATCH /api/labels/999'],
  ['POST /api/boards/999/lists', (name) => ({ name, position: 1, isCollapsed: false })],
  ['PATCH /api/lists/999'],
  ['POST /api/lists/999/cards', (name) => ({ name, position: 1, isCompleted: false, userIds: [], labelIds: [] })],
  ['PATCH /api/cards/999'],
  ['POST /api/cards/999/tasks', (name) => ({ name, position: 1 })],
  ['PATCH /api/tasks/999'],
  ['PATCH /api/attachments/999'],
  ['POST /api/cards/999/comments', (text) => ({ text })],
  ['PATCH /api/comments/999', (text) => ({ text })],
];

describe('blank names', () => {
  let getUser;

  const getStatus = async (route, data) => {
    const [method, url] = route.split(' ');
    const headers = { authorization: 'Bearer test', 'content-type': 'application/json' };
    const { status } = await fetch(`http://localhost:${sails.config.port}${url}`, { method, headers, body: JSON.stringify(data) });

    return status;
  };

  before(() => {
    ({ getUser } = sails.helpers.utils);
    sails.helpers.utils.getUser = async () => ({ id: '1', isAdmin: true });
  });

  after(() => {
    sails.helpers.utils.getUser = getUser;
  });

  REQUESTS.forEach(([route, toData = (name) => ({ name })]) => {
    it(`${route} rejects only a blank value: ${JSON.stringify(toData(' '))}`, async () => {
      expect(await getStatus(route, toData(' \t\n'))).to.equal(400);
      expect(await getStatus(route, toData(' a '))).to.be.oneOf([404, 409]);
    });
  });

  it('requires a name for new labels', async () => {
    expect(await getStatus('POST /api/boards/999/labels', { color: '#f7d036' })).to.equal(400);
    expect(await getStatus('POST /api/projects/999/boards', { ...BOARD, labels: [{}] })).to.equal(400);
  });

  it('ignores the stringified lists and labels of a board import', async () => {
    expect(await getStatus('POST /api/projects/999/boards', { ...BOARD, lists: '[object Object]', labels: '' })).to.equal(404);
  });
});
