import React from 'react';
import clsx from 'clsx';
import PropTypes from 'prop-types';

import { Icon, IconSize, IconType } from '../Icon';
import ButtonVariant from './ButtonVariant';

import * as s from './Button.module.scss';

const Button = React.forwardRef(({ children, title, type, variant, content, icon, iconSize, iconClassName, className, ...props }, ref) => {
  return (
    <button
      ref={ref}
      title={title || content}
      type={type || (variant === ButtonVariant.Submit ? 'submit' : 'button')} // eslint-disable-line react/button-has-type
      className={clsx(s.button, variant && s[variant], className)}
      {...props} // eslint-disable-line react/jsx-props-no-spreading
    >
      {icon && <Icon type={icon} size={iconSize} className={clsx(s.buttonIcon, iconClassName)} />}
      {content !== undefined ? content : children}
    </button>
  );
});

Button.propTypes = {
  children: PropTypes.node,
  title: PropTypes.string,
  type: PropTypes.string,
  variant: PropTypes.oneOf(Object.values(ButtonVariant)),
  content: PropTypes.string,
  icon: PropTypes.oneOf(Object.values(IconType)),
  iconSize: PropTypes.oneOf(Object.values(IconSize)),
  iconClassName: PropTypes.string,
  className: PropTypes.string,
};

Button.defaultProps = {
  children: undefined,
  title: undefined,
  type: undefined,
  variant: undefined,
  content: undefined,
  icon: undefined,
  iconSize: IconSize.Size13,
  iconClassName: undefined,
  className: undefined,
};

export default React.memo(Button);
