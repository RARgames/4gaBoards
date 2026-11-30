import React, { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import PropTypes from 'prop-types';

import { Button, ButtonVariant, Icon, IconType, IconSize, Popup, FilePicker } from '../Utils';

import * as s from './ImportStep.module.scss';

const ImportStep = React.memo(({ onSelect, onBack }) => {
  const [t] = useTranslation();

  const handleFileSelect = useCallback(
    async (type, file) => {
      let suggestedBoardName;

      if (type === 'trello') {
        try {
          const trelloBoard = JSON.parse(await file.text());
          suggestedBoardName = trelloBoard.name || undefined;
        } catch {
          // Keep the upload flow
        }
      }

      if (!suggestedBoardName) {
        suggestedBoardName = file.name.replace(/\.(json|tgz)$/i, '');
      }

      onSelect({
        type,
        file,
        suggestedBoardName,
      });

      onBack();
    },
    [onSelect, onBack],
  );

  return (
    <>
      <Popup.Header onBack={onBack}>{t('common.importBoard', { context: 'title' })}</Popup.Header>
      <Popup.Content>
        <FilePicker onSelect={(file) => handleFileSelect('4gaBoards', file)} accept=".tgz">
          <Button variant={ButtonVariant.Popup} title={t('common.from4gaBoards')}>
            <Icon type={IconType.Board} size={IconSize.Size14} className={s.icon} />
            {t('common.from4gaBoards')}
          </Button>
        </FilePicker>
        <FilePicker onSelect={(file) => handleFileSelect('trello', file)} accept=".json">
          <Button variant={ButtonVariant.Popup} title={t('common.fromTrello')}>
            <Icon type={IconType.Trello} size={IconSize.Size14} className={s.icon} />
            {t('common.fromTrello')}
          </Button>
        </FilePicker>
      </Popup.Content>
    </>
  );
});

ImportStep.propTypes = {
  onSelect: PropTypes.func.isRequired,
  onBack: PropTypes.func.isRequired,
};

export default ImportStep;
