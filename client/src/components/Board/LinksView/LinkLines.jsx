import React, { useEffect, useId, useImperativeHandle, useRef } from 'react';
import clsx from 'clsx';
import PropTypes from 'prop-types';

import * as s from './LinkLines.module.scss';

const ANIMATION_DURATION = 1000; // Cards are moving for some time after the change, see transitions in SCSS

// Control points of Bezier curves: [distance along the line, offset from the line]
const CURVES = [
  [[0.25, 1.2], [0.75, 1.2], [1, 0]], // prettier-ignore
  [[0.3, 1.3], [0.7, -1.3], [1, 0]], // prettier-ignore
  [[-0.18, 1.5], [1.18, 1.5], [1, 0]], // prettier-ignore
  [[0.12, -0.9], [0.38, -0.9], [0.5, 0.25], [0.62, 1.1], [0.88, 1.1], [1, 0]], // prettier-ignore
];

const getCenter = (element, svgRect) => {
  const rect = element.getBoundingClientRect();
  return { x: rect.left + rect.width / 2 - svgRect.left, y: rect.top + rect.height / 2 - svgRect.top };
};

// Curve depends on the link id, so lines between neighbouring cards are easy to tell apart
const getPath = (id, start, end) => {
  const hash = [...id].reduce((result, char) => (result * 31 + char.charCodeAt(0)) % 9973, 0);
  const deltaX = end.x - start.x;
  const deltaY = end.y - start.y;
  const distance = Math.hypot(deltaX, deltaY) || 1;
  const offset = (Math.min(320, distance * (0.16 + (hash % 7) * 0.05)) / distance) * (hash % 8 < 4 ? 1 : -1);
  const points = CURVES[hash % CURVES.length].map(([along, across]) => {
    const x = start.x + deltaX * along - deltaY * offset * across;
    const y = start.y + deltaY * along + deltaX * offset * across;
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });

  return `M${start.x.toFixed(1)},${start.y.toFixed(1)} C${points.join(' ')}`;
};

const setAttributes = (element, attributes) => {
  Object.entries(attributes).forEach(([name, value]) => element.setAttribute(name, value));
};

const LinkLines = React.memo(
  React.forwardRef(({ worldRef, links, activeCardId }, ref) => {
    const id = useId();
    const svgRef = useRef(null);
    const redrawUntilRef = useRef(0);

    useImperativeHandle(
      ref,
      () => ({
        redraw: () => {
          redrawUntilRef.current = Date.now() + ANIMATION_DURATION;
        },
      }),
      [],
    );

    useEffect(() => {
      const svg = svgRef.current;
      const cardElements = Object.fromEntries([...worldRef.current.querySelectorAll('[data-linked-card]')].map((element) => [element.dataset.linkedCard, element]));
      let frameId;

      redrawUntilRef.current = Date.now() + ANIMATION_DURATION;

      const draw = () => {
        frameId = requestAnimationFrame(draw);

        if (Date.now() > redrawUntilRef.current) {
          return;
        }

        const svgRect = svg.getBoundingClientRect();
        links.forEach((link, index) => {
          const [gradient, path, startDot, endDot] = svg.children[index].children;
          const [start, end] = link.cardIds.map((cardId) => getCenter(cardElements[cardId], svgRect));

          setAttributes(gradient, { x1: start.x, y1: start.y, x2: end.x, y2: end.y });
          setAttributes(path, { d: getPath(link.id, start, end) });
          setAttributes(startDot, { cx: start.x, cy: start.y });
          setAttributes(endDot, { cx: end.x, cy: end.y });
        });
      };

      draw();
      return () => cancelAnimationFrame(frameId);
    }, [worldRef, links]);

    return (
      <svg ref={svgRef} className={s.lines} aria-hidden="true">
        {links.map((link, index) => (
          <g key={link.id} className={clsx(s.line, link.cardIds.includes(activeCardId) && s.lineActive)}>
            <linearGradient id={`${id}${index}`} gradientUnits="userSpaceOnUse">
              <stop offset="0" stopColor={link.colors[0]} />
              <stop offset="1" stopColor={link.colors[1]} />
            </linearGradient>
            <path stroke={`url(#${id}${index})`} />
            <circle r="3" fill={link.colors[0]} />
            <circle r="3" fill={link.colors[1]} />
          </g>
        ))}
      </svg>
    );
  }),
);

LinkLines.propTypes = {
  worldRef: PropTypes.object.isRequired, // eslint-disable-line react/forbid-prop-types
  links: PropTypes.array.isRequired, // eslint-disable-line react/forbid-prop-types
  activeCardId: PropTypes.string,
};

LinkLines.defaultProps = {
  activeCardId: undefined,
};

export default LinkLines;
