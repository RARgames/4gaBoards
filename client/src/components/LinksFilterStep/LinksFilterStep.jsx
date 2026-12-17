import React from 'react';
import { useTranslation } from 'react-i18next';
import PropTypes from 'prop-types';

import { Button, ButtonVariant, Checkbox, CheckboxSize, Popup } from '../Utils';

import * as gs from '../../global.module.scss';
import * as s from './LinksFilterStep.module.scss';

const LinksFilterStep = React.memo(({ boards, listNames, hiddenBoardIds, hiddenListNames, hideUnlinked, onBoardToggle, onListNameToggle, onHideUnlinkedToggle, onClear, onBack }) => {
  const [t] = useTranslation();

  return (
    <>
      <Popup.Header onBack={onBack}>{t('common.links3dFilter')}</Popup.Header>
      <Popup.Content>
        <div className={s.title}>{t('common.boards', { context: 'title' })}</div>
        {boards.map((board) => (
          <Checkbox key={board.id} size={CheckboxSize.Size14} checked={!hiddenBoardIds.includes(board.id)} label={board.name} wrapperClassName={s.checkboxWrapper} onChange={() => onBoardToggle(board.id)} />
        ))}
        <div className={s.title}>{t('common.links3dLists')}</div>
        {listNames.map((name) => (
          <Checkbox key={name} size={CheckboxSize.Size14} checked={!hiddenListNames.includes(name)} label={name} wrapperClassName={s.checkboxWrapper} onChange={() => onListNameToggle(name)} />
        ))}
        <div className={s.title}>{t('common.cards', { context: 'title' })}</div>
        <Checkbox size={CheckboxSize.Size14} checked={hideUnlinked} label={t('common.links3dHideUnlinked')} wrapperClassName={s.checkboxWrapper} onChange={onHideUnlinkedToggle} />
        <div className={gs.controls}>
          <Button variant={ButtonVariant.Submit} type="button" content={t('common.links3dShowAll')} onClick={onClear} />
        </div>
      </Popup.Content>
    </>
  );
});

LinksFilterStep.propTypes = {
  boards: PropTypes.array.isRequired, // eslint-disable-line react/forbid-prop-types
  listNames: PropTypes.arrayOf(PropTypes.string).isRequired,
  hiddenBoardIds: PropTypes.arrayOf(PropTypes.string).isRequired,
  hiddenListNames: PropTypes.arrayOf(PropTypes.string).isRequired,
  hideUnlinked: PropTypes.bool.isRequired,
  onBoardToggle: PropTypes.func.isRequired,
  onListNameToggle: PropTypes.func.isRequired,
  onHideUnlinkedToggle: PropTypes.func.isRequired,
  onClear: PropTypes.func.isRequired,
  onBack: PropTypes.func,
};

LinksFilterStep.defaultProps = {
  onBack: undefined,
};

export default LinksFilterStep;
