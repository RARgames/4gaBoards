import React from 'react';
import PropTypes from 'prop-types';

import User from '../User';

import * as s from './ActivityUser.module.scss';

function ActivityUser({ children, name, avatarUrl, title, style }) {
  return (
    <span className={s.user} title={title} style={style}>
      <User name={name} avatarUrl={avatarUrl} size="micro" skipTitle className={s.avatar} />
      <span className={s.data}>{children}</span>
    </span>
  );
}

ActivityUser.propTypes = {
  children: PropTypes.node,
  name: PropTypes.string.isRequired,
  avatarUrl: PropTypes.string,
  title: PropTypes.string,
  style: PropTypes.object, // eslint-disable-line react/forbid-prop-types
};

ActivityUser.defaultProps = {
  children: undefined,
  avatarUrl: undefined,
  title: undefined,
  style: undefined,
};

export default React.memo(ActivityUser);
