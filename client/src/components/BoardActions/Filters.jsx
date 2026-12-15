import React, { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import clsx from 'clsx';
import PropTypes from 'prop-types';

import DueDate from '../DueDate';
import FiltersDueDatePopup from '../FiltersDueDatePopup';
import FiltersPriorityPopup from '../FiltersPriorityPopup';
import Label from '../Label';
import LabelsPopup from '../LabelsPopup';
import MembershipsPopup from '../MembershipsPopup';
import { PriorityValue } from '../Priority/Priority';
import User from '../User';
import { Button, ButtonVariant, Icon, IconType, IconSize } from '../Utils';

import * as s from './Filters.module.scss';

const Filters = React.memo(
  ({
    users,
    labels,
    boardAndCardAndTaskMemberships,
    boardMemberships,
    boardLabels,
    canEdit,
    dueDate,
    priorities,
    justSelectedDay,
    includeTaskDueDates,
    onlyWithNotifications,
    onUserAdd,
    onUserRemove,
    onUserEmailLookup,
    onLabelAdd,
    onLabelRemove,
    onLabelCreate,
    onLabelUpdate,
    onLabelDelete,
    onBoardSearchParamsUpdate,
  }) => {
    const [t] = useTranslation();
    const [dueDateValue, setDueDateValue] = useState(dueDate);
    const [justSelectedDayValue, setJustSelectedDayValue] = useState(justSelectedDay);
    const [includeTaskDueDatesValue, setIncludeTaskDueDatesValue] = useState(includeTaskDueDates);
    const [onlyWithNotificationsValue, setOnlyWithNotificationsValue] = useState(onlyWithNotifications);

    const handleRemoveUserClick = useCallback(
      (id) => {
        onUserRemove(id);
      },
      [onUserRemove],
    );

    const handleRemoveAllUsersClick = useCallback(() => {
      users.forEach((user) => onUserRemove(user.id));
    }, [users, onUserRemove]);

    const handleRemoveLabelClick = useCallback(
      (id) => {
        onLabelRemove(id);
      },
      [onLabelRemove],
    );

    const handleRemoveAllLabelsClick = useCallback(() => {
      labels.forEach((label) => onLabelRemove(label.id));
    }, [labels, onLabelRemove]);

    const handleFilterDueDateChange = useCallback(
      (value, value2, value3) => {
        setDueDateValue(value);
        setJustSelectedDayValue(value2);
        setIncludeTaskDueDatesValue(value3);
        onBoardSearchParamsUpdate({ dueDate: value, justSelectedDay: value2, includeTaskDueDates: value3 });
      },
      [onBoardSearchParamsUpdate],
    );

    const handleRemoveDueDateClick = useCallback(() => {
      setDueDateValue(null);
      setJustSelectedDayValue(false);
      setIncludeTaskDueDatesValue(false);
      onBoardSearchParamsUpdate({ dueDate: null, justSelectedDay: false, includeTaskDueDates: false });
    }, [onBoardSearchParamsUpdate]);

    const handlePriorityToggle = useCallback(
      (value) => {
        const nextPriorities = priorities.includes(value) ? priorities.filter((item) => item !== value) : [...priorities, value];
        onBoardSearchParamsUpdate({ priorities: nextPriorities });
      },
      [priorities, onBoardSearchParamsUpdate],
    );

    const handleRemoveAllPrioritiesClick = useCallback(() => {
      onBoardSearchParamsUpdate({ priorities: [] });
    }, [onBoardSearchParamsUpdate]);

    const handleOnlyWithNotificationsChange = useCallback(() => {
      setOnlyWithNotificationsValue(!onlyWithNotificationsValue);
      onBoardSearchParamsUpdate({ onlyWithNotifications: !onlyWithNotificationsValue });
    }, [onlyWithNotificationsValue, onBoardSearchParamsUpdate]);

    return (
      <>
        <span className={s.filter}>
          <MembershipsPopup
            items={boardAndCardAndTaskMemberships}
            currentUserIds={users.map((user) => user.id)}
            title={t('common.filterByMembers', { context: 'title' })}
            memberships={boardMemberships}
            onUserSelect={onUserAdd}
            onUserDeselect={onUserRemove}
            onUserEmailLookup={onUserEmailLookup}
            offset={16}
            wrapperClassName={s.popupWrapper}
          >
            <Button title={t('common.filterByMembers', { context: 'title' })} className={s.filterButton}>
              <span className={s.filterTitle}>
                <Icon type={IconType.User} size={IconSize.Size13} />
              </span>
            </Button>
          </MembershipsPopup>
          {users.map((user, index) => (
            <span key={user.id} className={clsx(s.filterItem, index + 1 === users.length && s.lastFilterItem)}>
              <User
                name={user.name}
                avatarUrl={user.avatarUrl}
                size="tiny"
                onClick={() => handleRemoveUserClick(user.id)}
                isMember={boardMemberships.some((m) => m.user?.id === user.id)}
                isNotMemberTitle={t('common.noLongerBoardMember')}
                isRemovable
              />
            </span>
          ))}
          {users.length > 0 && (
            <Button variant={ButtonVariant.Icon} title={t('common.clearFilter')} onClick={handleRemoveAllUsersClick} className={s.clearButton}>
              <Icon type={IconType.Close} size={IconSize.Size10} />
            </Button>
          )}
        </span>
        <span className={clsx(s.filter, s.priorityFilter)}>
          <FiltersPriorityPopup priorities={priorities} onToggle={handlePriorityToggle} offset={16} wrapperClassName={s.popupWrapper}>
            <Button title={t('common.filterByPriority')} className={clsx(s.filterButton, priorities.length > 0 && s.filterButtonActive)}>
              <span className={s.filterTitle}>
                <Icon type={IconType.Priority} size={IconSize.Size14} />
              </span>
            </Button>
          </FiltersPriorityPopup>
          {priorities.map((value, index) => (
            <span key={value} className={clsx(s.filterItem, index + 1 === priorities.length && s.lastFilterItem)}>
              <Button className={s.priorityItem} title={t('common.clearFilter')} onClick={() => handlePriorityToggle(value)}>
                <span className={s.priorityItemValue}>
                  <PriorityValue value={value === 'none' ? '' : value} />
                </span>
              </Button>
            </span>
          ))}
          {priorities.length > 0 && (
            <Button variant={ButtonVariant.Icon} title={t('common.clearFilter')} onClick={handleRemoveAllPrioritiesClick} className={s.clearButton}>
              <Icon type={IconType.Close} size={IconSize.Size10} />
            </Button>
          )}
        </span>
        <span className={s.filter}>
          <LabelsPopup
            items={boardLabels}
            currentIds={labels.map((label) => label.id)}
            title={t('common.filterByLabels', { context: 'title' })}
            canEdit={canEdit}
            onSelect={onLabelAdd}
            onDeselect={onLabelRemove}
            onCreate={onLabelCreate}
            onUpdate={onLabelUpdate}
            onDelete={onLabelDelete}
            offset={16}
            wrapperClassName={s.popupWrapper}
          >
            <Button title={t('common.filterByLabels', { context: 'title' })} className={s.filterButton}>
              <span className={s.filterTitle}>
                <Icon type={IconType.Label} size={IconSize.Size13} />
              </span>
            </Button>
          </LabelsPopup>
          {labels.map((label, index) => (
            <span key={label.id} className={clsx(s.filterItem, index + 1 === labels.length && s.lastFilterItem)}>
              <Label name={label.name} color={label.color} variant="labels" onClick={() => handleRemoveLabelClick(label.id)} isRemovable />
            </span>
          ))}
          {labels.length > 0 && (
            <Button variant={ButtonVariant.Icon} title={t('common.clearFilter')} onClick={handleRemoveAllLabelsClick} className={s.clearButton}>
              <Icon type={IconType.Close} size={IconSize.Size10} />
            </Button>
          )}
        </span>
        <span className={s.filter}>
          <Button
            title={t('common.filterByNotifications', { context: 'title' })}
            className={clsx(s.filterButton, onlyWithNotificationsValue && s.filterButtonActive)}
            onClick={handleOnlyWithNotificationsChange}
          >
            <span className={s.filterTitle}>
              <Icon type={IconType.Bell} size={IconSize.Size13} />
            </span>
          </Button>
        </span>
        <span className={s.filter}>
          <FiltersDueDatePopup
            title={t('common.filterByDueDate', { context: 'title' })}
            defaultValue={dueDateValue}
            justSelectedDayDefaultValue={justSelectedDayValue}
            includeTaskDueDatesDefaultValue={includeTaskDueDatesValue}
            onUpdate={handleFilterDueDateChange}
            offset={16}
            wrapperClassName={s.popupWrapper}
          >
            <Button title={t('common.filterByDueDate', { context: 'title' })} className={clsx(s.filterButton, dueDateValue && s.filterButtonDueDateIsFiltered)}>
              <span className={s.filterTitle}>
                <Icon type={IconType.Calendar} size={IconSize.Size13} />
              </span>
              {dueDateValue && (
                <span className={clsx(s.filterItem, s.lastFilterItem, s.filterItemDueDate)}>
                  <DueDate value={dueDateValue} variant="card" isClickable />
                </span>
              )}
            </Button>
          </FiltersDueDatePopup>
          {dueDateValue && (
            <Button variant={ButtonVariant.Icon} title={t('common.clearFilter')} onClick={handleRemoveDueDateClick} className={clsx(s.clearButton, s.clearButtonDueDate)}>
              <Icon type={IconType.Close} size={IconSize.Size10} />
            </Button>
          )}
        </span>
      </>
    );
  },
);

Filters.propTypes = {
  users: PropTypes.array.isRequired, // eslint-disable-line react/forbid-prop-types
  labels: PropTypes.array.isRequired, // eslint-disable-line react/forbid-prop-types
  boardAndCardAndTaskMemberships: PropTypes.array.isRequired, // eslint-disable-line react/forbid-prop-types
  boardMemberships: PropTypes.array.isRequired, // eslint-disable-line react/forbid-prop-types
  boardLabels: PropTypes.array.isRequired, // eslint-disable-line react/forbid-prop-types
  canEdit: PropTypes.bool.isRequired,
  dueDate: PropTypes.instanceOf(Date),
  priorities: PropTypes.arrayOf(PropTypes.string),
  justSelectedDay: PropTypes.bool,
  includeTaskDueDates: PropTypes.bool,
  onlyWithNotifications: PropTypes.bool,
  onUserAdd: PropTypes.func.isRequired,
  onUserRemove: PropTypes.func.isRequired,
  onUserEmailLookup: PropTypes.func.isRequired,
  onLabelAdd: PropTypes.func.isRequired,
  onLabelRemove: PropTypes.func.isRequired,
  onLabelCreate: PropTypes.func.isRequired,
  onLabelUpdate: PropTypes.func.isRequired,
  onLabelDelete: PropTypes.func.isRequired,
  onBoardSearchParamsUpdate: PropTypes.func.isRequired,
};

Filters.defaultProps = {
  dueDate: undefined,
  priorities: [],
  justSelectedDay: false,
  includeTaskDueDates: false,
  onlyWithNotifications: false,
};

export default Filters;
