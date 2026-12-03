/* global jest */

import { call, put, select } from 'redux-saga/effects';

import { buildSubmitData, getCleanName, toExtras } from '../../../components/Utils/Mention/mentionUtils';

jest.mock('../../../selectors', () => ({
  selectListById: jest.fn(),
  selectCurrentUserPrefs: jest.fn(),
  selectNextCardPosition: jest.fn(),
}));
jest.mock('../../../actions', () => ({
  createCard: jest.fn((data) => ({ type: 'CARD_CREATE', payload: data })),
}));
jest.mock('../../../api', () => ({ createCard: jest.fn() }));
jest.mock('../request', () => jest.fn());
jest.mock('./labels', () => ({}));
jest.mock('./router', () => ({}));
jest.mock('./users', () => ({}));

const actions = require('../../../actions');
const api = require('../../../api');
const selectors = require('../../../selectors');
const { createLocalId } = require('../../../utils/local-id');
const request = require('../request');
const { createCard } = require('./cards');

const userMention = { trigger: '@', displayText: 'user', startIndex: 0, type: 'users', id: 'user-1' };

const expectCreatedTitle = (enabled, input, expectedName, mentions = []) => {
  const submitData = buildSubmitData(input, mentions);
  const name = getCleanName(input, submitData);
  const extras = toExtras(submitData);
  const generator = createCard('list', { name, isCompleted: false, ...extras });

  expect(generator.next().value).toEqual(select(selectors.selectListById, 'list'));
  expect(generator.next({ boardId: 'board' }).value).toEqual(select(selectors.selectCurrentUserPrefs));

  const preference = { autoCapitalizeCardTitle: enabled };
  const positionSelection = select(selectors.selectNextCardPosition, 'list', undefined);
  expect(generator.next(preference).value).toEqual(positionSelection);
  expect(generator.next(10).value).toEqual(call(createLocalId));

  const data = { name: expectedName, isCompleted: false, ...extras, position: 10 };
  const localCard = { ...data, boardId: 'board', listId: 'list', id: 'local:1' };
  expect(generator.next('local:1').value).toEqual(put(actions.createCard(localCard)));

  const createRequest = call(request, api.createCard, 'list', data);
  expect(generator.next().value).toEqual(createRequest);

  if (mentions.length) {
    expect(extras.userIds).toEqual(['user-1']);
  }
};

// ---------------------------------------------------------------------------
// createCard
// ---------------------------------------------------------------------------

describe('createCard title capitalization', () => {
  describe('when enabled', () => {
    test('capitalizes a lowercase title', () => {
      expectCreatedTitle(true, 'hello world', 'Hello world');
    });

    test('leaves an already capitalized title unchanged', () => {
      expectCreatedTitle(true, 'Already Uppercase', 'Already Uppercase');
    });

    test('capitalizes the title after removing a user mention', () => {
      expectCreatedTitle(true, '@user do tests', 'Do tests', [userMention]);
    });
  });

  describe('when disabled', () => {
    test('leaves a lowercase title unchanged', () => {
      expectCreatedTitle(false, 'hello world', 'hello world');
    });

    test('leaves the title lowercase after removing a user mention', () => {
      expectCreatedTitle(false, '@user do tests', 'do tests', [userMention]);
    });
  });
});
