import React, { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import PropTypes from 'prop-types';

import Paths from '../../constants/Paths';
import { Button, ButtonVariant, IconType, IconSize, Popup, withPopup } from '../Utils';

const UserStep = React.memo(({ canEditProject, projectId, isAdmin, isLogouting, onLogout, onNavigatePush, onClose }) => {
  const [t] = useTranslation();

  const handleClick = useCallback(
    (path) => {
      onNavigatePush(path);
      onClose();
    },
    [onNavigatePush, onClose],
  );

  return (
    <>
      <Button variant={ButtonVariant.PopupContext} content={t('common.profile')} icon={IconType.User} iconSize={IconSize.Size14} onClick={() => handleClick(Paths.SETTINGS_PROFILE)} />
      <Button variant={ButtonVariant.PopupContext} content={t('common.preferences')} icon={IconType.Sliders} iconSize={IconSize.Size14} onClick={() => handleClick(Paths.SETTINGS_PREFERENCES)} />
      <Button variant={ButtonVariant.PopupContext} content={t('common.account')} icon={IconType.AddressCard} iconSize={IconSize.Size14} onClick={() => handleClick(Paths.SETTINGS_ACCOUNT)} />
      <Button variant={ButtonVariant.PopupContext} content={t('common.authentication')} icon={IconType.Key} iconSize={IconSize.Size14} onClick={() => handleClick(Paths.SETTINGS_AUTHENTICATION)} />
      <Button variant={ButtonVariant.PopupContext} content={t('common.aboutShort')} icon={IconType.Info} iconSize={IconSize.Size14} onClick={() => handleClick(Paths.SETTINGS_ABOUT)} />
      {isAdmin && <Button variant={ButtonVariant.PopupContext} content={t('common.instanceSettings')} icon={IconType.Server} iconSize={IconSize.Size14} onClick={() => handleClick(Paths.SETTINGS_INSTANCE)} />}
      {isAdmin && <Button variant={ButtonVariant.PopupContext} content={t('common.users')} icon={IconType.Users} iconSize={IconSize.Size14} onClick={() => handleClick(Paths.SETTINGS_USERS)} />}
      {canEditProject && projectId && (
        <Button variant={ButtonVariant.PopupContext} content={t('common.projectSettings')} icon={IconType.ProjectSettings} iconSize={IconSize.Size14} onClick={() => handleClick(Paths.SETTINGS_PROJECT)} />
      )}
      <Popup.Separator />
      <Button variant={ButtonVariant.PopupContext} content={t('common.logOut', { context: 'title' })} onClick={onLogout} disabled={isLogouting} />
    </>
  );
});

UserStep.propTypes = {
  canEditProject: PropTypes.bool.isRequired,
  projectId: PropTypes.string,
  isAdmin: PropTypes.bool.isRequired,
  isLogouting: PropTypes.bool.isRequired,
  onLogout: PropTypes.func.isRequired,
  onNavigatePush: PropTypes.func.isRequired,
  onClose: PropTypes.func.isRequired,
};

UserStep.defaultProps = {
  projectId: undefined,
};

export default withPopup(UserStep);
