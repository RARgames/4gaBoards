import React, { useCallback, useEffect, useRef, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  useTable,
  tableFeatures,
  flexRender,
  rowSortingFeature,
  rowPaginationFeature,
  columnVisibilityFeature,
  columnSizingFeature,
  columnResizingFeature,
  createSortedRowModel,
  createPaginatedRowModel,
  sortFns,
} from '@tanstack/react-table';
import clsx from 'clsx';
import PropTypes from 'prop-types';

import Paths from '../../../constants/Paths';
import { consumeSpaceKey } from '../../../lib/hooks/use-self-assign-by-spacebar';
import { withPathView, getPathView } from '../../../utils/path-view';
import CardAddPopup from '../../CardAddPopup';
import ListAddPopup from '../../ListAddPopup';
import { Button, ButtonVariant, Icon, IconType, IconSize, Table } from '../../Utils';
import { NameCellRenderer, LabelsCellRenderer, MembersCellRenderer, ListNameCellRenderer, DueDateCellRenderer, TimerCellRenderer, TasksCellRenderer, ActionsCellRenderer } from './Renderers';

import * as gs from '../../../global.module.scss';
import * as s from './ListView.module.scss';

const DEFAULT_COLUMN_VISIBILITY = {
  notificationsCount: true,
  coverUrl: false,
  isCompleted: true,
  name: true,
  labels: true,
  users: true,
  listName: true,
  hasDescription: true,
  attachmentsCount: true,
  commentCount: true,
  dueDate: true,
  closestDueDate: true,
  timer: true,
  tasks: true,
  createdAt: false,
  createdBy: false,
  updatedAt: false,
  updatedBy: false,
  description: false,
  actions: true,
};

const features = tableFeatures({
  rowSortingFeature,
  rowPaginationFeature,
  columnVisibilityFeature,
  columnSizingFeature,
  columnResizingFeature,
  sortedRowModel: createSortedRowModel(),
  paginatedRowModel: createPaginatedRowModel(),
  sortFns,
});

