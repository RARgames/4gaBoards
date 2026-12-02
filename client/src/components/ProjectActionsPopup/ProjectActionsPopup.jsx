import React from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import PropTypes from 'prop-types';

import Paths from '../../constants/Paths';
import { useSteps } from '../../hooks';
import { ActivityStep } from '../ActivityPopup';
import { BoardAddStep } from '../BoardAddPopup';
import RenameStep from '../RenameStep';
import { Button, ButtonVariant, IconType, withPopup } from '../Utils';

const StepTypes = {
  RENAME: 'RENAME',
  ADD: 'ADD',
  ACTIVITY: 'ACTIVITY',
};

const ProjectActionsStep = React.memo(
  ({
    activities,
    isActivitiesFetching,
    isAllActivitiesFetched,
    lastActivityId,
    name,
    projectId,
    managedProjects,
    templates,
    defaultDataRename,
    isAdmin,
    isProjectManager,
    createdAt,
    createdBy,
    updatedAt,
    updatedBy,
    memberships,
    onUpdate,
    onBoardCreate,
    onTemplateUpdate,
    onTemplateDelete,
    onActivitiesFetch,
    onClose,
  }) => {
    const [t] = useTranslation();
    const [step, openStep, handleBack] = useSteps();

    if (step) {
      switch (step.type) {
        case StepTypes.RENAME:
          return (
            <RenameStep
              title={t('common.renameProject', { context: 'title' })}
              defaultData={defaultDataRename}
              placeholder={t('common.enterProjectName')}
              onUpdate={onUpdate}
              onBack={handleBack}
              onClose={onClose}
            />
          );
        case StepTypes.ADD:
          return (
            <BoardAddStep
              projects={managedProjects}
              projectId={projectId}
              skipProjectDropdown
              isAdmin={isAdmin}
              templates={templates}
              onCreate={onBoardCreate}
              onTemplateUpdate={onTemplateUpdate}
              onTemplateDelete={onTemplateDelete}
              onBack={handleBack}
              onClose={onClose}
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
              memberships={memberships}
              isNotMemberTitle={t('common.noLongerProjectMember')}
              activities={activities}
              isFetching={isActivitiesFetching}
              isAllFetched={isAllActivitiesFetched}
              lastActivityId={lastActivityId}
              hideProjectDetails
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
        {isProjectManager && <Button variant={ButtonVariant.PopupContext} content={t('common.renameProject', { context: 'title' })} icon={IconType.Pencil} onClick={() => openStep(StepTypes.RENAME)} />}
        {isProjectManager && (
          <Link to={Paths.SETTINGS_PROJECT.replace(':id', projectId)}>
            <Button variant={ButtonVariant.PopupContext} content={t('common.projectSettings', { context: 'title' })} icon={IconType.ProjectSettings} onClick={onClose} />
          </Link>
        )}
        <Button variant={ButtonVariant.PopupContext} content={t('common.checkActivity', { context: 'title' })} icon={IconType.Activity} onClick={() => openStep(StepTypes.ACTIVITY)} />
        {isProjectManager && <Button variant={ButtonVariant.PopupContext} content={t('common.addBoard', { context: 'title' })} icon={IconType.Plus} onClick={() => openStep(StepTypes.ADD)} />}
      </>
    );
  },
);

ProjectActionsStep.propTypes = {
  activities: PropTypes.array.isRequired, // eslint-disable-line react/forbid-prop-types
  isActivitiesFetching: PropTypes.bool.isRequired,
  isAllActivitiesFetched: PropTypes.bool.isRequired,
  lastActivityId: PropTypes.string,
  name: PropTypes.string.isRequired,
  projectId: PropTypes.string.isRequired,
  managedProjects: PropTypes.array.isRequired, // eslint-disable-line react/forbid-prop-types
  templates: PropTypes.array.isRequired, // eslint-disable-line react/forbid-prop-types
  defaultDataRename: PropTypes.object.isRequired, // eslint-disable-line react/forbid-prop-types
  isAdmin: PropTypes.bool.isRequired,
  createdAt: PropTypes.instanceOf(Date),
  createdBy: PropTypes.object, // eslint-disable-line react/forbid-prop-types
  updatedAt: PropTypes.instanceOf(Date),
  updatedBy: PropTypes.object, // eslint-disable-line react/forbid-prop-types
  memberships: PropTypes.array.isRequired, // eslint-disable-line react/forbid-prop-types
  isProjectManager: PropTypes.bool.isRequired,
  onUpdate: PropTypes.func.isRequired,
  onBoardCreate: PropTypes.func.isRequired,
  onTemplateUpdate: PropTypes.func.isRequired,
  onTemplateDelete: PropTypes.func.isRequired,
  onActivitiesFetch: PropTypes.func.isRequired,
  onClose: PropTypes.func.isRequired,
};

ProjectActionsStep.defaultProps = {
  lastActivityId: undefined,
  createdAt: undefined,
  createdBy: undefined,
  updatedAt: undefined,
  updatedBy: undefined,
};

export default withPopup(ProjectActionsStep);
