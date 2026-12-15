import { createSelector } from 'redux-orm';

import orm from '../orm';

export const makeSelectCustomFieldsByCardId = () =>
  createSelector(
    orm,
    (_, cardId) => cardId,
    ({ Card, CustomField, CardCustomField }, cardId) => {
      const card = Card.withId(cardId);
      if (!card?.board) {
        return [];
      }
      const assignments = CardCustomField.filter({ cardId }).toRefArray();
      const assignmentsByFieldId = new Map(assignments.map((assignment) => [assignment.customFieldId, assignment]));
      return CustomField.filter({ boardId: card.boardId })
        .toRefArray()
        .map((definition) => ({ definition, assignment: assignmentsByFieldId.get(definition.id) }));
    },
  );

export const selectCardCustomFieldByIds = createSelector(
  orm,
  (_, cardId) => cardId,
  (_, cardId, customFieldId) => customFieldId,
  ({ CardCustomField }, cardId, customFieldId) => CardCustomField.filter({ cardId, customFieldId }).first()?.ref,
);

export const makeSelectCustomFieldByPreset = () => {
  const selectFields = makeSelectCustomFieldsByCardId();
  return (state, cardId, preset) => selectFields(state, cardId).find(({ definition }) => definition.preset === preset) || {};
};

export default {
  makeSelectCustomFieldByPreset,
  makeSelectCustomFieldsByCardId,
  selectCardCustomFieldByIds,
};
