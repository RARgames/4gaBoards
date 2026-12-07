import React from 'react';
import { useTranslation } from 'react-i18next';
import PropTypes from 'prop-types';

import { PriorityStep } from '../Priority/Priority';
import { Popup } from '../Utils';

const CustomFieldsStep = React.memo(({ priority, onSelect, onClose }) => {
  const [t] = useTranslation();

  if (priority.definition) {
    return <PriorityStep value={priority.assignment?.value || ''} onSelect={onSelect} onClose={onClose} />;
  }

  return (
    <>
      <Popup.Header>{t('common.customFields')}</Popup.Header>
      <Popup.Content>
        <span role="status">{t('common.empty')}</span>
      </Popup.Content>
    </>
  );
});

CustomFieldsStep.propTypes = {
  priority: PropTypes.object.isRequired, // eslint-disable-line react/forbid-prop-types
  onSelect: PropTypes.func.isRequired,
  onClose: PropTypes.func.isRequired,
};

export default CustomFieldsStep;
