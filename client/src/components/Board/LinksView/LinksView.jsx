import React, { useEffect, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import PropTypes from 'prop-types';

import { useToggle } from '../../../lib/hooks';
import { getCardById, getLinkedCardIds } from '../../../utils/card-links';
import { Loader, LoaderSize } from '../../Utils';
import BoardsScene from './BoardsScene';
import GroupsScene from './GroupsScene';

import * as s from './LinksView.module.scss';

const LinksView = React.memo(({ projectId, currentBoardId, currentCardId, boards, links, isFetched, isError, onFetch, onCardOpen }) => {
  const [t] = useTranslation();
  const [isGrouped, toggleGrouped] = useToggle();

  useEffect(() => {
    onFetch();
  }, [projectId, onFetch]);

  const cardById = useMemo(() => getCardById(boards), [boards]);
  const linkedCardIds = useMemo(() => getLinkedCardIds(links), [links]);

  if (isError) {
    return (
      <div className={s.wrapper}>
        <div className={s.message}>{t('common.links3dLoadError')}</div>
      </div>
    );
  }

  if (!isFetched) {
    return (
      <div className={s.wrapper}>
        <Loader size={LoaderSize.Massive} />
      </div>
    );
  }

  const Scene = isGrouped ? GroupsScene : BoardsScene;

  return (
    <div className={s.wrapper}>
      <Scene
        currentBoardId={currentBoardId}
        currentCardId={currentCardId}
        boards={boards}
        links={links}
        cardById={cardById}
        linkedCardIds={linkedCardIds}
        onSceneToggle={toggleGrouped}
        onCardOpen={onCardOpen}
      />
    </div>
  );
});

LinksView.propTypes = {
  projectId: PropTypes.string.isRequired,
  currentBoardId: PropTypes.string.isRequired,
  currentCardId: PropTypes.string,
  boards: PropTypes.array.isRequired, // eslint-disable-line react/forbid-prop-types
  links: PropTypes.array.isRequired, // eslint-disable-line react/forbid-prop-types
  isFetched: PropTypes.bool.isRequired,
  isError: PropTypes.bool.isRequired,
  onFetch: PropTypes.func.isRequired,
  onCardOpen: PropTypes.func.isRequired,
};

LinksView.defaultProps = {
  currentCardId: undefined,
};

export default LinksView;
