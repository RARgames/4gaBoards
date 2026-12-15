import React, { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { PriorityValues } from '@4gaboards/enums';
import clsx from 'clsx';
import upperFirst from 'lodash/upperFirst';
import PropTypes from 'prop-types';

import { Button, Popup, withPopup } from '../Utils';

import * as s from './Priority.module.scss';

const VARIANTS = {
  CARD: 'card',
  CARDMODAL: 'cardModal',
};

const symbols = {
  [PriorityValues.VERY_HIGH]: 'M3 8 8 3l5 5 M3 13l5-5 5 5',
  [PriorityValues.HIGH]: 'M3 10l5-5 5 5',
  [PriorityValues.MEDIUM]: 'M3 6h10 M3 10h10',
  [PriorityValues.LOW]: 'M3 6l5 5 5-5',
  [PriorityValues.VERY_LOW]: 'M3 3l5 5 5-5 M3 8l5 5 5-5',
  '': 'M4 8h8',
};

export const PriorityValue = React.memo(({ value }) => {
  const [t] = useTranslation();

  return (
    <span className={s.value} data-priority={value}>
      <svg className={s.symbol} width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
        <path d={symbols[value]} fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span className={s.name}>{value ? t(`common.priorityValues.${value}`) : t('common.noPriority')}</span>
    </span>
  );
});

PriorityValue.propTypes = {
  value: PropTypes.oneOf(['', ...Object.values(PriorityValues)]).isRequired,
};

export const PriorityOptions = React.memo(({ values, onSelect, includeNone }) => {
  const options = Object.values(PriorityValues);
  if (includeNone) {
    options.push('');
  }

  return (
    <div className={s.options}>
      {options.map((option) => (
        <Button key={option} className={s.option} aria-pressed={values.includes(option)} onClick={() => onSelect(option)}>
          <PriorityValue value={option} />
        </Button>
      ))}
    </div>
  );
});

PriorityOptions.propTypes = {
  values: PropTypes.arrayOf(PropTypes.string).isRequired,
  onSelect: PropTypes.func.isRequired,
  includeNone: PropTypes.bool,
};

PriorityOptions.defaultProps = { includeNone: false };

export const PriorityStep = React.memo(({ value, onSelect, onBack, onClose }) => {
  const [t] = useTranslation();
  return (
    <>
      <Popup.Header onBack={onBack}>{t('common.priority')}</Popup.Header>
      <Popup.Content>
        <PriorityOptions
          values={[value]}
          onSelect={(nextValue) => {
            onSelect(nextValue === value ? '' : nextValue);
            onClose?.();
          }}
          includeNone={!!value}
        />
      </Popup.Content>
    </>
  );
});

PriorityStep.propTypes = {
  value: PropTypes.oneOf(['', ...Object.values(PriorityValues)]).isRequired,
  onSelect: PropTypes.func.isRequired,
  onBack: PropTypes.func,
  onClose: PropTypes.func,
};

PriorityStep.defaultProps = { onBack: undefined, onClose: undefined };

const PriorityPopup = withPopup(PriorityStep);

const Priority = React.memo(({ definition, assignment, variant, canEdit, onSelect, wrapperClassName }) => {
  const [t] = useTranslation();
  const popup = useRef(null);
  if (!definition) {
    return null;
  }

  const handleClick = (event) => {
    event.stopPropagation();
    popup.current.toggle();
  };

  const value = assignment?.value || '';
  return (
    <PriorityPopup ref={popup} value={value} onSelect={onSelect} wrapperClassName={wrapperClassName} disabled={!canEdit}>
      <Button className={clsx(s.trigger, s[`trigger${upperFirst(variant)}`])} disabled={!canEdit} onClick={handleClick} title={t('common.priority')}>
        <PriorityValue value={value} />
      </Button>
    </PriorityPopup>
  );
});
Priority.propTypes = {
  definition: PropTypes.shape({ id: PropTypes.string.isRequired }),
  assignment: PropTypes.shape({ value: PropTypes.oneOf(Object.values(PriorityValues)).isRequired }),
  variant: PropTypes.oneOf(Object.values(VARIANTS)),
  canEdit: PropTypes.bool,
  onSelect: PropTypes.func.isRequired,
  wrapperClassName: PropTypes.string,
};
Priority.defaultProps = { wrapperClassName: undefined, definition: undefined, assignment: undefined, variant: VARIANTS.CARDMODAL, canEdit: false };
export default Priority;
