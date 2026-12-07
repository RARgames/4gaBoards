import React from 'react';
import { useTranslation } from 'react-i18next';
import PropTypes from 'prop-types';

import { PriorityOptions } from '../Priority/Priority';
import { Popup } from '../Utils';

const FiltersPriorityStep = React.memo(({ priorities, onToggle }) => {
  const [t] = useTranslation();
  return (
    <>
      <Popup.Header>{t('common.filterByPriority')}</Popup.Header>
      <Popup.Content>
        <PriorityOptions values={priorities.map((value) => (value === 'none' ? '' : value))} onSelect={(value) => onToggle(value || 'none')} includeNone />
      </Popup.Content>
    </>
  );
});

FiltersPriorityStep.propTypes = {
  priorities: PropTypes.arrayOf(PropTypes.string).isRequired,
  onToggle: PropTypes.func.isRequired,
};

export default FiltersPriorityStep;