const ListView = React.memo(
  ({
    isCardModalOpened,
    currentCardId,
    filteredCards,
    isGithubConnected,
    githubRepo,
    lists,
    boardLabels,
    boardMemberships,
    listViewStyle,
    listViewColumnVisibility,
    listViewFitScreen,
    listViewItemsPerPage,
    showFullDueDates,
    selfAssignBySpacebar,
    rightClickContextMenu,
    currentCardIndex,
    canEdit,
    currentUserId,
    preferredDetailsFont,
    pathname,
    onCardCreate,
    onListCreate,
    onUserPrefsUpdate,
    onNavigatePush,
    onUserAdd,
    onUserRemove,
  }) => {
    const [t] = useTranslation();
    const tableRef = useRef(null);
    const tableInstanceRef = useRef(null);
    const resetColumnWidthsRef = useRef(null);
    const tableBodyRef = useRef(null);
    const rowRefs = useRef({});
    const [nameCellFns, setNameCellFns] = useState({});
    const [hoveredCardId, setHoveredCardId] = useState(null);
    const prevFilteredCardIdsRef = useRef([]);
    const initialPageIndexRef = useRef(null);
    if (initialPageIndexRef.current === null) {
      const pageSize = listViewItemsPerPage === 'all' ? Number.MAX_SAFE_INTEGER : Number(listViewItemsPerPage);
      const pageIndex = Math.floor(currentCardIndex / pageSize);
      initialPageIndexRef.current = { pageIndex: pageIndex === -1 ? 0 : pageIndex, pageSize };
    }

    const { columnVisibility, setColumnVisibility, pagination, setPagination, sorting, setSorting, handleResetColumnSortingClick } = Table.HooksState(
      listViewColumnVisibility,
      initialPageIndexRef.current.pageIndex,
      initialPageIndexRef.current.pageSize,
    );

    const handleClick = useCallback(
      (e, id) => {
        // Prevent card click if user is trying to edit card details such as tasks
        let { target } = e;
        while (target) {
          if (target.dataset.preventCardSwitch) {
            return;
          }
          if (target.dataset.preventCardSwitchEnd) {
            break;
          }
          target = target.parentElement;
        }

        onNavigatePush(withPathView(Paths.CARDS.replace(':id', id), getPathView(pathname) && 'list'));
        if (document.activeElement) {
          document.activeElement.blur();
        }
      },
      [onNavigatePush, pathname],
    );

    const handleContextMenu = useCallback(
      (e, isPersisted) => {
        if (!rightClickContextMenu || !isPersisted) {
          return;
        }

        // Prevent popup for closing when right-clicking inside it
        if (!e.currentTarget.contains(e.target)) {
          e.preventDefault(); // Prevent browser context menu from opening
          return;
        }

        if (e.target.closest('a, input, textarea, [contenteditable="true"]')) {
          return;
        }

        const trigger = e.currentTarget.querySelector('[data-card-context-menu-trigger]');
        if (trigger) {
          e.preventDefault(); // Prevent browser context menu from opening
          trigger.dataset.contextMenuX = String(e.clientX);
          trigger.dataset.contextMenuY = String(e.clientY);
          trigger.click();
        }
      },
      [rightClickContextMenu],
    );

    useEffect(() => {
      if (!selfAssignBySpacebar || !canEdit || !hoveredCardId) return undefined;

      const card = filteredCards.find((item) => item.id === hoveredCardId);
      if (!card?.isPersisted) return undefined;

      const handleKeyDown = (e) => {
        if (e.target.closest?.('button, a')) return; // Space belongs to the focused control, even when the pointer is over another card.
        const row = rowRefs.current[card.id];
        if (!row?.matches(':hover')) return; // extra check if mouse is over
        if (!consumeSpaceKey(e, row)) return;

        if (card.users.some((user) => user.id === currentUserId)) {
          onUserRemove(currentUserId, card.id);
        } else {
          onUserAdd(currentUserId, card.id);
        }
      };

      document.addEventListener('keydown', handleKeyDown);
      return () => document.removeEventListener('keydown', handleKeyDown);
    }, [canEdit, currentUserId, filteredCards, hoveredCardId, onUserAdd, onUserRemove, selfAssignBySpacebar]);

    const handleResetColumnVisibilityClick = useCallback(() => {
      setColumnVisibility(DEFAULT_COLUMN_VISIBILITY);
    }, [setColumnVisibility]);

    const handleColumnVisibilityChange = useCallback(
      (updater) => {
        setColumnVisibility((prev) => {
          const next = typeof updater === 'function' ? updater(prev) : updater;
          const changedColumns = Object.keys(next).filter((key) => next[key] !== prev[key]);
          const nowHidden = changedColumns.filter((col) => next[col] === false);
          if (nowHidden.length > 0) {
            setSorting((prevSorting) => prevSorting.filter((sort) => !nowHidden.includes(sort.id)));
          }
          return next;
        });
      },
      [setColumnVisibility, setSorting],
    );

    const handlePaginationChange = useCallback(
      (updater) => {
        setPagination((prev) => {
          const next = typeof updater === 'function' ? updater(prev) : updater;
          if (next.pageSize !== prev.pageSize) {
            const nextPageIndex = Math.floor(currentCardIndex / next.pageSize);
            next.pageIndex = nextPageIndex === -1 ? 0 : nextPageIndex;
          }
          if (next.pageIndex !== prev.pageIndex) {
            tableBodyRef.current?.scrollTo({ top: 0 });
          }
          return next;
        });
      },
      [currentCardIndex, setPagination],
    );

    const handleResetColumnWidthsClick = useCallback(() => {
      resetColumnWidthsRef.current?.();
    }, []);

    const sortFunctions = Table.HooksSorting(tableInstanceRef);

    const columns = useMemo(
      () => [
        {
          accessorKey: 'notificationsCount',
          header: <Icon type={IconType.Bell} size={IconSize.Size13} className={s.iconTableHeader} title={t('common.notifications')} />,
          cell: Table.Renderers.NumberCellRenderer,
          enableSorting: true,
          sortDescFirst: true,
          meta: { headerTitle: t('common.notifications'), headerSize: 20 },
          cellProps: { hideOnZero: true, getTitle: (trans, count) => trans('common.detailsNotifications', { count }) },
        },
        {
          accessorKey: 'coverUrl',
          header: <Icon type={IconType.Image} size={IconSize.Size13} className={s.iconTableHeader} title={t('common.coverImage')} />,
          cell: Table.Renderers.ImageCellRenderer,
          enableSorting: true,
          sortUndefined: 'last',
          sortDescFirst: true,
          meta: { headerTitle: t('common.coverImage'), minSize: 50, headerSize: 20 },
        },
        {
          accessorKey: 'isCompleted',
          header: <Icon type={IconType.Check} size={IconSize.Size13} className={s.iconTableHeader} title={t('common.done')} />,
          cell: Table.Renderers.BoolCellRenderer,
          enableSorting: true,
          meta: { headerTitle: t('common.done'), size: 20 },
          cellProps: { title: t('common.done') },
        },
        {
          accessorKey: 'name',
          header: t('common.name'),
          cell: NameCellRenderer,
          enableSorting: true,
          sortFn: sortFunctions.localeSortFn,
          meta: { headerTitle: t('common.name') },
          cellProps: { onSetNameCellFns: setNameCellFns },
        },
        {
          accessorKey: 'labels',
          header: t('common.labels'),
          cell: LabelsCellRenderer,
          enableSorting: true,
          sortFn: sortFunctions.recursiveNameSortFn,
          meta: { headerTitle: t('common.labels') },
        },
        {
          accessorKey: 'users',
          header: t('common.members'),
          cell: MembersCellRenderer,
          enableSorting: true,
          sortFn: sortFunctions.recursiveNameSortFn,
          meta: {
            headerTitle: t('common.members'),
            getCellWidthWithArrayLength: (length) => length * 27,
          },
        },
        {
          accessorKey: 'listName',
          header: t('common.list'),
          cell: ListNameCellRenderer,
          enableSorting: true,
          sortFn: sortFunctions.localeSortFn,
          meta: { headerTitle: t('common.list') },
        },
        {
          accessorKey: 'hasDescription',
          header: <Icon type={IconType.BarsStaggered} size={IconSize.Size13} className={s.iconTableHeader} title={t('common.hasDescription')} />,
          cell: Table.Renderers.BoolCellRenderer,
          enableSorting: true,
          sortDescFirst: true,
          meta: { headerTitle: t('common.hasDescription'), headerSize: 20 },
          cellProps: { getTitle: (trans) => trans('common.detailsDescription') },
        },
        {
          accessorKey: 'attachmentsCount',
          header: <Icon type={IconType.Attach} size={IconSize.Size13} className={s.iconTableHeader} title={t('common.attachmentCount')} />,
          cell: Table.Renderers.NumberCellRenderer,
          enableSorting: true,
          sortDescFirst: true,
          meta: { headerTitle: t('common.attachmentCount'), headerSize: 20 },
          cellProps: { hideOnZero: true, getTitle: (trans, count) => trans('common.detailsAttachments', { count }) },
        },
        {
          accessorKey: 'commentCount',
          header: <Icon type={IconType.Comment} size={IconSize.Size13} className={s.iconTableHeader} title={t('common.commentCount')} />,
          cell: Table.Renderers.NumberCellRenderer,
          enableSorting: true,
          sortDescFirst: true,
          meta: { headerTitle: t('common.commentCount'), headerSize: 20 },
          cellProps: { hideOnZero: true, getTitle: (trans, count) => trans('common.detailsComments', { count }) },
        },
        {
          accessorKey: 'dueDate',
          header: t('common.dueDate', { context: 'title' }),
          cell: DueDateCellRenderer,
          enableSorting: true,
          sortUndefined: 'last',
          meta: { headerTitle: t('common.dueDate', { context: 'title' }), suggestedSize: 110 },
          cellProps: { showFullDueDates },
        },
        {
          accessorKey: 'closestDueDate',
          header: t('common.closestDueDate', { context: 'title' }),
          cell: DueDateCellRenderer,
          enableSorting: true,
          sortUndefined: 'last',
          meta: { headerTitle: t('common.closestDueDate', { context: 'title' }), suggestedSize: 110 },
          cellProps: { isReadOnly: true, titlePrefix: t('common.cardDueDateSummary'), showFullDueDates },
        },
        {
          accessorKey: 'timer',
          header: t('common.timer'),
          cell: TimerCellRenderer,
          enableSorting: true,
          sortUndefined: 'last',
          sortDescFirst: true,
          sortFn: sortFunctions.timerSortFn,
          meta: { headerTitle: t('common.timer') },
        },
        {
          accessorKey: 'tasks',
          header: t('common.tasks'),
          cell: TasksCellRenderer,
          enableSorting: true,
          sortDescFirst: true,
          sortFn: sortFunctions.lengthSortFn,
          meta: { headerTitle: t('common.tasks') },
        },
        {
          accessorKey: 'createdAt',
          header: t('common.createdAt'),
          cell: Table.Renderers.DateCellRenderer,
          enableSorting: true,
          meta: { headerTitle: t('common.createdAt'), suggestedSize: 100 },
          cellProps: { showFullDueDates },
        },
        {
          accessorKey: 'createdBy',
          header: t('common.createdBy'),
          cell: Table.Renderers.UserCellRenderer,
          enableSorting: true,
          sortFn: sortFunctions.recursiveNameSortFn,
          meta: { headerTitle: t('common.createdBy') },
          cellProps: { getIsMember: (id) => boardMemberships.some((m) => m.user?.id === id), isNotMemberTitle: t('common.noLongerBoardMember') },
        },
        {
          accessorKey: 'updatedAt',
          header: t('common.updatedAt'),
          cell: Table.Renderers.DateCellRenderer,
          enableSorting: true,
          sortUndefined: 'last',
          meta: { headerTitle: t('common.updatedAt'), suggestedSize: 100 },
          cellProps: { showFullDueDates },
        },
        {
          accessorKey: 'updatedBy',
          header: t('common.updatedBy'),
          cell: Table.Renderers.UserCellRenderer,
          enableSorting: true,
          sortFn: sortFunctions.recursiveNameSortFn,
          meta: { headerTitle: t('common.updatedBy') },
          cellProps: { getIsMember: (id) => boardMemberships.some((m) => m.user?.id === id), isNotMemberTitle: t('common.noLongerBoardMember') },
        },
        {
          accessorKey: 'description',
          header: t('common.description'),
          cell: Table.Renderers.MarkdownCellRenderer,
          enableSorting: false,
          meta: { headerTitle: t('common.description') },
          cellProps: { isGithubConnected, githubRepo, preferredDetailsFont },
        },
        {
          accessorKey: 'actions',
          header: Table.Renderers.ActionsHeaderRenderer,
          cell: ActionsCellRenderer,
          enableSorting: false,
          enableResizing: false,
          meta: { size: 30 },
          headerProps: {
            fitScreen: listViewFitScreen,
            userPrefsKeys: {
              columnVisibility: 'listViewColumnVisibility',
              fitScreen: 'listViewFitScreen',
            },
            onResetColumnSorting: handleResetColumnSortingClick,
            onResetColumnWidths: handleResetColumnWidthsClick,
            onResetColumnVisibility: handleResetColumnVisibilityClick,
            onUserPrefsUpdate,
          },
          cellProps: { onOpenNameEdit: (id) => nameCellFns[id]?.open() },
        },
      ],
      [
        t,
        sortFunctions,
        isGithubConnected,
        githubRepo,
        preferredDetailsFont,
        showFullDueDates,
        listViewFitScreen,
        handleResetColumnSortingClick,
        handleResetColumnWidthsClick,
        handleResetColumnVisibilityClick,
        onUserPrefsUpdate,
        boardMemberships,
        nameCellFns,
      ],
    );

    const { handleSortingChange } = Table.HooksPost(columns, setSorting);

    const table = useTable({
      features,
      data: filteredCards,
      getRowId: (card) => card.id,
      columns,
      autoResetPageIndex: false,
      enableMultiSort: true,
      columnResizeMode: 'onChange',
      state: { sorting, columnVisibility, pagination },
      onSortingChange: handleSortingChange,
      onColumnVisibilityChange: handleColumnVisibilityChange,
      onPaginationChange: handlePaginationChange,
      style: listViewStyle === 'compact' ? Table.Style.Compact : Table.Style.Default,
    });

    tableInstanceRef.current = table;

    const { handleResetColumnWidthsClick: resetColumnWidths, handleResizerMouseDown } = Table.HooksPre(tableRef, table, {
      autoFit: true,
      autoFitScreen: listViewFitScreen,
      refitKey: `${isCardModalOpened}-${JSON.stringify(sorting)}`,
      sorting,
    });
    resetColumnWidthsRef.current = resetColumnWidths;

    const scrollCardIntoView = useCallback(() => {
      setTimeout(() => {
        rowRefs.current[currentCardId]?.scrollIntoView({ behavior: 'auto', block: 'center' });
      }, 0);
    }, [currentCardId]);

    useEffect(() => {
      scrollCardIntoView();
    }, [scrollCardIntoView, pagination]);

    const adjustPageIndex = useCallback(() => {
      const currentCardIds = filteredCards.map((card) => card.id);
      const prevCardIds = prevFilteredCardIdsRef.current;
      const haveCardsChanged = prevCardIds.length !== currentCardIds.length || prevCardIds.some((id, index) => id !== currentCardIds[index]);

      if (haveCardsChanged) {
        const { pageSize } = table.store.state.pagination;
        const pageIndex = Math.floor(currentCardIndex / pageSize);
        setPagination((prev) => ({ ...prev, pageIndex: pageIndex === -1 ? 0 : pageIndex }));
        scrollCardIntoView();
        handleResetColumnWidthsClick();
      }

      prevFilteredCardIdsRef.current = currentCardIds;
    }, [currentCardIndex, filteredCards, handleResetColumnWidthsClick, scrollCardIntoView, setPagination, table]);

    useEffect(() => {
      adjustPageIndex();
    }, [adjustPageIndex]);

    return (
      <div className={s.listViewWrapper}>
        <Table.Container>
          <Table.Wrapper isPaginated className={clsx(s.wrapper, gs.scrollableX)}>
            <Table ref={tableRef} style={{ width: `${table.getCenterTotalSize()}px` }}>
              <Table.Header style={listViewStyle === 'compact' ? Table.Style.Compact : Table.Style.Default}>
                {table.getHeaderGroups().map((headerGroup) => (
                  <Table.HeaderRow key={headerGroup.id}>
                    {headerGroup.headers.map((header) => {
                      const canSort = header.column.getCanSort();
                      const sortedState = header.column.getIsSorted();
                      const sortDirection = sortedState === 'asc' ? 'ascending' : 'descending';
                      const sortIndex = sorting.length > 1 ? sorting.findIndex((so) => so.id === header.column.id) + 1 : null;

                      const heading = flexRender(header.column.columnDef.header, header.getContext());

                      return (
                        <Table.HeaderCell
                          key={header.id}
                          style={{ width: `${header.getSize()}px` }}
                          colSpan={header.colSpan}
                          onClick={(e) => handleSortingChange(e, canSort, { id: header.column.id, desc: sortedState === 'asc' })}
                          className={clsx(canSort && gs.cursorPointer)}
                          title={header.column.columnDef.meta?.headerTitle}
                          aria-label={header.column.columnDef.meta?.headerAriaLabel}
                          aria-sort={sortedState && (!sortIndex || sortIndex === 1) ? sortDirection : undefined}
                          isCentered
                        >
                          {canSort ? (
                            <Button className={s.sortButton} aria-label={header.column.columnDef.meta?.headerTitle}>
                              {heading}
                            </Button>
                          ) : (
                            heading
                          )}
                          <Table.SortingIndicator sortedState={sortedState} sortIndex={sortIndex} />
                          {header.column.getCanResize() && <Table.Resizer data-prevent-sorting onMouseDown={(e) => handleResizerMouseDown(e, header)} title={t('common.resizeColumn')} />}
                        </Table.HeaderCell>
                      );
                    })}
                  </Table.HeaderRow>
                ))}
              </Table.Header>
              <Table.Body ref={tableBodyRef} className={gs.scrollableY} style={listViewStyle === 'compact' ? Table.Style.Compact : Table.Style.Default}>
                {table.getRowModel().rows.map((row) => (
                  <Table.Row
                    // eslint-disable-next-line no-return-assign
                    ref={(el) => (rowRefs.current[row.original.id] = el)}
                    key={row.id}
                    selected={row.original.id === currentCardId}
                    tabIndex={row.original.isPersisted ? 0 : undefined}
                    onKeyDown={(e) => {
                      if (e.target === e.currentTarget && e.key === 'Enter') e.currentTarget.click();
                    }}
                    onClick={(e) => {
                      if (!row.original.isPersisted) return;
                      handleClick(e, row.original.id);
                    }}
                    onContextMenu={(e) => handleContextMenu(e, row.original.isPersisted)}
                    onMouseEnter={() => setHoveredCardId(row.original.id)}
                    onMouseLeave={() => setHoveredCardId(null)}
                    className={clsx(canEdit && gs.cursorPointer)}
                  >
                    {row.getVisibleCells().map((cell) => (
                      <Table.Cell key={cell.id} style={{ width: `${cell.column.getSize()}px` }} data-prevent-card-switch-end>
                        {flexRender(cell.column.columnDef.cell, cell.getContext())}
                      </Table.Cell>
                    ))}
                  </Table.Row>
                ))}
              </Table.Body>
            </Table>
          </Table.Wrapper>
          <Table.Pagination
            table={table}
            itemsPerPage={listViewItemsPerPage}
            rowsCount={filteredCards.length}
            fitScreen={listViewFitScreen}
            userPrefsKeys={{
              itemsPerPage: 'listViewItemsPerPage',
              columnVisibility: 'listViewColumnVisibility',
              fitScreen: 'listViewFitScreen',
            }}
            onResetColumnSorting={handleResetColumnSortingClick}
            onResetColumnWidths={handleResetColumnWidthsClick}
            onResetColumnVisibility={handleResetColumnVisibilityClick}
            onUserPrefsUpdate={onUserPrefsUpdate}
          >
            {canEdit && (
              <div className={s.paginationButtonsWrapper}>
                <ListAddPopup onCreate={onListCreate} offset={5} position="top" wrapperClassName={s.popupWrapper}>
                  <Button variant={ButtonVariant.DefaultBorder} title={t('common.addList', { context: 'title' })} className={s.paginationButton}>
                    <Icon type={IconType.PlusMath} size={IconSize.Size13} className={s.paginationButtonIcon} />
                    <span className={s.paginationButtonText}>{t('common.addList', { context: 'title' })}</span>
                  </Button>
                </ListAddPopup>
                <CardAddPopup lists={lists} boardLabels={boardLabels} boardMemberships={boardMemberships} onCreate={onCardCreate} offset={5} position="top" wrapperClassName={s.popupWrapper}>
                  <Button variant={ButtonVariant.DefaultBorder} title={t('common.addCard', { context: 'title' })} className={s.paginationButton}>
                    <Icon type={IconType.PlusMath} size={IconSize.Size13} className={s.paginationButtonIcon} />
                    <span className={s.paginationButtonText}>{t('common.addCard', { context: 'title' })}</span>
                  </Button>
                </CardAddPopup>
              </div>
            )}
          </Table.Pagination>
        </Table.Container>
      </div>
    );
  },
);

