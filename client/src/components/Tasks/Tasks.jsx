import React, { useCallback, useEffect, useRef, useImperativeHandle } from 'react';
import { useTranslation } from 'react-i18next';
import { combine } from '@atlaskit/pragmatic-drag-and-drop/combine';
import { dropTargetForElements, monitorForElements } from '@atlaskit/pragmatic-drag-and-drop/element/adapter';
import clsx from 'clsx';
import PropTypes from 'prop-types';

import DroppableTypes from '../../constants/DroppableTypes';
import { useToggle } from '../../lib/hooks';
import { clearTaskDropSlot, resolveTaskDropSlot, setTaskDropSlot, useTaskDropSlot } from '../../lib/hooks/use-task-drop-slot';
import DueDate from '../DueDate';
import { Button, ButtonVariant, ProgressBar, ProgressBarSize, Icon, IconType, IconSize } from '../Utils';
import Task from './Task';
import TaskAdd from './TaskAdd';

import * as s from './Tasks.module.scss';

const VARIANTS = {
  CARD: 'card',
  CARDMODAL: 'cardModal',
  LISTVIEW: 'listView',
};

const Tasks = React.forwardRef(
  (
    {
      cardId,
      cardName,
      variant,
      isCardActive,
      items,
      closestDueDate,
      showFullDueDates,
      rightClickContextMenu,
      selfAssignBySpacebar,
      currentUserId,
      canEdit,
      boardAndTaskMemberships,
      boardMemberships,
      onCreate,
      onUpdate,
      onDuplicate,
      onMove,
      onDelete,
      onUserAdd,
      onUserRemove,
      onUserEmailLookup,
      onMouseEnterTasks,
      onMouseLeaveTasks,
      onActivitiesFetch,
    },
    ref,
  ) => {
    const [t] = useTranslation();
    const taskAddRef = useRef(null);
    const tasksRef = useRef(null);
    const [isOpen, toggleOpen] = useToggle();
    const tasksCount = items.length;

    const placeholderHeight = useTaskDropSlot((slot) => (slot && slot.cardId === cardId && slot.variant === variant && slot.placeholderIndex >= tasksCount ? slot.height : null));

    const handleToggleClick = useCallback(() => {
      toggleOpen();
    }, [toggleOpen]);

    const openTaskAdd = useCallback(() => {
      taskAddRef.current?.open();
    }, []);

    useImperativeHandle(
      ref,
      () => ({
        openTaskAdd,
      }),
      [openTaskAdd],
    );

    useEffect(() => {
      const cleanups = [
        monitorForElements({
          canMonitor: ({ source }) => source.data.type === DroppableTypes.TASK && source.data.cardId === cardId && source.data.variant === variant,
          onDragStart: ({ source, location }) => setTaskDropSlot(resolveTaskDropSlot(source, location)),
          onDrag: ({ source, location }) => setTaskDropSlot(resolveTaskDropSlot(source, location)),
          onDrop: ({ source, location }) => {
            const destination = resolveTaskDropSlot(source, location);
            setTaskDropSlot(null);

            if (destination.index !== source.data.index) {
              onMove(source.data.taskId, destination.index);
            }
          },
        }),
        () => clearTaskDropSlot(cardId, variant),
      ];

      if (tasksRef.current) {
        cleanups.push(
          dropTargetForElements({
            element: tasksRef.current,
            canDrop: ({ source }) => source.data.type === DroppableTypes.TASK && source.data.cardId === cardId && source.data.variant === variant,
            getData: () => ({ type: DroppableTypes.TASK, cardId, variant, endIndex: tasksCount }),
          }),
        );
      }

      return combine(...cleanups);
    }, [cardId, variant, tasksCount, isOpen, onMove]);

    const handleUpdate = useCallback(
      (id, data) => {
        onUpdate(id, data);
      },
      [onUpdate],
    );

    const handleDelete = useCallback(
      (id) => {
        onDelete(id);
      },
      [onDelete],
    );

    const handleUserAdd = useCallback(
      (taskId, userId) => {
        onUserAdd(userId, taskId, cardId);
      },
      [cardId, onUserAdd],
    );

    const handleUserRemove = useCallback(
      (taskId, userId) => {
        onUserRemove(userId, taskId);
      },
      [onUserRemove],
    );

    const completedItems = items.filter((item) => item.isCompleted);
    const isScrollLimited = variant !== VARIANTS.CARDMODAL;

    const tasksNode = (
      <div ref={tasksRef} onMouseEnter={onMouseEnterTasks} onMouseLeave={onMouseLeaveTasks} data-prevent-card-switch>
        <div className={clsx(isScrollLimited && s.tasksScrollable)}>
          {items.map((item, index) => (
            <Task
              cardId={cardId}
              cardName={cardName}
              variant={variant}
              key={item.id}
              id={item.id}
              index={index}
              name={item.name}
              dueDate={item.dueDate}
              completedAt={item.completedAt}
              showFullDueDates={showFullDueDates}
              rightClickContextMenu={rightClickContextMenu}
              selfAssignBySpacebar={selfAssignBySpacebar}
              currentUserId={currentUserId}
              boardAndTaskMemberships={boardAndTaskMemberships}
              boardMemberships={boardMemberships}
              users={item.users}
              activities={item.activities}
              isActivitiesFetching={item.isActivitiesFetching}
              isAllActivitiesFetched={item.isAllActivitiesFetched}
              lastActivityId={item.lastActivityId}
              isCompleted={item.isCompleted}
              isPersisted={item.isPersisted}
              canEdit={canEdit}
              createdAt={item.createdAt}
              createdBy={item.createdBy}
              updatedAt={item.updatedAt}
              updatedBy={item.updatedBy}
              onUpdate={(data) => handleUpdate(item.id, data)}
              onDuplicate={() => onDuplicate(item.id)}
              onDelete={() => handleDelete(item.id)}
              onUserAdd={(userId) => handleUserAdd(item.id, userId)}
              onUserRemove={(userId) => handleUserRemove(item.id, userId)}
              onUserEmailLookup={onUserEmailLookup}
              onActivitiesFetch={() => onActivitiesFetch(item.id)}
            />
          ))}
          {placeholderHeight !== null && <div style={{ height: placeholderHeight }} />}
        </div>
        {canEdit && (
          <TaskAdd ref={taskAddRef} boardMemberships={boardMemberships} onCreate={onCreate}>
            <Button
              variant={ButtonVariant.Default}
              content={t('common.addTask')}
              className={clsx(s.taskButton, variant === VARIANTS.CARD && s.taskButtonCard, isCardActive && variant === VARIANTS.CARD && s.taskButtonCardActive)}
            />
          </TaskAdd>
        )}
      </div>
    );

    return (
      <div className={clsx(variant !== VARIANTS.LISTVIEW ? s.wrapper : s.wrapperListView)}>
        {items.length > 0 && (
          <div className={clsx(s.progressWrapper, isOpen && s.progressWrapperOpen)}>
            <ProgressBar value={completedItems.length} total={items.length} size={ProgressBarSize.Tiny} className={clsx(variant === VARIANTS.CARDMODAL ? s.progress : s.progressCard)} />
            {variant !== VARIANTS.CARDMODAL && (
              <div className={s.progressItems}>
                {closestDueDate && (
                  <DueDate variant="tasksCard" value={closestDueDate} titlePrefix={t('common.dueDateSummary')} iconSize={IconSize.Size12} className={s.dueDateSummary} showFullDueDates={showFullDueDates} />
                )}
                <Button
                  variant={ButtonVariant.Icon}
                  title={isOpen ? t('common.hideTasks') : t('common.showTasks')}
                  onClick={handleToggleClick}
                  className={s.toggleTasksButton}
                  data-prevent-card-switch
                  data-self-assign-card
                >
                  {completedItems.length}/{items.length}
                  <Icon type={IconType.TriangleDown} size={IconSize.Size8} className={clsx(s.countToggleIcon, isOpen && s.countToggleIconOpened)} />
                </Button>
              </div>
            )}
          </div>
        )}
        {variant === VARIANTS.CARDMODAL && tasksNode}
        {variant === VARIANTS.CARD && isOpen && tasksNode}
        {variant === VARIANTS.LISTVIEW && isOpen && tasksNode}
      </div>
    );
  },
);

