import React, { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import PropTypes from 'prop-types';

import { useSteps } from '../../../hooks';
import { ActivityStep } from '../../ActivityPopup';
import DeleteStep from '../../DeleteStep';
import { Button, ButtonVariant, IconType, Popup, withPopup } from '../../Utils';
import { EditStep } from './EditPopup';

const StepTypes = {
  DELETE: 'DELETE',
  EDIT: 'EDIT',
  ACTIVITY: 'ACTIVITY',
};

const AttachmentActionsStep = React.memo(
  ({
    name,
    canEdit,
    isThumbnailRegenerating,
    activities,
    isActivitiesFetching,
    isAllActivitiesFetched,
    lastActivityId,
    createdAt,
    createdBy,
    updatedAt,
    updatedBy,
    boardMemberships,
    onUpdate,
    onThumbnailRegenerate,
    onDelete,
    onActivitiesFetch,
    onClose,
  }) => {
    const [t] = useTranslation();
    const [step, openStep, handleBack] = useSteps();

    const handleEditClick = useCallback(() => {
      openStep(StepTypes.EDIT);
    }, [openStep]);

    const handleThumbnailRegenerateClick = useCallback(() => {
      onThumbnailRegenerate();
      onClose();
    }, [onThumbnailRegenerate, onClose]);

    const handleActivityClick = useCallback(() => {
      openStep(StepTypes.ACTIVITY);
    }, [openStep]);

    const handleDeleteClick = useCallback(() => {
      openStep(StepTypes.DELETE);
    }, [openStep]);

    const handleDelete = useCallback(() => {
      onDelete();
      // onClose();
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [onDelete, onClose]);

    if (step) {
      switch (step.type) {
        case StepTypes.EDIT:
          return <EditStep defaultData={{ name }} onUpdate={onUpdate} onBack={handleBack} onClose={onClose} />;
        case StepTypes.DELETE:
          return (
            <DeleteStep
              title={t('common.deleteAttachment', { context: 'title' })}
              content={t('common.areYouSureYouWantToDeleteThisAttachment')}
              buttonContent={t('common.deleteAttachment')}
              onConfirm={handleDelete}
              onBack={handleBack}
            />
          );
        case StepTypes.ACTIVITY:
          return (
            <ActivityStep
              title={t('common.activityFor', { name })}
              createdAt={createdAt}
              createdBy={createdBy}
              updatedAt={updatedAt}
              updatedBy={updatedBy}
              memberships={boardMemberships}
              isNotMemberTitle={t('common.noLongerBoardMember')}
              activities={activities}
              isFetching={isActivitiesFetching}
              isAllFetched={isAllActivitiesFetched}
              lastActivityId={lastActivityId}
              hideCardDetails
              onFetch={onActivitiesFetch}
              onBack={handleBack}
              onClose={onClose}
            />
          );
        default:
      }
    }

    return (
      <>
        {canEdit && <Button variant={ButtonVariant.PopupContext} content={t('common.editAttachmentName', { context: 'title' })} icon={IconType.Pencil} onClick={handleEditClick} />}
        {canEdit && <Button variant={ButtonVariant.PopupContext} content={t('common.regenerateThumbnail')} icon={IconType.Reset} disabled={isThumbnailRegenerating} onClick={handleThumbnailRegenerateClick} />}
        <Button variant={ButtonVariant.PopupContext} content={t('common.checkActivity', { context: 'title' })} icon={IconType.Activity} onClick={handleActivityClick} />
        {canEdit && <Popup.Separator />}
        {canEdit && <Button variant={ButtonVariant.PopupContext} content={t('common.deleteAttachment', { context: 'title' })} icon={IconType.Trash} onClick={handleDeleteClick} />}
      </>
    );
  },
);

AttachmentActionsStep.propTypes = {
  name: PropTypes.string.isRequired,
  canEdit: PropTypes.bool.isRequired,
  isThumbnailRegenerating: PropTypes.bool.isRequired,
  activities: PropTypes.array.isRequired, // eslint-disable-line react/forbid-prop-types
  isActivitiesFetching: PropTypes.bool.isRequired,
  isAllActivitiesFetched: PropTypes.bool.isRequired,
  lastActivityId: PropTypes.string,
  createdAt: PropTypes.instanceOf(Date),
  createdBy: PropTypes.object, // eslint-disable-line react/forbid-prop-types
  updatedAt: PropTypes.instanceOf(Date),
  updatedBy: PropTypes.object, // eslint-disable-line react/forbid-prop-types
  boardMemberships: PropTypes.array.isRequired, // eslint-disable-line react/forbid-prop-types
  onUpdate: PropTypes.func.isRequired,
  onThumbnailRegenerate: PropTypes.func.isRequired,
  onDelete: PropTypes.func.isRequired,
  onActivitiesFetch: PropTypes.func.isRequired,
  onClose: PropTypes.func.isRequired,
};

AttachmentActionsStep.defaultProps = {
  lastActivityId: undefined,
  createdAt: undefined,
  createdBy: undefined,
  updatedAt: undefined,
  updatedBy: undefined,
};

export default withPopup(AttachmentActionsStep);
