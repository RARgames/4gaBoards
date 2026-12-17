import React, { useCallback, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import clsx from 'clsx';
import PropTypes from 'prop-types';

import { useLocalStorage } from '../../../hooks';
import { getCardGroups } from '../../../utils/card-links';
import { getGroupCardPositions, getGroupPositions, getTransform, GROUP_CARD_HEIGHT, GROUP_CARD_WIDTH, GROUP_HEADER_HEIGHT, GROUP_LAYOUTS, GROUP_PADDING } from '../../../utils/links-view-layouts';
import { Button, ButtonVariant } from '../../Utils';
import LinkedCard from './LinkedCard';
import Scene from './Scene';

import * as s from './LinksView.module.scss';

const MAX_LINKED_CARDS = 3;
const COLLAPSED_GROUP_WIDTH = 300;

const GroupsScene = React.memo(({ currentCardId, boards, links, cardById, linkedCardIds, onSceneToggle, onCardOpen }) => {
  const [t] = useTranslation();
  const [setLocalLayout, getLocalLayout] = useLocalStorage('links-view-groups-layout');
  const [setLocalHeadersOnly, getLocalHeadersOnly] = useLocalStorage('links-view-groups-headers-only');
  const [layout, setLayout] = useState(() => GROUP_LAYOUTS.find(({ name }) => name === getLocalLayout()) || GROUP_LAYOUTS[0]);
  const [movedPositions, setMovedPositions] = useState({});
  const [activeCardId, setActiveCardId] = useState();
  const [headersOnly, setHeadersOnly] = useState(() => !!getLocalHeadersOnly());
  const [hideCollapsed, setHideCollapsed] = useState(false);
  const [expandedIds, setExpandedIds] = useState([]);

  const groups = useMemo(() => getCardGroups(cardById, linkedCardIds), [cardById, linkedCardIds]);

  const visibleGroups = useMemo(
    () =>
      groups
        .map((group) => {
          const isExpanded = !headersOnly || expandedIds.includes(group.id);
          const { positions: cardPositions, width, height } = getGroupCardPositions(group.cards.length);

          return {
            ...group,
            isExpanded,
            cardPositions,
            boards: boards.filter(({ id }) => group.cards.some(({ boardId }) => boardId === id)),
            width: isExpanded ? width + 2 * GROUP_PADDING : COLLAPSED_GROUP_WIDTH,
            height: isExpanded ? GROUP_HEADER_HEIGHT + height + GROUP_PADDING : GROUP_HEADER_HEIGHT,
          };
        })
        .filter(({ isExpanded }) => isExpanded || !hideCollapsed),
    [boards, groups, headersOnly, hideCollapsed, expandedIds],
  );

  const visibleLinks = useMemo(() => {
    const visibleIds = new Set(visibleGroups.filter(({ isExpanded }) => isExpanded).flatMap((group) => group.cards.map(({ id }) => id)));
    return links.filter(({ cardIds }) => visibleIds.has(cardIds[0])).map((link) => ({ ...link, colors: link.cardIds.map((id) => cardById[id].color) }));
  }, [links, cardById, visibleGroups]);

  const layoutPositions = useMemo(() => getGroupPositions(layout, visibleGroups), [layout, visibleGroups]);
  const positions = useMemo(() => ({ ...layoutPositions, ...movedPositions }), [layoutPositions, movedPositions]);
  const items = useMemo(() => visibleGroups.map(({ id, width, height }) => ({ position: layoutPositions[id], width, height })), [visibleGroups, layoutPositions]);

  const handleNextLayoutClick = useCallback(() => {
    const nextLayout = GROUP_LAYOUTS[(GROUP_LAYOUTS.indexOf(layout) + 1) % GROUP_LAYOUTS.length];
    setLayout(nextLayout);
    setMovedPositions({});
    setLocalLayout(nextLayout.name);
  }, [layout, setLocalLayout]);

  const handleHeadersOnlyClick = useCallback(() => {
    setHeadersOnly(!headersOnly);
    setLocalHeadersOnly(!headersOnly);
    setHideCollapsed(false);
    setExpandedIds([]);
    setMovedPositions({});
  }, [headersOnly, setLocalHeadersOnly]);

  const handleHideCollapsedClick = useCallback(() => {
    setHideCollapsed(!hideCollapsed);
    setMovedPositions({});
  }, [hideCollapsed]);

  const handleGroupToggle = useCallback((id) => {
    setExpandedIds((prevIds) => (prevIds.includes(id) ? prevIds.filter((prevId) => prevId !== id) : [...prevIds, id]));
  }, []);

  const handleGroupMove = useCallback((id, position) => {
    setMovedPositions((prevPositions) => ({ ...prevPositions, [id]: position }));
  }, []);

  const actions = (
    <>
      <Button
        variant={ButtonVariant.Default}
        title={t('common.links3dHeadersOnlyTitle')}
        className={clsx(s.action, headersOnly && s.actionActive)}
        content={t('common.links3dHeadersOnly')}
        onClick={handleHeadersOnlyClick}
      />
      {headersOnly && (
        <Button
          variant={ButtonVariant.Default}
          className={clsx(s.action, hideCollapsed && s.actionActive)}
          content={t('common.links3dHideCollapsed')}
          disabled={expandedIds.length === 0 && !hideCollapsed}
          onClick={handleHideCollapsedClick}
        />
      )}
      <Button
        variant={ButtonVariant.Default}
        title={t('common.links3dLayoutTitle')}
        className={s.action}
        content={t('common.links3dLayout', { name: t('common.links3dLayout', { context: layout.name }) })}
        onClick={handleNextLayoutClick}
      />
      <Button variant={ButtonVariant.Default} className={s.action} content={t('common.links3dBackToBoards')} onClick={onSceneToggle} />
    </>
  );

  return (
    <Scene
      title={t('common.links3dGroups')}
      summary={t('common.links3dGroupsSummary', { groups: groups.length, cards: Object.keys(linkedCardIds).length, links: links.length })}
      hint={t('common.links3dGroupsHint')}
      actions={actions}
      boards={boards}
      links={visibleLinks}
      layout={layout}
      items={items}
      positions={positions}
      activeCardId={activeCardId}
      onItemMove={handleGroupMove}
    >
      {visibleGroups.map((group) => (
        <div key={group.id} className={s.group} style={{ width: group.width, height: group.height, marginLeft: -group.width / 2, transform: getTransform(positions[group.id]) }} data-scene-item={group.id}>
          <Button title={group.name} className={s.groupHeader} style={{ height: GROUP_HEADER_HEIGHT }} data-scene-handle onClick={headersOnly ? () => handleGroupToggle(group.id) : undefined}>
            <span className={s.groupName}>{group.name}</span>
            <span className={s.groupCardCount}>{t('common.links3dCardsCount', { count: group.cards.length })}</span>
            {group.boards.map((board) => (
              <span key={board.id} title={board.name} className={s.color} style={{ backgroundColor: board.color }} />
            ))}
          </Button>
          {group.isExpanded &&
            group.cards.map((card, index) => (
              <LinkedCard
                key={card.id}
                id={card.id}
                boardId={card.boardId}
                name={card.name}
                color={card.color}
                style={{
                  position: 'absolute',
                  left: GROUP_PADDING + group.cardPositions[index].x,
                  top: GROUP_HEADER_HEIGHT + group.cardPositions[index].y,
                  width: GROUP_CARD_WIDTH,
                  height: GROUP_CARD_HEIGHT,
                }}
                isActive={card.id === currentCardId || card.id === activeCardId || !!linkedCardIds[activeCardId]?.includes(card.id)}
                onOpen={onCardOpen}
                onActiveChange={setActiveCardId}
              >
                <span className={s.boardName}>{`${card.boardName} · ${card.listName}`}</span>
                <span className={s.cardName}>{card.name}</span>
                <span className={s.linkedCards}>
                  {card.linkedCards.slice(0, MAX_LINKED_CARDS).map((linkedCard) => (
                    <span key={linkedCard.id} className={s.linkedCard}>
                      <span className={s.color} style={{ backgroundColor: linkedCard.color }} />
                      <span className={s.linkedCardName}>{linkedCard.name}</span>
                    </span>
                  ))}
                </span>
                {card.linkedCards.length > MAX_LINKED_CARDS && <span className={s.boardName}>{t('common.links3dMore', { count: card.linkedCards.length - MAX_LINKED_CARDS })}</span>}
              </LinkedCard>
            ))}
        </div>
      ))}
    </Scene>
  );
});

GroupsScene.propTypes = {
  currentCardId: PropTypes.string,
  boards: PropTypes.array.isRequired, // eslint-disable-line react/forbid-prop-types
  links: PropTypes.array.isRequired, // eslint-disable-line react/forbid-prop-types
  cardById: PropTypes.object.isRequired, // eslint-disable-line react/forbid-prop-types
  linkedCardIds: PropTypes.object.isRequired, // eslint-disable-line react/forbid-prop-types
  onSceneToggle: PropTypes.func.isRequired,
  onCardOpen: PropTypes.func.isRequired,
};

GroupsScene.defaultProps = {
  currentCardId: undefined,
};

export default GroupsScene;
