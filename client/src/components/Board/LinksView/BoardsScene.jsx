import React, { useCallback, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import PropTypes from 'prop-types';

import { useLocalStorage } from '../../../hooks';
import { useDidUpdate, useToggle } from '../../../lib/hooks';
import { getMostLinkedBoardId } from '../../../utils/card-links';
import { BOARD_LAYOUTS, getLabelPosition, getListHeight, getListPositions, getTransform, LIST_CARD_HEIGHT, LIST_WIDTH } from '../../../utils/links-view-layouts';
import LinksFilterPopup from '../../LinksFilterPopup';
import { Button, ButtonVariant } from '../../Utils';
import LinkedCard from './LinkedCard';
import Scene from './Scene';

import * as s from './LinksView.module.scss';

const toggleItem = (items, item) => (items.includes(item) ? items.filter((prevItem) => prevItem !== item) : [...items, item]);

const BoardsScene = React.memo(({ currentBoardId, currentCardId, boards, links, cardById, linkedCardIds, onSceneToggle, onCardOpen }) => {
  const [t] = useTranslation();
  const [setLocalLayout, getLocalLayout] = useLocalStorage('links-view-boards-layout');
  const [layout, setLayout] = useState(() => BOARD_LAYOUTS.find(({ name }) => name === getLocalLayout()) || BOARD_LAYOUTS[0]);
  const [movedPositions, setMovedPositions] = useState({});
  const [activeCardId, setActiveCardId] = useState();
  const [hiddenListNames, setHiddenListNames] = useState([]);
  const [hideUnlinked, toggleHideUnlinked] = useToggle(links.length > 0);
  const [hiddenBoardIds, setHiddenBoardIds] = useState(() => {
    const mostLinkedBoardId = getMostLinkedBoardId(currentBoardId, cardById, links);
    return boards.map(({ id }) => id).filter((id) => id !== currentBoardId && id !== mostLinkedBoardId);
  });

  useDidUpdate(() => {
    setHiddenBoardIds((prevIds) => prevIds.filter((id) => id !== currentBoardId));
  }, [currentBoardId]);

  const listNames = useMemo(() => [...new Set(boards.flatMap((board) => board.lists.map(({ name }) => name)))], [boards]);

  const { visibleBoards, visibleLinks, visibleLinkedIds } = useMemo(() => {
    const filteredBoards = boards
      .filter(({ id }) => !hiddenBoardIds.includes(id))
      .map((board) => ({ ...board, lists: board.lists.filter(({ name }) => !hiddenListNames.includes(name)) }))
      .filter((board) => board.lists.length > 0);

    const visibleIds = new Set(filteredBoards.flatMap((board) => board.lists.flatMap((list) => list.cards.map(({ id }) => id))));
    const filteredLinks = links.filter(({ cardIds }) => cardIds.every((id) => visibleIds.has(id))).map((link) => ({ ...link, colors: link.cardIds.map((id) => cardById[id].color) }));
    const linkedIds = new Set(filteredLinks.flatMap(({ cardIds }) => cardIds));

    return {
      visibleLinks: filteredLinks,
      visibleLinkedIds: linkedIds,
      visibleBoards: filteredBoards.map((board) => ({
        ...board,
        lists: board.lists.map((list) => ({ ...list, cardCount: list.cards.length, cards: hideUnlinked ? list.cards.filter(({ id }) => linkedIds.has(id)) : list.cards })),
      })),
    };
  }, [boards, links, cardById, hiddenBoardIds, hiddenListNames, hideUnlinked]);

  const layoutPositions = useMemo(() => getListPositions(layout, visibleBoards), [layout, visibleBoards]);
  const positions = useMemo(() => ({ ...layoutPositions, ...movedPositions }), [layoutPositions, movedPositions]);

  const items = useMemo(
    () => visibleBoards.flatMap((board) => board.lists.map((list) => ({ position: layoutPositions[list.id], width: LIST_WIDTH, height: getListHeight(list.cards.length) }))),
    [visibleBoards, layoutPositions],
  );

  const changeLayout = useCallback(
    (nextLayout) => {
      setLayout({ ...nextLayout }); // New object resets the camera even if the layout is the same
      setMovedPositions({});
      setLocalLayout(nextLayout.name);
    },
    [setLocalLayout],
  );

  const handleNextLayoutClick = useCallback(() => {
    const index = BOARD_LAYOUTS.findIndex(({ name }) => name === layout.name);
    changeLayout(BOARD_LAYOUTS[(index + 1) % BOARD_LAYOUTS.length]);
  }, [layout, changeLayout]);

  const handleResetLayoutClick = useCallback(() => {
    changeLayout(BOARD_LAYOUTS[0]);
  }, [changeLayout]);

  const handleListMove = useCallback((id, position) => {
    setMovedPositions((prevPositions) => ({ ...prevPositions, [id]: position }));
  }, []);

  const handleBoardToggle = useCallback((id) => {
    setHiddenBoardIds((prevIds) => toggleItem(prevIds, id));
    setMovedPositions({});
  }, []);

  const handleListNameToggle = useCallback((name) => {
    setHiddenListNames((prevNames) => toggleItem(prevNames, name));
    setMovedPositions({});
  }, []);

  const handleFilterClear = useCallback(() => {
    setHiddenBoardIds([]);
    setHiddenListNames([]);
    setMovedPositions({});

    if (hideUnlinked) {
      toggleHideUnlinked();
    }
  }, [hideUnlinked, toggleHideUnlinked]);

  const hiddenCount = hiddenBoardIds.length + hiddenListNames.length + (hideUnlinked ? 1 : 0);

  const actions = (
    <>
      <Button variant={ButtonVariant.Default} title={t('common.links3dGroupsTitle')} className={s.action} content={t('common.links3dGroups')} onClick={onSceneToggle} />
      <LinksFilterPopup
        boards={boards}
        listNames={listNames}
        hiddenBoardIds={hiddenBoardIds}
        hiddenListNames={hiddenListNames}
        hideUnlinked={hideUnlinked}
        onBoardToggle={handleBoardToggle}
        onListNameToggle={handleListNameToggle}
        onHideUnlinkedToggle={toggleHideUnlinked}
        onClear={handleFilterClear}
      >
        <Button variant={ButtonVariant.Default} className={s.action} content={hiddenCount > 0 ? t('common.links3dFilterHidden', { count: hiddenCount }) : t('common.links3dFilter')} />
      </LinksFilterPopup>
      <Button
        variant={ButtonVariant.Default}
        title={t('common.links3dLayoutTitle')}
        className={s.action}
        content={t('common.links3dLayout', { name: t('common.links3dLayout', { context: layout.name }) })}
        onClick={handleNextLayoutClick}
      />
      <Button variant={ButtonVariant.Default} className={s.action} content={t('common.links3dResetLayout')} onClick={handleResetLayoutClick} />
    </>
  );

  return (
    <Scene
      title={t('common.links3dTitle')}
      summary={t('common.links3dSummary', { boards: boards.length, links: links.length })}
      hint={t('common.links3dHint')}
      actions={actions}
      boards={boards}
      links={visibleLinks}
      layout={layout}
      items={items}
      positions={positions}
      activeCardId={activeCardId}
      onItemMove={handleListMove}
    >
      {visibleBoards.map((board) => (
        <React.Fragment key={board.id}>
          <div className={s.boardLabel} style={{ color: board.color, transform: `${getTransform(getLabelPosition(board.lists.map(({ id }) => positions[id])))} translateX(-50%)` }}>
            {board.name}
          </div>
          {board.lists.map((list) => (
            <div key={list.id} className={s.list} style={{ width: LIST_WIDTH, marginLeft: -LIST_WIDTH / 2, borderTopColor: board.color, transform: getTransform(positions[list.id]) }} data-scene-item={list.id}>
              <div className={s.listHeader} data-scene-handle>
                <div className={s.boardName}>{board.name}</div>
                <div className={s.listName} title={list.name}>
                  {list.name} <span className={s.listCardCount}>{list.cardCount}</span>
                </div>
              </div>
              {list.cards.map((card) => (
                <LinkedCard
                  key={card.id}
                  id={card.id}
                  boardId={board.id}
                  name={card.name}
                  color={board.color}
                  style={{ height: LIST_CARD_HEIGHT }}
                  isActive={card.id === currentCardId || card.id === activeCardId || !!linkedCardIds[activeCardId]?.includes(card.id)}
                  isUnlinked={!visibleLinkedIds.has(card.id)}
                  onOpen={onCardOpen}
                  onActiveChange={setActiveCardId}
                >
                  {linkedCardIds[card.id] && (
                    <span className={s.cardLinks}>
                      <span className={s.cardLinkCount}>{t('common.links3dLinksCount', { count: linkedCardIds[card.id].length })}</span>
                      {linkedCardIds[card.id].some((id) => cardById[id].boardId !== board.id) && t('common.links3dOnOtherBoard')}
                    </span>
                  )}
                  <span className={s.cardName}>{card.name}</span>
                </LinkedCard>
              ))}
              {list.cards.length === 0 && (
                <div className={s.listEmpty} style={{ height: LIST_CARD_HEIGHT }}>
                  {t('common.empty')}
                </div>
              )}
            </div>
          ))}
        </React.Fragment>
      ))}
    </Scene>
  );
});

BoardsScene.propTypes = {
  currentBoardId: PropTypes.string.isRequired,
  currentCardId: PropTypes.string,
  boards: PropTypes.array.isRequired, // eslint-disable-line react/forbid-prop-types
  links: PropTypes.array.isRequired, // eslint-disable-line react/forbid-prop-types
  cardById: PropTypes.object.isRequired, // eslint-disable-line react/forbid-prop-types
  linkedCardIds: PropTypes.object.isRequired, // eslint-disable-line react/forbid-prop-types
  onSceneToggle: PropTypes.func.isRequired,
  onCardOpen: PropTypes.func.isRequired,
};

BoardsScene.defaultProps = {
  currentCardId: undefined,
};

export default BoardsScene;