ListView.propTypes = {
  isCardModalOpened: PropTypes.bool.isRequired,
  currentCardId: PropTypes.string,
  filteredCards: PropTypes.array.isRequired, // eslint-disable-line react/forbid-prop-types
  isGithubConnected: PropTypes.bool.isRequired,
  githubRepo: PropTypes.string.isRequired,
  lists: PropTypes.array.isRequired, // eslint-disable-line react/forbid-prop-types
  boardLabels: PropTypes.array.isRequired, // eslint-disable-line react/forbid-prop-types
  boardMemberships: PropTypes.array.isRequired, // eslint-disable-line react/forbid-prop-types
  listViewStyle: PropTypes.string.isRequired,
  listViewColumnVisibility: PropTypes.object.isRequired, // eslint-disable-line react/forbid-prop-types
  listViewFitScreen: PropTypes.bool.isRequired,
  listViewItemsPerPage: PropTypes.string.isRequired,
  showFullDueDates: PropTypes.bool.isRequired,
  selfAssignBySpacebar: PropTypes.bool.isRequired,
  rightClickContextMenu: PropTypes.bool.isRequired,
  currentCardIndex: PropTypes.number,
  canEdit: PropTypes.bool.isRequired,
  currentUserId: PropTypes.string.isRequired,
  preferredDetailsFont: PropTypes.string.isRequired,
  pathname: PropTypes.string.isRequired,
  onCardCreate: PropTypes.func.isRequired,
  onListCreate: PropTypes.func.isRequired,
  onUserPrefsUpdate: PropTypes.func.isRequired,
  onNavigatePush: PropTypes.func.isRequired,
  onUserAdd: PropTypes.func.isRequired,
  onUserRemove: PropTypes.func.isRequired,
};

ListView.defaultProps = {
  currentCardId: null,
  currentCardIndex: undefined,
};

export default ListView;
