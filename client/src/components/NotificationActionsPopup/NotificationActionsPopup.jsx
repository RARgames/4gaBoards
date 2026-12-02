import React, { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import PropTypes from 'prop-types';

import { Button, ButtonVariant, withPopup } from '../Utils';

const NotificationActionsStep = React.memo(({ onMarkAllAs, onDeleteAll, onClose }) => {
  const [t] = useTranslation();

  const handleMarkAllAsRead = useCallback(() => {
    onMarkAllAs({ isRead: true });
    onClose();
  }, [onClose, onMarkAllAs]);

  const handleMarkAllAsUnread = useCallback(() => {
    onMarkAllAs({ isRead: false });
    onClose();
  }, [onClose, onMarkAllAs]);

  const handleDeleteAll = useCallback(() => {
    onDeleteAll();
    onClose();
  }, [onClose, onDeleteAll]);

  const handleDeleteAllRead = useCallback(() => {
    onDeleteAll({ deleteIsReadOnly: true });
    onClose();
  }, [onClose, onDeleteAll]);

  return (
    <>
      <Button variant={ButtonVariant.PopupContext} content={t('common.markAllAsRead')} onClick={handleMarkAllAsRead} />
      <Button variant={ButtonVariant.PopupContext} content={t('common.markAllAsUnread')} onClick={handleMarkAllAsUnread} />
      <Button variant={ButtonVariant.PopupContext} content={t('common.deleteAll')} onClick={handleDeleteAll} />
      <Button variant={ButtonVariant.PopupContext} content={t('common.deleteAllRead')} onClick={handleDeleteAllRead} />
    </>
  );
});

NotificationActionsStep.propTypes = {
  onMarkAllAs: PropTypes.func.isRequired,
  onDeleteAll: PropTypes.func.isRequired,
  onClose: PropTypes.func.isRequired,
};

export default withPopup(NotificationActionsStep);
