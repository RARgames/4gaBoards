export const PERSPECTIVE = 1400;

// Sizes are fixed, so layouts can be calculated without measuring the DOM
export const LIST_WIDTH = 270;
export const LIST_HEADER_HEIGHT = 58;
export const LIST_CARD_HEIGHT = 66;
export const LIST_CARD_GAP = 8;
export const GROUP_CARD_WIDTH = 230;
export const GROUP_CARD_HEIGHT = 136;
export const GROUP_HEADER_HEIGHT = 42;
export const GROUP_PADDING = 12;

const LIST_GAP = 36;
const BOARD_GAP = 260;
const TIER_GAP = 150;
const LABEL_HEIGHT = 80;
const FIT_RATIO = 0.85;
const MIN_SCALE = 0.15;

const toRadians = (degrees) => (degrees * Math.PI) / 180;

export const getTransform = ({ x, y, z, rotateY = 0 }) => `translate3d(${x}px, ${y}px, ${z}px) rotateY(${rotateY}deg)`;

export const getListHeight = (cardCount) => LIST_HEADER_HEIGHT + LIST_CARD_GAP + Math.max(1, cardCount) * (LIST_CARD_HEIGHT + LIST_CARD_GAP);

/* Boards: position of a list by the index of its board and its own index. Position is the middle of the top edge */

export const BOARD_LAYOUTS = [
  {
    name: 'tiers',
    camera: { rotateX: 8, rotateY: -6 },
    getPosition: ({ boardIndex, listIndex, listCount, boardTops }) => ({
      x: (listIndex - (listCount - 1) / 2) * (LIST_WIDTH + LIST_GAP),
      y: boardTops[boardIndex],
      z: -boardIndex * 160,
    }),
  },
  {
    name: 'arc',
    camera: { rotateX: 6, rotateY: 0, x: 0, y: 80, z: 350 },
    getPosition: ({ boardIndex, listIndex, boardCount, listCount }) => {
      const radius = 1700;
      const index = boardIndex * (listCount + 0.8) + listIndex;
      const lastIndex = Math.max(1, boardCount * (listCount + 0.8) - 1.8);
      const angle = (index / lastIndex - 0.5) * 2 * Math.min(80, 9 * boardCount * listCount);

      return { x: radius * Math.sin(toRadians(angle)), y: -260, z: 700 - radius * Math.cos(toRadians(angle)), rotateY: -angle };
    },
  },
  {
    name: 'corridor',
    camera: { rotateX: 4, rotateY: 0, x: 0, y: 60, z: 500 },
    getPosition: ({ boardIndex, listIndex, listCount }) => {
      const side = boardIndex % 2 ? 1 : -1;
      const row = Math.floor(boardIndex / 2);

      return { x: side * 620, y: -260, z: 200 - (listIndex + row * (listCount + 0.6)) * (LIST_WIDTH + 30), rotateY: -side * 62 };
    },
  },
  {
    name: 'stairs',
    camera: { rotateX: 18, rotateY: -24 },
    getPosition: ({ boardIndex, listIndex, boardCount, listCount }) => {
      const index = boardIndex * listCount + listIndex;
      const count = boardCount * listCount;

      return { x: (index - (count - 1) / 2) * LIST_WIDTH * 0.82, y: boardIndex * 60 - index * 46, z: count * 60 - index * 150, rotateY: -18 };
    },
  },
  {
    name: 'row',
    camera: { rotateX: 14, rotateY: -10 },
    getPosition: ({ boardIndex, listIndex, boardCount, listCount }) => {
      const boardOffset = boardIndex - (boardCount - 1) / 2;
      const boardWidth = listCount * (LIST_WIDTH + LIST_GAP) - LIST_GAP;

      return {
        x: boardOffset * (boardWidth + BOARD_GAP) + (listIndex - (listCount - 1) / 2) * (LIST_WIDTH + LIST_GAP),
        y: 0,
        z: -Math.abs(boardOffset) * 420,
      };
    },
  },
];

export const getListPositions = (layout, boards) => {
  const listCount = Math.max(...boards.map((board) => board.lists.length));
  const boardTops = [];

  boards.reduce((top, board, index) => {
    boardTops[index] = top;
    return top + Math.max(...board.lists.map((list) => getListHeight(list.cards.length))) + TIER_GAP;
  }, 0);

  return Object.fromEntries(
    boards.flatMap((board, boardIndex) => board.lists.map((list, listIndex) => [list.id, layout.getPosition({ boardIndex, listIndex, boardCount: boards.length, listCount, boardTops })])),
  );
};

