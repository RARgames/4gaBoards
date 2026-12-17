import React, { useCallback, useLayoutEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import useResizeObserver from '@react-hook/resize-observer';
import PropTypes from 'prop-types';

import useSceneGestures from '../../../lib/hooks/use-scene-gestures';
import { getCamera, PERSPECTIVE } from '../../../utils/links-view-layouts';
import LinkLines from './LinkLines';

import * as s from './Scene.module.scss';

const Scene = React.memo(({ children, title, summary, hint, actions, boards, links, layout, items, positions, activeCardId, onItemMove }) => {
  const [t] = useTranslation();
  const stageRef = useRef(null);
  const worldRef = useRef(null);
  const linkLinesRef = useRef(null);

  const handleChange = useCallback(() => {
    linkLinesRef.current?.redraw();
  }, []);

  const [setCamera, gestureHandlers] = useSceneGestures(stageRef, worldRef, positions, onItemMove, handleChange);

  useLayoutEffect(() => {
    setCamera(getCamera(layout, items, { width: stageRef.current.clientWidth, height: stageRef.current.clientHeight }), true);
  }, [layout, items, setCamera]);

  useResizeObserver(stageRef, handleChange);

  const handleContextMenu = useCallback((e) => {
    e.preventDefault(); // Right mouse button moves the scene
  }, []);

  return (
    <>
      <div className={s.header}>
        <div className={s.title}>{title}</div>
        <div className={s.summary}>{summary}</div>
        <div className={s.boards}>
          {boards.map((board) => (
            <span key={board.id} className={s.board}>
              <span className={s.boardColor} style={{ backgroundColor: board.color }} />
              {board.name}
            </span>
          ))}
        </div>
        {actions}
      </div>
      {/* eslint-disable-next-line react/jsx-props-no-spreading */}
      <div ref={stageRef} className={s.stage} style={{ perspective: PERSPECTIVE }} onContextMenu={handleContextMenu} {...gestureHandlers}>
        <div ref={worldRef} className={s.world}>
          {children}
        </div>
        <LinkLines ref={linkLinesRef} worldRef={worldRef} links={links} activeCardId={activeCardId} />
        {links.length === 0 && <div className={s.message}>{t('common.links3dNoLinks')}</div>}
        <div className={s.hint}>{hint}</div>
      </div>
    </>
  );
});

Scene.propTypes = {
  children: PropTypes.node.isRequired,
  title: PropTypes.string.isRequired,
  summary: PropTypes.string.isRequired,
  hint: PropTypes.string.isRequired,
  actions: PropTypes.node.isRequired,
  boards: PropTypes.array.isRequired, // eslint-disable-line react/forbid-prop-types
  links: PropTypes.array.isRequired, // eslint-disable-line react/forbid-prop-types
  layout: PropTypes.object.isRequired, // eslint-disable-line react/forbid-prop-types
  items: PropTypes.array.isRequired, // eslint-disable-line react/forbid-prop-types
  positions: PropTypes.object.isRequired, // eslint-disable-line react/forbid-prop-types
  activeCardId: PropTypes.string,
  onItemMove: PropTypes.func.isRequired,
};

Scene.defaultProps = {
  activeCardId: undefined,
};

export default Scene;