Tasks.propTypes = {
  cardId: PropTypes.string.isRequired,
  cardName: PropTypes.string.isRequired,
  variant: PropTypes.oneOf(Object.values(VARIANTS)).isRequired,
  isCardActive: PropTypes.bool,
  items: PropTypes.array.isRequired, // eslint-disable-line react/forbid-prop-types
  closestDueDate: PropTypes.instanceOf(Date),
  showFullDueDates: PropTypes.bool.isRequired,
  rightClickContextMenu: PropTypes.bool.isRequired,
  selfAssignBySpacebar: PropTypes.bool.isRequired,
  currentUserId: PropTypes.string.isRequired,
  canEdit: PropTypes.bool.isRequired,
  boardAndTaskMemberships: PropTypes.array.isRequired, // eslint-disable-line react/forbid-prop-types
  boardMemberships: PropTypes.array.isRequired, // eslint-disable-line react/forbid-prop-types
  onCreate: PropTypes.func.isRequired,
  onUpdate: PropTypes.func.isRequired,
  onDuplicate: PropTypes.func.isRequired,
  onMove: PropTypes.func.isRequired,
  onDelete: PropTypes.func.isRequired,
  onUserAdd: PropTypes.func.isRequired,
  onUserRemove: PropTypes.func.isRequired,
  onUserEmailLookup: PropTypes.func.isRequired,
  onMouseEnterTasks: PropTypes.func,
  onMouseLeaveTasks: PropTypes.func,
  onActivitiesFetch: PropTypes.func.isRequired,
};

Tasks.defaultProps = {
  isCardActive: false,
  closestDueDate: undefined,
  onMouseEnterTasks: () => {},
  onMouseLeaveTasks: () => {},
};

export default Tasks;
