import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import PropTypes from 'prop-types';

import { Loader, LoaderSize, Message, MessageVariant } from '../Utils';
import { mountBoards, mountGroups, tintOf } from './scene';

import * as s from './CardLinks3D.module.scss';

const Modes = {
  BOARDS: 'boards',
  GROUPS: 'groups',
};

const byPosition = (a, b) => a.position - b.position;

const CardLinks3D = React.memo(({ projectId, boardId, cardId, isFetching, hasError, cardLinks, boards, lists, cards, onFetch, onCardOpen }) => {
  const [t] = useTranslation();
  const [mode, setMode] = useState(Modes.BOARDS);
  const [isRequested, setIsRequested] = useState(false);
  const containerRef = useRef(null);
  const latest = useRef(null);

  // The scene reads these only when needed, so changing them does not rebuild it
  latest.current = { boardId, cardId, onCardOpen };

  useEffect(() => {
    onFetch();
    setIsRequested(true);
  }, [projectId, onFetch]);

  const data = useMemo(() => {
    const cardsByListId = new Map();
    [...cards].sort(byPosition).forEach((card) => {
      if (!cardsByListId.has(card.listId)) cardsByListId.set(card.listId, []);
      cardsByListId.get(card.listId).push({ id: card.id, name: card.name });
    });

    const listsByBoardId = new Map();
    [...lists].sort(byPosition).forEach((list) => {
      if (!listsByBoardId.has(list.boardId)) listsByBoardId.set(list.boardId, []);
      listsByBoardId.get(list.boardId).push({ id: list.id, name: list.name, cards: cardsByListId.get(list.id) || [] });
    });

    // Two cards may reference each other: draw a single line for the pair
    const pairs = new Map();
    cardLinks.forEach(({ cardId: from, linkedCardId: to }) => {
      const pair = from < to ? [from, to] : [to, from];
      pairs.set(pair.join(':'), pair);
    });

    return {
      boards: [...boards].sort(byPosition).map((board, index) => ({ id: board.id, name: board.name, tint: tintOf(index), lists: listsByBoardId.get(board.id) || [] })),
      links: [...pairs.values()],
    };
  }, [boards, lists, cards, cardLinks]);

  const isReady = isRequested && !isFetching && !hasError;

  useEffect(() => {
    if (!isReady) {
      return undefined;
    }

    const mount = mode === Modes.GROUPS ? mountGroups : mountBoards;
    const scene = mount(
      containerRef.current,
      data,
      {
        homeBoardId: latest.current.boardId,
        focusCardId: latest.current.cardId,
        onCardOpen: (id) => latest.current.onCardOpen(id, cards.find((card) => card.id === id).boardId),
        onModeChange: () => setMode((current) => (current === Modes.BOARDS ? Modes.GROUPS : Modes.BOARDS)),
      },
      s,
      t,
    );

    return scene.destroy;
  }, [isReady, data, cards, mode, t]);

  return (
    <div ref={containerRef} className={s.wrapper}>
      {hasError && <Message variant={MessageVariant.Error} content={t('common.links3dLoadError')} />}
      {!isReady && !hasError && <Loader size={LoaderSize.Massive} />}
    </div>
  );
});

CardLinks3D.propTypes = {
  projectId: PropTypes.string,
  boardId: PropTypes.string,
  cardId: PropTypes.string,
  isFetching: PropTypes.bool.isRequired,
  hasError: PropTypes.bool.isRequired,
  cardLinks: PropTypes.array.isRequired, // eslint-disable-line react/forbid-prop-types
  boards: PropTypes.array.isRequired, // eslint-disable-line react/forbid-prop-types
  lists: PropTypes.array.isRequired, // eslint-disable-line react/forbid-prop-types
  cards: PropTypes.array.isRequired, // eslint-disable-line react/forbid-prop-types
  onFetch: PropTypes.func.isRequired,
  onCardOpen: PropTypes.func.isRequired,
};

CardLinks3D.defaultProps = {
  projectId: undefined,
  boardId: undefined,
  cardId: undefined,
};

export default CardLinks3D;
