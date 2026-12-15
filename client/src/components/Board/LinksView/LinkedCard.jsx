import React, { useCallback } from 'react';
import clsx from 'clsx';
import PropTypes from 'prop-types';

import { Button } from '../../Utils';

import * as s from './LinkedCard.module.scss';

const LinkedCard = React.memo(({ children, id, boardId, name, color, style, isActive, isUnlinked, onOpen, onActiveChange }) => {
  const handleClick = useCallback(() => {
    onOpen(id, boardId);
  }, [id, boardId, onOpen]);

  const handleActivate = useCallback(() => {
    onActiveChange(id);
  }, [id, onActiveChange]);

  const handleDeactivate = useCallback(() => {
    onActiveChange(undefined);
  }, [onActiveChange]);

  return (
    <Button
      title={name}
      className={clsx(s.card, isActive && s.cardActive, isUnlinked && s.cardUnlinked)}
      style={{ ...style, borderLeftColor: color }}
      data-linked-card={id}
      onClick={handleClick}
      onMouseEnter={handleActivate}
      onMouseLeave={handleDeactivate}
      onFocus={handleActivate}
      onBlur={handleDeactivate}
    >
      {children}
    </Button>
  );
});

LinkedCard.propTypes = {
  children: PropTypes.node.isRequired,
  id: PropTypes.string.isRequired,
  boardId: PropTypes.string.isRequired,
  name: PropTypes.string.isRequired,
  color: PropTypes.string.isRequired,
  style: PropTypes.object.isRequired, // eslint-disable-line react/forbid-prop-types
  isActive: PropTypes.bool.isRequired,
  isUnlinked: PropTypes.bool,
  onOpen: PropTypes.func.isRequired,
  onActiveChange: PropTypes.func.isRequired,
};

LinkedCard.defaultProps = {
  isUnlinked: false,
};

export default LinkedCard;
