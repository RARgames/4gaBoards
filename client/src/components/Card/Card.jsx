import React, { useCallback, useRef, useEffect, useState, useMemo, useLayoutEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { startTimer, stopTimer } from '@4gaboards/utils';
import { attachClosestEdge } from '@atlaskit/pragmatic-drag-and-drop-hitbox/closest-edge';
import { combine } from '@atlaskit/pragmatic-drag-and-drop/combine';
import { draggable, dropTargetForElements } from '@atlaskit/pragmatic-drag-and-drop/element/adapter';
import clsx from 'clsx';
import PropTypes from 'prop-types';

import DroppableTypes from '../../constants/DroppableTypes';
import { CardNameEditModes } from '../../constants/Enums';
import Paths from '../../constants/Paths';
import { useCardDropSlot } from '../../lib/hooks/use-card-drop-slot';
import { dragKey, getDragData, useDropAnimation, hideIfPending } from '../../lib/hooks/use-drop-animation';
import useSelfAssignBySpacebar from '../../lib/hooks/use-self-assign-by-spacebar';
import { useUserDropSlot, useUserDropped, useUserDropTarget } from '../../lib/hooks/use-user-drop-slot';
import firefoxDndFix from '../../utils/firefox-dnd-fix';
import { withPathView, getPathView } from '../../utils/path-view';
import DueDate from '../DueDate';
import DueDateEditPopup from '../DueDateEditPopup';
import Label from '../Label';
import LabelsPopup from '../LabelsPopup';
import MembershipsPopup from '../MembershipsPopup';
import Priority from '../Priority';
import Tasks from '../Tasks';
import Timer from '../Timer';
import User from '../User';
import { Button, ButtonVariant, Icon, IconType, IconSize, LinkifiedTextRenderer } from '../Utils';
import { applyMentionExtras } from '../Utils/Mention';
import CardActionsPopup from './CardActionsPopup';
import NameEdit from './NameEdit';

import * as gs from '../../global.module.scss';
import * as s from './Card.module.scss';

const CARD_PLACEHOLDER_MARGIN = 8;

const Card = React.memo(
  ({
    id,
    index,
    name,
    isCompleted,
    dueDate,
    completedAt,
    timer,
    coverUrl,
    boardId,
    listId,
    projectId,
    isPersisted,
    isOpen,
    notificationsTotal,
    users,
    labels,
    priority,
    tasks,
    description,
    attachmentsCount,
    commentCount,
    allProjectsToLists,
    boardMemberships,
    boardAndCardMemberships,
    boardAndTaskMemberships,
    boardLabels,
    url,
    activities,
    isActivitiesFetching,
    isAllActivitiesFetched,
    lastActivityId,
    closestDueDate,
    canEdit,
    createdAt,
    createdBy,
    updatedAt,
    updatedBy,
    showFullDueDates,
    pathname,
    currentUserId,
    selfAssignBySpacebar,
    rightClickContextMenu,
    cardNameEditMode,
    onUpdate,
    onMove,
    onTransfer,
    onDuplicate,
    onDelete,
    onMarkCompleted,
    onUserAdd,
    onUserRemove,
    onUserEmailLookup,
    onBoardFetch,
    onLabelAdd,
    onLabelRemove,
    onLabelCreate,
    onLabelUpdate,
    onLabelDelete,
    onPrioritySelect,
    onTaskUpdate,
    onTaskDuplicate,
    onTaskDelete,
    onUserToTaskAdd,
    onUserFromTaskRemove,
    onTaskCreate,
    onTaskMove,
    onActivitiesFetch,
    onTaskActivitiesFetch,
    onNavigatePush,
  }) => {
    const [t] = useTranslation();
    const nameEdit = useRef(null);
    const cardRef = useRef(null);
    const wrapperRef = useRef(null);
    const droppedUserRef = useRef(null);
    const cardActionsPopupRef = useRef(null);
    const cardMembershipsPopupRef = useRef(null);
    const cardDueDateEditPopupRef = useRef(null);
    const cardLabelsPopupRef = useRef(null);
    const isAssignedToMe = users.some((user) => user.id === currentUserId);
    const assignedUserIds = useMemo(() => users.map((u) => u.id), [users]);
    const [isNameEditing, setIsNameEditing] = useState(false);

    const isDragging = useCardDropSlot((slot) => slot?.cardId === id);
    const placeholderHeight = useCardDropSlot((slot) => (slot && slot.listId === listId && slot.placeholderIndex === index ? slot.height : null));
    const userDropPlaceholder = useUserDropSlot((slot) => (slot && slot.cardId === id && !slot.taskId && slot.target === DroppableTypes.CARD ? slot.user : null));
    const droppedUserId = useUserDropped((slot) => (slot && slot.cardId === id && !slot.taskId && slot.target === DroppableTypes.CARD ? slot.userId : null));
    const key = dragKey(DroppableTypes.CARD, id);

    const handleSelfAssign = useCallback(() => onUserAdd(currentUserId, id), [onUserAdd, currentUserId, id]);
    const handleSelfUnassign = useCallback(() => onUserRemove(currentUserId, id), [onUserRemove, currentUserId, id]);
    const handleUserDrop = useCallback((userId) => onUserAdd(userId, id), [onUserAdd, id]);

    const scrollCardIntoView = useCallback(() => {
      cardRef.current?.scrollIntoView({
        behavior: 'auto',
        block: 'nearest',
        inline: 'nearest',
      });
    }, []);

    const handleClick = useCallback(
      (e) => {
        // Prevent card click if user is trying to edit card details such as tasks
        let { target } = e;
        while (target) {
          if (target.dataset.preventCardSwitch) {
            return;
          }
          if (target.classList.contains(s.card)) {
            break;
          }
          target = target.parentElement;
        }

        onNavigatePush(withPathView(Paths.CARDS.replace(':id', id), getPathView(pathname) && 'board'));
        if (document.activeElement) {
          document.activeElement.blur();
        }
      },
      [id, onNavigatePush, pathname],
    );

    // TODO should be possible without 200ms timeout, but it's not due to other issues - somewhere else
    // eslint-disable-next-line consistent-return
    useEffect(() => {
      if (isOpen) {
        const timeout = setTimeout(() => {
          scrollCardIntoView();
        }, 200);

        return () => clearTimeout(timeout);
      }
    }, [isOpen, scrollCardIntoView]);

    useEffect(() => {
      // DnD: the whole card is the drag handle and also a drop target (drop above/below it)
      const wrapper = wrapperRef.current;
      const card = cardRef.current;

      if (!wrapper || !card) {
        return undefined;
      }

      const data = { type: DroppableTypes.CARD, cardId: id, listId, index };

      return combine(
        draggable({
          element: wrapper,
          canDrag: () => isPersisted && canEdit && !isNameEditing,
          getInitialData: ({ input }) => ({
            ...data,
            height: card.offsetHeight,
            ...getDragData(card, input, key),
          }),
          onGenerateDragPreview: () => {
            cardActionsPopupRef.current?.close();
            cardMembershipsPopupRef.current?.close();
            cardDueDateEditPopupRef.current?.close();
            cardLabelsPopupRef.current?.close();
          },
        }),
        firefoxDndFix(wrapper),
        dropTargetForElements({
          element: wrapper,
          canDrop: ({ source }) => source.data.type === DroppableTypes.CARD,
          getData: ({ input, element: targetElement }) =>
            attachClosestEdge(data, {
              input,
              element: card || targetElement,
              allowedEdges: ['top', 'bottom'],
            }),
        }),
      );
    }, [id, listId, index, isPersisted, canEdit, key, isNameEditing]);

    useUserDropTarget(cardRef, {
      cardId: id,
      target: DroppableTypes.CARD,
      enabled: canEdit && isPersisted,
      assignedUserIds,
      onUserDrop: handleUserDrop,
    });

    useDropAnimation(cardRef, key);

    useLayoutEffect(() => {
      if (droppedUserId) hideIfPending(droppedUserRef.current, dragKey(DroppableTypes.USER, droppedUserId));
    });

    const handleToggleTimerClick = useCallback(() => {
      onUpdate({
        timer: timer.startedAt ? stopTimer(timer) : startTimer(timer),
      });
    }, [timer, onUpdate]);

    const handleNameEdit = useCallback(() => {
      nameEdit.current?.open();
    }, []);

    const handleDueDateUpdate = useCallback(
      (newDueDate) => {
        onUpdate({
          dueDate: newDueDate,
        });
      },
      [onUpdate],
    );

    const handlePrioritySelect = useCallback((value) => onPrioritySelect(id, priority, value), [id, priority, onPrioritySelect]);

    const handleNameUpdate = useCallback(
      (newName, submitData) => {
        if (newName !== name) {
          onUpdate({ name: newName });
        }
        applyMentionExtras(submitData, {
          currentUserIds: users.map((user) => user.id),
          currentLabelIds: labels.map((label) => label.id),
          onUserAdd: (userId) => onUserAdd(userId, id),
          onLabelAdd,
          onDueDateUpdate: handleDueDateUpdate,
        });
      },
      [name, users, labels, onUpdate, onUserAdd, id, onLabelAdd, handleDueDateUpdate],
    );

    const handleNameEditOpenChange = useCallback((isNameEditOpen) => {
      setIsNameEditing(isNameEditOpen);
    }, []);

    useSelfAssignBySpacebar(wrapperRef, {
      enabled: selfAssignBySpacebar && canEdit && isPersisted,
      isAssigned: isAssignedToMe,
      onAssign: handleSelfAssign,
      onUnassign: handleSelfUnassign,
    });

    const handleContextMenu = useCallback(
      (e) => {
        const shouldOpenNameEdit = canEdit && cardNameEditMode === CardNameEditModes.RIGHT_CLICK;
        if ((!rightClickContextMenu && !shouldOpenNameEdit) || !isPersisted) {
          return;
        }

        // Keep the native menu on links, inputs, etc.
        if (e.target.closest('a, input, textarea, [contenteditable="true"]')) {
          return;
        }

        e.preventDefault(); // Prevent browser context menu from opening
        if (shouldOpenNameEdit) {
          handleNameEdit();
        }
        if (rightClickContextMenu) {
          cardActionsPopupRef.current?.open();
        }
      },
      [rightClickContextMenu, isPersisted, canEdit, cardNameEditMode, handleNameEdit],
    );

    const visibleMembersCount = 3;
    const labelIds = labels.map((label) => label.id);

    const contentNode = (
      <>
        <div>
          <div className={s.detailsTitle}>
            <div title={name} className={clsx(s.name, isCompleted && s.nameCompleted)}>
              {isCompleted && <Icon type={IconType.Check} size={IconSize.Size13} title={t('common.done')} className={s.completedIcon} />}
              <span data-card-name>
                <LinkifiedTextRenderer text={name} />
              </span>
            </div>
          </div>
          {notificationsTotal > 0 && notificationsTotal <= 9 && <span className={s.notification}>{notificationsTotal}</span>}
          {notificationsTotal > 9 && <span className={clsx(s.notification, s.notificationFull)}>9+</span>}
        </div>
        {coverUrl && <img src={coverUrl} alt="" className={s.cover} draggable={false} />}
        {(priority.assignment || labels.length > 0 || tasks.length > 0 || description || attachmentsCount > 0 || commentCount > 0 || dueDate || timer || users.length > 0 || userDropPlaceholder) && (
          <div className={s.details}>
            {priority.assignment && (
              <div>
                <Priority definition={priority.definition} assignment={priority.assignment} variant="card" canEdit={canEdit} wrapperClassName={s.attachment} onSelect={handlePrioritySelect} />
              </div>
            )}
            {labels.length > 0 && (
              <span className={s.labels}>
                {labels.map((label) => (
                  <LabelsPopup
                    ref={cardLabelsPopupRef}
                    key={label.id}
                    items={boardLabels}
                    currentIds={labelIds}
                    onSelect={onLabelAdd}
                    onDeselect={onLabelRemove}
                    onCreate={onLabelCreate}
                    onUpdate={onLabelUpdate}
                    onDelete={onLabelDelete}
                    canEdit={canEdit}
                    offset={0}
                    wrapperClassName={clsx(s.attachment, s.attachmentLeft)}
                    disabled={!canEdit}
                  >
                    <Label name={label.name} color={label.color} variant="card" isClickable={canEdit} />
                  </LabelsPopup>
                ))}
              </span>
            )}
            {tasks.length > 0 && (
              <Tasks
                variant="card"
                isCardActive={isOpen}
                cardId={id}
                cardName={name}
                items={tasks}
                closestDueDate={closestDueDate}
                showFullDueDates={showFullDueDates}
                rightClickContextMenu={rightClickContextMenu}
                selfAssignBySpacebar={selfAssignBySpacebar}
                currentUserId={currentUserId}
                canEdit={canEdit}
                boardAndTaskMemberships={boardAndTaskMemberships}
                boardMemberships={boardMemberships}
                onCreate={onTaskCreate}
                onUpdate={onTaskUpdate}
                onMove={onTaskMove}
                onDuplicate={onTaskDuplicate}
                onDelete={onTaskDelete}
                onUserAdd={onUserToTaskAdd}
                onUserRemove={onUserFromTaskRemove}
                onUserEmailLookup={onUserEmailLookup}
                onActivitiesFetch={onTaskActivitiesFetch}
              />
            )}
            {(description || attachmentsCount > 0 || commentCount > 0 || dueDate || timer) && (
              <span className={s.attachments}>
                {description && (
                  <span className={clsx(s.attachment, s.attachmentLeft)}>
                    <Icon type={IconType.BarsStaggered} size={IconSize.Size14} className={s.detailsIcon} title={t('common.detailsDescription')} />
                  </span>
                )}
                {attachmentsCount > 0 && (
                  <span className={clsx(s.attachment, s.attachmentLeft)}>
                    <Icon type={IconType.Attach} size={IconSize.Size14} className={s.detailsIcon} title={t('common.detailsAttachments', { count: attachmentsCount })} />
                  </span>
                )}
                {commentCount > 0 && (
                  <span className={clsx(s.attachment, s.attachmentLeft)}>
                    <Icon type={IconType.Comment} size={IconSize.Size14} className={s.detailsIcon} title={t('common.detailsComments', { count: commentCount })} />
                  </span>
                )}
                {dueDate && (
                  <span className={clsx(s.attachment, s.attachmentLeft)}>
                    <DueDateEditPopup ref={cardDueDateEditPopupRef} defaultValue={dueDate} onUpdate={handleDueDateUpdate} disabled={!canEdit}>
                      <DueDate value={dueDate} completedAt={completedAt} variant="card" isClickable={canEdit} showFullDueDates={showFullDueDates} />
                    </DueDateEditPopup>
                  </span>
                )}
                {timer && (
                  <span className={clsx(s.attachment, s.attachmentLeft)} data-prevent-card-switch>
                    <Timer as="span" startedAt={timer.startedAt} total={timer.total} variant="card" onClick={canEdit ? handleToggleTimerClick : undefined} />
                  </span>
                )}
              </span>
            )}
            {(users.length > 0 || userDropPlaceholder) && (
              <span className={clsx(s.attachments, s.attachmentsRight, s.users)}>
                <div className={s.popupWrapper2}>
                  <MembershipsPopup
                    ref={cardMembershipsPopupRef}
                    items={boardAndCardMemberships}
                    currentUserIds={users.map((user) => user.id)}
                    memberships={boardMemberships}
                    onUserSelect={(userId) => onUserAdd(userId, id)}
                    onUserDeselect={(userId) => onUserRemove(userId, id)}
                    onUserEmailLookup={onUserEmailLookup}
                    offset={0}
                    disabled={!canEdit}
                  >
                    {userDropPlaceholder && (
                      <span className={clsx(s.attachment, s.user, s.userPlaceholder)}>
                        <User name={userDropPlaceholder.name} avatarUrl={userDropPlaceholder.avatarUrl} size="card" isMember />
                      </span>
                    )}
                    {users.slice(0, visibleMembersCount).map((user) => (
                      <span
                        key={user.id}
                        className={clsx(s.attachment, s.user)}
                        ref={user.id === droppedUserId ? droppedUserRef : undefined}
                        data-drag-key={user.id === droppedUserId ? dragKey(DroppableTypes.USER, user.id) : undefined}
                      >
                        <User name={user.name} avatarUrl={user.avatarUrl} size="card" isMember={boardMemberships.some((m) => m.user?.id === user.id)} isNotMemberTitle={t('common.noLongerBoardMember')} />
                      </span>
                    ))}
                    {users.length > visibleMembersCount && (
                      <span
                        className={clsx(s.attachment, s.user, s.moreUsers)}
                        title={users
                          .slice(visibleMembersCount)
                          .map((user) => user.name)
                          .join(',\n')}
                      >
                        +{users.length - visibleMembersCount}
                      </span>
                    )}
                  </MembershipsPopup>
                </div>
              </span>
            )}
          </div>
        )}
      </>
    );

    return (
      <div ref={wrapperRef} className={s.wrapper}>
        {placeholderHeight !== null && <div style={{ height: placeholderHeight + CARD_PLACEHOLDER_MARGIN }} />}
        <div ref={cardRef} className={clsx(s.card, isOpen && s.cardOpen, isNameEditing && s.cardEditing, isDragging && gs.hidden)} onContextMenu={handleContextMenu}>
          {isPersisted ? (
            <>
              <NameEdit
                ref={nameEdit}
                defaultValue={name}
                boardMemberships={boardMemberships}
                boardLabels={boardLabels}
                currentUserIds={users.map((user) => user.id)}
                currentLabelIds={labels.map((label) => label.id)}
                onUpdate={handleNameUpdate}
                onOpenChange={handleNameEditOpenChange}
              >
                {/* eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions */}
                <div
                  className={s.content}
                  onClick={(e) => {
                    const isShiftClickEdit = cardNameEditMode === CardNameEditModes.SHIFT_CLICK && e.shiftKey;
                    const isLeftClickEdit = cardNameEditMode === CardNameEditModes.LEFT_CLICK && e.target.closest('[data-card-name]');
                    if (canEdit && (isShiftClickEdit || isLeftClickEdit)) {
                      handleNameEdit();
                      return;
                    }

                    handleClick(e);
                  }}
                >
                  {contentNode}
                </div>
              </NameEdit>
              <div className={s.popupWrapper}>
                <CardActionsPopup
                  ref={cardActionsPopupRef}
                  card={{
                    id,
                    name,
                    isCompleted,
                    dueDate,
                    priority,
                    timer,
                    boardId,
                    listId,
                    projectId,
                    lastActivityId,
                  }}
                  projectsToLists={allProjectsToLists}
                  boardAndCardMemberships={boardAndCardMemberships}
                  boardMemberships={boardMemberships}
                  currentUserIds={users.map((user) => user.id)}
                  labels={boardLabels}
                  currentLabelIds={labels.map((label) => label.id)}
                  url={url}
                  canEdit={canEdit}
                  createdAt={createdAt}
                  createdBy={createdBy}
                  updatedAt={updatedAt}
                  updatedBy={updatedBy}
                  activities={activities}
                  isActivitiesFetching={isActivitiesFetching}
                  isAllActivitiesFetched={isAllActivitiesFetched}
                  onActivitiesFetch={onActivitiesFetch}
                  onNameEdit={handleNameEdit}
                  onUpdate={onUpdate}
                  onMarkCompleted={onMarkCompleted}
                  onMove={onMove}
                  onTransfer={onTransfer}
                  onDuplicate={onDuplicate}
                  onDelete={onDelete}
                  onUserAdd={onUserAdd}
                  onUserRemove={onUserRemove}
                  onUserEmailLookup={onUserEmailLookup}
                  onBoardFetch={onBoardFetch}
                  onLabelAdd={onLabelAdd}
                  onLabelRemove={onLabelRemove}
                  onLabelCreate={onLabelCreate}
                  onLabelUpdate={onLabelUpdate}
                  onLabelDelete={onLabelDelete}
                  onPrioritySelect={handlePrioritySelect}
                  position={cardNameEditMode === CardNameEditModes.RIGHT_CLICK ? 'right-start' : 'left-start'}
                  offset={0}
                  hideCloseButton
                >
                  <Button variant={ButtonVariant.Icon} title={t('common.editCard')} className={clsx(s.editCardButton, isNameEditing && s.editCardButtonHidden)}>
                    <Icon type={IconType.EllipsisVertical} size={IconSize.Size13} />
                  </Button>
                </CardActionsPopup>
              </div>
            </>
          ) : (
            <span className={s.content}>{contentNode}</span>
          )}
        </div>
      </div>
    );
  },
);

Card.propTypes = {
  id: PropTypes.string.isRequired,
  index: PropTypes.number.isRequired,
  name: PropTypes.string.isRequired,
  isCompleted: PropTypes.bool.isRequired,
  dueDate: PropTypes.instanceOf(Date),
  completedAt: PropTypes.instanceOf(Date),
  timer: PropTypes.object, // eslint-disable-line react/forbid-prop-types
  coverUrl: PropTypes.string,
  boardId: PropTypes.string.isRequired,
  listId: PropTypes.string.isRequired,
  projectId: PropTypes.string.isRequired,
  isPersisted: PropTypes.bool.isRequired,
  isOpen: PropTypes.bool.isRequired,
  notificationsTotal: PropTypes.number.isRequired,
  users: PropTypes.array.isRequired, // eslint-disable-line react/forbid-prop-types
  labels: PropTypes.array.isRequired, // eslint-disable-line react/forbid-prop-types
  priority: PropTypes.object.isRequired, // eslint-disable-line react/forbid-prop-types
  tasks: PropTypes.array.isRequired, // eslint-disable-line react/forbid-prop-types
  description: PropTypes.string,
  attachmentsCount: PropTypes.number.isRequired,
  commentCount: PropTypes.number.isRequired,
  allProjectsToLists: PropTypes.array.isRequired, // eslint-disable-line react/forbid-prop-types
  boardMemberships: PropTypes.array.isRequired, // eslint-disable-line react/forbid-prop-types
  boardAndCardMemberships: PropTypes.array.isRequired, // eslint-disable-line react/forbid-prop-types
  boardAndTaskMemberships: PropTypes.array.isRequired, // eslint-disable-line react/forbid-prop-types
  boardLabels: PropTypes.array.isRequired, // eslint-disable-line react/forbid-prop-types
  url: PropTypes.string.isRequired,
  activities: PropTypes.array.isRequired, // eslint-disable-line react/forbid-prop-types
  isActivitiesFetching: PropTypes.bool.isRequired,
  isAllActivitiesFetched: PropTypes.bool.isRequired,
  lastActivityId: PropTypes.string,
  closestDueDate: PropTypes.instanceOf(Date),
  canEdit: PropTypes.bool.isRequired,
  createdAt: PropTypes.instanceOf(Date),
  createdBy: PropTypes.object, // eslint-disable-line react/forbid-prop-types
  updatedAt: PropTypes.instanceOf(Date),
  updatedBy: PropTypes.object, // eslint-disable-line react/forbid-prop-types
  showFullDueDates: PropTypes.bool.isRequired,
  pathname: PropTypes.string.isRequired,
  currentUserId: PropTypes.string.isRequired,
  selfAssignBySpacebar: PropTypes.bool.isRequired,
  rightClickContextMenu: PropTypes.bool.isRequired,
  cardNameEditMode: PropTypes.oneOf(Object.values(CardNameEditModes)),
  onUpdate: PropTypes.func.isRequired,
  onMarkCompleted: PropTypes.func.isRequired,
  onMove: PropTypes.func.isRequired,
  onTransfer: PropTypes.func.isRequired,
  onDuplicate: PropTypes.func.isRequired,
  onDelete: PropTypes.func.isRequired,
  onUserAdd: PropTypes.func.isRequired,
  onUserRemove: PropTypes.func.isRequired,
  onUserEmailLookup: PropTypes.func.isRequired,
  onBoardFetch: PropTypes.func.isRequired,
  onLabelAdd: PropTypes.func.isRequired,
  onLabelRemove: PropTypes.func.isRequired,
  onLabelCreate: PropTypes.func.isRequired,
  onLabelUpdate: PropTypes.func.isRequired,
  onLabelDelete: PropTypes.func.isRequired,
  onPrioritySelect: PropTypes.func.isRequired,
  onTaskUpdate: PropTypes.func.isRequired,
  onTaskDuplicate: PropTypes.func.isRequired,
  onTaskDelete: PropTypes.func.isRequired,
  onUserToTaskAdd: PropTypes.func.isRequired,
  onUserFromTaskRemove: PropTypes.func.isRequired,
  onTaskCreate: PropTypes.func.isRequired,
  onTaskMove: PropTypes.func.isRequired,
  onActivitiesFetch: PropTypes.func.isRequired,
  onTaskActivitiesFetch: PropTypes.func.isRequired,
  onNavigatePush: PropTypes.func.isRequired,
};

Card.defaultProps = {
  dueDate: undefined,
  completedAt: undefined,
  timer: undefined,
  coverUrl: undefined,
  description: undefined,
  lastActivityId: undefined,
  closestDueDate: undefined,
  createdAt: undefined,
  createdBy: undefined,
  updatedAt: undefined,
  updatedBy: undefined,
  cardNameEditMode: CardNameEditModes.SHIFT_CLICK,
};

export default Card;