// Label hangs in the middle above the lists of its board
export const getLabelPosition = (positions) => {
  const getAverage = (key) => positions.reduce((sum, position) => sum + (position[key] || 0), 0) / positions.length;

  return { x: getAverage('x'), y: Math.min(...positions.map(({ y }) => y)) - LABEL_HEIGHT, z: getAverage('z'), rotateY: getAverage('rotateY') };
};

/* Groups: position of a group by its index. Position is the middle of the top edge */

export const GROUP_LAYOUTS = [
  {
    name: 'spiral',
    camera: { rotateX: 16, rotateY: -8 },
    getPosition: ({ index, groups }) => {
      const radius = 560 * Math.sqrt(index);
      const angle = index * 2.39996; // Golden angle

      return { x: radius * Math.cos(angle), y: radius * Math.sin(angle) * 0.55 - groups[index].height / 2, z: -index * 90 };
    },
  },
  {
    name: 'grid',
    camera: { rotateX: 10, rotateY: 0 },
    getPosition: ({ index, groups }) => {
      const columnCount = Math.ceil(Math.sqrt(groups.length));
      const width = Math.max(...groups.map((group) => group.width)) + 60;
      const rows = Array.from({ length: Math.floor(index / columnCount) }, (_, row) => groups.slice(row * columnCount, (row + 1) * columnCount));

      return {
        x: ((index % columnCount) - (columnCount - 1) / 2) * width,
        y: rows.reduce((sum, row) => sum + Math.max(...row.map((group) => group.height)) + 80, 0),
        z: 0,
      };
    },
  },
  {
    name: 'sphere',
    camera: { rotateX: 6, rotateY: 0, x: 0, y: 0, z: 900 },
    getPosition: ({ index, groups }) => {
      const radius = 1300 + groups.length * 40;
      const ratio = groups.length > 1 ? index / (groups.length - 1) : 0.5;
      const phi = Math.acos(0.7 - 1.4 * ratio);
      const theta = Math.PI * (1 + Math.sqrt(5)) * index;

      return { x: radius * Math.sin(phi) * Math.sin(theta), y: radius * Math.cos(phi) * 0.7 - groups[index].height / 2, z: 300 - radius * Math.sin(phi) * Math.cos(theta) };
    },
  },
];

export const getGroupPositions = (layout, groups) => Object.fromEntries(groups.map((group, index) => [group.id, layout.getPosition({ index, groups })]));

// The first card is in the middle, the others are in rings around it
export const getGroupCardPositions = (cardCount) => {
  const points = [{ x: 0, y: 0 }];

  for (let ring = 1; points.length < cardCount; ring += 1) {
    const radiusX = ring * (GROUP_CARD_WIDTH + 40);
    const radiusY = ring * (GROUP_CARD_HEIGHT + 30);
    const ringCount = Math.min(ring * 6, cardCount - points.length);

    for (let i = 0; i < ringCount; i += 1) {
      const angle = (i * 2 * Math.PI) / ringCount;
      points.push({ x: radiusX * Math.cos(angle), y: radiusY * Math.sin(angle) });
    }
  }

  const left = Math.min(...points.map(({ x }) => x));
  const top = Math.min(...points.map(({ y }) => y));
  const positions = points.map(({ x, y }) => ({ x: x - left, y: y - top }));

  return {
    positions,
    width: Math.max(...positions.map(({ x }) => x)) + GROUP_CARD_WIDTH,
    height: Math.max(...positions.map(({ y }) => y)) + GROUP_CARD_HEIGHT,
  };
};

/* Camera */

// Moves the camera far enough to see all the items, unless the layout has its own camera position
export const getCamera = ({ camera }, items, viewport) => {
  if (camera.z !== undefined || items.length === 0) {
    return { x: 0, y: 0, z: 0, ...camera };
  }

  const left = Math.min(...items.map(({ position, width }) => position.x - width / 2));
  const right = Math.max(...items.map(({ position, width }) => position.x + width / 2));
  const top = Math.min(...items.map(({ position }) => position.y)) - LABEL_HEIGHT;
  const bottom = Math.max(...items.map(({ position, height }) => position.y + height));
  const middleZ = items.reduce((sum, { position }) => sum + position.z, 0) / items.length;
  const scale = Math.max(MIN_SCALE, Math.min(1, (viewport.width / (right - left)) * FIT_RATIO, (viewport.height / (bottom - top)) * FIT_RATIO));

  return { ...camera, x: -(left + right) / 2, y: -(top + bottom) / 2, z: PERSPECTIVE - PERSPECTIVE / scale - middleZ };
};
