/*
 * 3D card links scene.
 *
 * Renders the boards of a project side by side in one CSS 3D space (perspective + preserve-3d, no WebGL)
 * and draws animated lines between cards that reference each other. Lines live in an SVG overlay and are
 * recomputed from the screen positions of the cards on every animation frame while something moves.
 *
 * Two modes:
 *   - mountBoards: lists of every board as columns; lists can be dragged in space, several layouts.
 *   - mountGroups: connected groups of linked cards (across boards) as separate areas, laid out in rings.
 *
 * The scene is framework agnostic: it receives already prepared data, CSS module class names and a translate function,
 * and returns { destroy }.
 */

const PERSPECTIVE = 1400;
const COLUMN_WIDTH = 270;
const COLUMN_GAP = 36;
const BOARD_GAP = 260;
const GROUP_CARD_WIDTH = 230;
const RELATED_SHOWN = 3;
const LAYOUT_STORAGE_KEY = '4gaBoards-links3d-layout';
const GROUPS_LAYOUT_STORAGE_KEY = '4gaBoards-links3d-groups-layout';
const GROUPS_HEADERS_STORAGE_KEY = '4gaBoards-links3d-groups-headers';
const SVG_NS = 'http://www.w3.org/2000/svg';
const TINTS = ['#4c56cf', '#ff5722', '#2e9e4f', '#8e24aa', '#00838f', '#d81b60', '#e08a00', '#6d4c41', '#1565c0', '#558b2f', '#5e35b1', '#00695c', '#ef6c00', '#c62828'];

let gradientSequence = 0;

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const f1 = (value) => value.toFixed(1);

const hashOf = (string) => {
  let hash = 2166136261;
  for (let i = 0; i < string.length; i += 1) {
    hash = Math.imul(hash ^ string.charCodeAt(i), 16777619) >>> 0; // eslint-disable-line no-bitwise
  }
  return hash;
};

export const tintOf = (boardIndex) => TINTS[boardIndex % TINTS.length];

const loadStorage = (key, fallback) => {
  try {
    const value = JSON.parse(localStorage.getItem(key));
    return value ?? fallback;
  } catch {
    return fallback;
  }
};

const saveStorage = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {} // eslint-disable-line no-empty
};

const el = (tag, className, text) => {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
};

const button = (className, text, title) => {
  const element = el('button', className, text);
  element.type = 'button';
  if (title) element.title = title;
  return element;
};

/*
 * Different curve per link (chosen by hash of the pair): arc, S-wave, loop beyond the ends, double wave.
 */
const trajectory = (ax, ay, bx, by, hash) => {
  /* eslint-disable no-bitwise */
  const dx = bx - ax;
  const dy = by - ay;
  const distance = Math.hypot(dx, dy) || 1;
  const nx = -dy / distance;
  const ny = dx / distance;
  const sign = (hash >> 4) & 1 ? 1 : -1;
  const amplitude = Math.min(320, distance * (0.16 + ((hash >> 6) % 8) * 0.045)) * sign;
  /* eslint-enable no-bitwise */
  const point = (t, k) => [ax + dx * t + nx * amplitude * k, ay + dy * t + ny * amplitude * k];
  const curve = (p1, p2, end) => `C${f1(p1[0])},${f1(p1[1])} ${f1(p2[0])},${f1(p2[1])} ${f1(end[0])},${f1(end[1])}`;
  const start = `M${f1(ax)},${f1(ay)} `;
  const end = [bx, by];

  switch (hash % 4) {
    case 0:
      return start + curve(point(0.25, 1.2), point(0.75, 1.2), end);
    case 1:
      return start + curve(point(0.3, 1.3), point(0.7, -1.3), end);
    case 2:
      return start + curve(point(-0.18, 1.5), point(1.18, 1.5), end);
    default: {
      const middle = point(0.5, 0.25);
      return `${start + curve(point(0.12, -0.9), point(0.38, -0.9), middle)} ${curve(point(0.62, 1.1), point(0.88, 1.1), end)}`;
    }
  }
};

/*
 * Camera, pointer gestures (rotate, pan, pinch, wheel), the toolbar and the SVG line layer shared by both modes.
 */
const createShell = (container, s, { title, hint, camera, zoomLimits }) => {
  const root = el('div', s.scene);
  root.tabIndex = -1;

  const bar = el('div', s.bar);
  const heading = el('h2', s.heading, title);
  const summary = el('small', s.summary);
  heading.appendChild(summary);
  const legend = el('div', s.legend);
  const actions = el('div', s.barActions);
  bar.append(heading, legend, actions);

  const stage = el('div', s.stage);
  const world = el('div', s.world);
  stage.appendChild(world);

  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('class', s.lines);
  svg.setAttribute('aria-hidden', 'true');

  const hintElement = el('div', s.hint, hint);
  const message = el('div', s.message);

  root.append(bar, stage, svg, hintElement, message);
  container.appendChild(root);

  const cam = { ...camera };
  const shell = {
    root,
    bar,
    summary,
    legend,
    actions,
    stage,
    world,
    svg,
    message,
    cam,
    alive: true,
    dirty: true,
    animateUntil: 0,
    animateTimer: 0,
    listeners: [],
  };

  shell.applyCamera = () => {
    world.style.transform = `translate3d(${cam.px}px,${cam.py}px,${cam.z}px) rotateX(${cam.rx}deg) rotateY(${cam.ry}deg)`;
    shell.dirty = true;
  };

  shell.animate = () => {
    root.classList.add(s.animated);
    clearTimeout(shell.animateTimer);
    shell.animateUntil = window.performance.now() + 1000;
    shell.animateTimer = setTimeout(() => root.classList.remove(s.animated), 950);
  };

  shell.on = (target, type, handler, options) => {
    target.addEventListener(type, handler, options);
    shell.listeners.push(() => target.removeEventListener(type, handler, options));
  };

  // Screen shift -> world shift: the farther from the camera, the bigger the step
  shell.depthFactor = (z) => (PERSPECTIVE - cam.z - z) / PERSPECTIVE;

  shell.boxes = () => {
    const box = root.getBoundingClientRect();
    return { box, top: bar.getBoundingClientRect().bottom - box.top };
  };

  shell.centerOf = (element, box) => {
    const rect = element.getBoundingClientRect();
    if (rect.width < 1) return null;
    return [rect.left + rect.width / 2 - box.left, rect.top + rect.height / 2 - box.top];
  };

  // Gestures. `handlers.down(event)` may return a drag object for an item (list, area, card) or nothing for the background.
  const pointers = new Map();
  let pinch = null;
  shell.drag = null;

  shell.bindGestures = (handlers) => {
    shell.on(stage, 'pointerdown', (event) => {
      pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      if (pointers.size === 2) {
        const [p1, p2] = Array.from(pointers.values());
        pinch = { distance: Math.hypot(p1.x - p2.x, p1.y - p2.y), z: cam.z };
        shell.drag = null;
        return;
      }
      if (pointers.size > 2) return;
      const drag = handlers.down(event);
      if (drag) {
        shell.drag = { ...drag, x: event.clientX, y: event.clientY, moved: false };
      } else {
        shell.drag = { kind: event.button === 2 || event.shiftKey ? 'pan' : 'rotate', x: event.clientX, y: event.clientY, moved: false };
        root.classList.add(s.grabbing);
      }
      try {
        stage.setPointerCapture(event.pointerId);
      } catch {} // eslint-disable-line no-empty
    });

    shell.on(root, 'pointermove', (event) => {
      if (!pointers.has(event.pointerId)) {
        handlers.hover(event);
        return;
      }
      pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      if (pinch && pointers.size >= 2) {
        const [p1, p2] = Array.from(pointers.values());
        cam.z = clamp(pinch.z + (Math.hypot(p1.x - p2.x, p1.y - p2.y) - pinch.distance) * 4, zoomLimits[0], zoomLimits[1]);
        shell.applyCamera();
        return;
      }
      const { drag } = shell;
      if (!drag) return;
      const dx = event.clientX - drag.x;
      const dy = event.clientY - drag.y;
      if (Math.abs(dx) + Math.abs(dy) > 4) drag.moved = true;
      drag.x = event.clientX;
      drag.y = event.clientY;
      if (drag.kind === 'rotate') {
        cam.ry = clamp(cam.ry + dx * 0.25, -85, 85);
        cam.rx = clamp(cam.rx - dy * 0.25, -70, 70);
        shell.applyCamera();
      } else if (drag.kind === 'pan') {
        cam.px += dx;
        cam.py += dy;
        shell.applyCamera();
      } else if (drag.item) {
        const item = drag.item; // eslint-disable-line prefer-destructuring
        const k = shell.depthFactor(item.z);
        if (event.altKey) {
          item.z = clamp(item.z - dy * k * 2, -8000, 2000);
        } else {
          const ry = (cam.ry * Math.PI) / 180;
          item.x += dx * k * Math.cos(ry);
          item.z += dx * k * Math.sin(ry);
          item.y += dy * k;
        }
        handlers.place(item);
      }
    });

    const up = (event) => {
      if (!pointers.has(event.pointerId)) return;
      pointers.delete(event.pointerId);
      if (pointers.size < 2) pinch = null;
      if (shell.drag) handlers.up(shell.drag, event.type === 'pointercancel');
      if (!pointers.size) {
        shell.drag = null;
        root.classList.remove(s.grabbing);
      }
    };
    shell.on(root, 'pointerup', up);
    shell.on(root, 'pointercancel', up);

    shell.on(
      stage,
      'wheel',
      (event) => {
        event.preventDefault();
        cam.z = clamp(cam.z - event.deltaY * 2, zoomLimits[0], zoomLimits[1]);
        shell.applyCamera();
      },
      { passive: false },
    );
    shell.on(stage, 'contextmenu', (event) => event.preventDefault());
    shell.on(window, 'resize', () => {
      shell.dirty = true;
    });
  };

  shell.startDrawing = (draw) => {
    const frame = () => {
      if (!shell.alive) return;
      shell.raf = requestAnimationFrame(frame);
      if (!shell.dirty && window.performance.now() > shell.animateUntil) return;
      shell.dirty = false;
      draw();
    };
    shell.raf = requestAnimationFrame(frame);
  };

  shell.destroy = () => {
    shell.alive = false;
    cancelAnimationFrame(shell.raf);
    clearTimeout(shell.animateTimer);
    shell.listeners.forEach((remove) => remove());
    root.remove();
  };

  shell.applyCamera();
  return shell;
};

/*
 * Boards mode
 */
const BOARD_LAYOUTS = [
  {
    key: 'row',
    camera: { rx: 14, ry: -10, z: -700, px: 0, py: 40 },
    position: (bi, ci, nb, heights, nc) => {
      const boardWidth = nc * COLUMN_WIDTH + (nc - 1) * COLUMN_GAP;
      const bx = (bi - (nb - 1) / 2) * (boardWidth + BOARD_GAP);
      return { x: bx - boardWidth / 2 + COLUMN_WIDTH / 2 + ci * (COLUMN_WIDTH + COLUMN_GAP), y: -260, z: -Math.abs(bi - (nb - 1) / 2) * 420, ry: 0 };
    },
  },
  {
    key: 'tiers',
    camera: { rx: 8, ry: -6, z: -1500, px: 0, py: 0 },
    // Far enough to fit all the tiers into the viewport
    cameraFor: (nb, nc, heights, viewport) => {
      const width = nc * (COLUMN_WIDTH + COLUMN_GAP) + nb * 160;
      const height = heights.reduce((sum, h) => sum + h + 140, 0) + 120;
      const scale = clamp(Math.min(viewport.width / width, viewport.height / height) * 0.8, 0.2, 1);
      return { z: PERSPECTIVE - PERSPECTIVE / scale, py: 60 };
    },
    position: (bi, ci, nb, heights, nc) => {
      let y = -heights.reduce((sum, h) => sum + h + 140, 0) / 2;
      for (let i = 0; i < bi; i += 1) y += heights[i] + 140;
      return { x: (ci - (nc - 1) / 2) * (COLUMN_WIDTH + COLUMN_GAP), y, z: -bi * 160, ry: 0 };
    },
  },
  {
    key: 'arc',
    camera: { rx: 6, ry: 0, z: 350, px: 0, py: 80 },
    position: (bi, ci, nb, heights, nc) => {
      const n = nb * nc;
      const i = bi * nc + ci + bi * 0.8;
      const last = n - 1 + (nb - 1) * 0.8;
      const angle = (i / Math.max(1, last) - 0.5) * 2 * ((Math.min(80, (18 * n) / 2) * Math.PI) / 180);
      const radius = 1700;
      return { x: radius * Math.sin(angle), y: -260, z: -radius * Math.cos(angle) + 700, ry: (-angle * 180) / Math.PI };
    },
  },
  {
    key: 'corridor',
    camera: { rx: 4, ry: 0, z: 500, px: 0, py: 60 },
    position: (bi, ci, nb, heights, nc) => {
      const side = bi % 2 ? 1 : -1;
      const row = Math.floor(bi / 2);
      return { x: side * 620, y: -260, z: -(ci + row * (nc + 0.6)) * (COLUMN_WIDTH + 30) + 200, ry: -side * 62 };
    },
  },
  {
    key: 'stairs',
    camera: { rx: 18, ry: -24, z: -900, px: 0, py: 120 },
    position: (bi, ci, nb, heights, nc) => {
      const i = bi * nc + ci;
      const n = nb * nc;
      return { x: (i - (n - 1) / 2) * (COLUMN_WIDTH * 0.82), y: -200 - i * 46 + bi * 60, z: -i * 150 + n * 60, ry: -18 };
    },
  },
];
const DEFAULT_BOARD_LAYOUT = 1;

/*
 * data: { boards: [{ id, name, tint, lists: [{ id, name, cards: [{ id, name }] }] }], links: [[cardId, cardId], ...] }
 * options: { homeBoardId, focusCardId, onCardOpen(cardId), onModeChange() }
 */
export const mountBoards = (container, data, options, s, t) => {
  const shell = createShell(container, s, {
    title: t('common.links3dTitle'),
    hint: t('common.links3dHint'),
    camera: BOARD_LAYOUTS[DEFAULT_BOARD_LAYOUT].camera,
    zoomLimits: [-6000, 600],
  });
  const { root, world, svg, cam } = shell;

  const columns = new Map(); // `${boardId}|${listId}` -> { el, x, y, z, ry, boardId, group }
  const cardElements = new Map(); // cardId -> element
  const cardBoard = new Map(); // cardId -> boardId
  const labels = new Map(); // boardId -> element
  const tints = new Map(data.boards.map((board) => [board.id, board.tint]));
  const order = data.boards.map((board) => board.id);
  const hidden = { boards: new Set(), groups: new Set(), unlinked: false };
  const lineElements = new Map();
  let layout = DEFAULT_BOARD_LAYOUT;
  let hovered = null;
  let defs = null;

  data.boards.forEach((board) => board.lists.forEach((list) => list.cards.forEach((card) => cardBoard.set(card.id, board.id))));
  const links = data.links.filter(([a, b]) => cardBoard.has(a) && cardBoard.has(b));
  const linkedTo = new Map();
  links.forEach(([a, b]) => {
    if (!linkedTo.has(a)) linkedTo.set(a, new Set());
    if (!linkedTo.has(b)) linkedTo.set(b, new Set());
    linkedTo.get(a).add(b);
    linkedTo.get(b).add(a);
  });

  const layoutKey = order.slice().sort().join('+');

  // Lists of different boards with the same name are filtered together
  const groupOf = (name) => name.trim().toLowerCase();
  const listGroups = [];
  data.boards.forEach((board) =>
    board.lists.forEach((list) => {
      const group = groupOf(list.name);
      if (!listGroups.some(([key]) => key === group)) listGroups.push([group, list.name]);
    }),
  );

  /* Toolbar */
  shell.summary.textContent = t('common.links3dSummary', { boards: data.boards.length, links: links.length });
  data.boards.forEach((board) => {
    const item = el('span');
    const dot = el('i');
    dot.style.background = board.tint;
    item.append(dot, document.createTextNode(board.name));
    shell.legend.appendChild(item);
  });
  const groupsButton = button(s.barButton, t('common.links3dGroups'), t('common.links3dGroupsTitle'));
  const filterButton = button(s.barButton, t('common.links3dFilter'));
  filterButton.setAttribute('aria-expanded', 'false');
  const layoutButton = button(s.barButton, '', t('common.links3dLayoutTitle'));
  const resetButton = button(s.barButton, t('common.links3dResetLayout'));
  shell.actions.append(groupsButton, filterButton, layoutButton, resetButton);

  const filterBox = el('div', s.filter);
  filterBox.hidden = true;
  root.appendChild(filterBox);

  const place = (column) => {
    column.el.style.transform = `translate3d(${column.x}px,${column.y}px,${column.z}px) rotateY(${column.ry || 0}deg)`; // eslint-disable-line no-param-reassign
    shell.dirty = true;
  };

  // The board label hangs above its lists and travels with them
  const placeLabel = (boardId) => {
    const label = labels.get(boardId);
    const own = [];
    columns.forEach((column) => {
      if (column.boardId === boardId) own.push(column);
    });
    if (!label || !own.length) return;
    const average = (pick) => own.reduce((sum, column) => sum + pick(column), 0) / own.length;
    const y = Math.min(...own.map((column) => column.y)) - 80;
    label.style.transform = `translate3d(${average((c) => c.x)}px,${y}px,${average((c) => c.z)}px) rotateY(${average((c) => c.ry || 0)}deg) translate(-50%,-100%)`;
  };

  const placeColumn = (column) => {
    place(column);
    placeLabel(column.boardId);
  };

  const saveLayout = () => {
    saveStorage(LAYOUT_STORAGE_KEY, { ...loadStorage(LAYOUT_STORAGE_KEY, {}), [layoutKey]: layout });
  };

  /* Build */
  data.boards.forEach((board) => {
    const label = el('div', s.boardLabel, board.name);
    label.style.setProperty('--tint', board.tint);
    label.appendChild(el('small', null, t('common.links3dCardsCount', { count: board.lists.reduce((sum, list) => sum + list.cards.length, 0) })));
    world.appendChild(label);
    labels.set(board.id, label);

    board.lists.forEach((list) => {
      const key = `${board.id}|${list.id}`;
      const column = el('section', s.column);
      column.style.setProperty('--tint', board.tint);
      column.dataset.key = key;

      const header = el('header', s.columnHeader);
      header.dataset.drag = '';
      header.append(el('span', s.columnBoard, board.name), el('b', null, list.name), el('em', null, String(list.cards.length)));
      const body = el('div', s.columnCards);
      if (!list.cards.length) body.appendChild(el('div', s.columnEmpty, t('common.links3dEmptyList')));

      list.cards.forEach((card) => {
        const related = linkedTo.get(card.id);
        const item = el('div', s.card);
        item.style.setProperty('--tint', board.tint);
        item.setAttribute('role', 'link');
        item.tabIndex = 0;
        item.dataset.cardId = card.id;

        const meta = el('div', s.cardMeta);
        if (related) {
          const count = el('b', null, `↔ ${related.size}`);
          count.title = t('common.links3dLinksCount', { count: related.size });
          meta.appendChild(count);
          if (Array.from(related).some((id) => cardBoard.get(id) !== board.id)) meta.appendChild(el('span', null, t('common.links3dOnOtherBoard')));
        }
        item.append(meta, el('div', s.cardName, card.name));
        body.appendChild(item);
        cardElements.set(card.id, item);
      });

      column.append(header, body);
      world.appendChild(column);
      const entry = { el: column, boardId: board.id, group: groupOf(list.name), x: 0, y: 0, z: 0, ry: 0 };
      columns.set(key, entry);
      place(entry);
    });
  });

  if (!links.length) {
    shell.message.textContent = t('common.links3dNoLinks');
    shell.message.classList.add(s.messageNote);
  } else {
    shell.message.remove();
  }

  /* Filter */
  const visibleBoards = () => order.filter((id) => !hidden.boards.has(id));

  // On every open: the current board (or the board of the focused card) and the board most linked to it; unlinked cards hidden.
  const defaultFilter = () => {
    const home = (options.focusCardId && cardBoard.get(options.focusCardId)) || (order.includes(options.homeBoardId) ? options.homeBoardId : order[0]);
    const score = new Map();
    const count = (onlyFocused) =>
      links.forEach(([a, b]) => {
        if (onlyFocused && a !== options.focusCardId && b !== options.focusCardId) return;
        const ba = cardBoard.get(a);
        const bb = cardBoard.get(b);
        if (ba === home && bb !== home) score.set(bb, (score.get(bb) || 0) + 1);
        if (bb === home && ba !== home) score.set(ba, (score.get(ba) || 0) + 1);
      });
    count(!!options.focusCardId);
    if (!score.size) count(false);
    const pair = Array.from(score.entries()).sort((x, y) => y[1] - x[1])[0];
    hidden.boards.clear();
    hidden.groups.clear();
    hidden.unlinked = links.length > 0;
    order.forEach((id) => {
      if (id !== home && (!pair || id !== pair[0])) hidden.boards.add(id);
    });
  };

  const applyFilter = () => {
    columns.forEach((column) => column.el.classList.toggle(s.off, hidden.boards.has(column.boardId) || hidden.groups.has(column.group)));
    const visible = new Set();
    cardElements.forEach((element, id) => {
      if (!element.closest(`.${s.column}`).classList.contains(s.off)) visible.add(id);
    });
    const linked = new Set();
    links.forEach(([a, b]) => {
      if (visible.has(a) && visible.has(b)) {
        linked.add(a);
        linked.add(b);
      }
    });
    cardElements.forEach((element, id) => {
      element.classList.toggle(s.unlinked, !linked.has(id));
      element.classList.toggle(s.lit, id === options.focusCardId);
    });
    labels.forEach((label, boardId) => {
      let any = false;
      columns.forEach((column) => {
        if (column.boardId === boardId && !column.el.classList.contains(s.off)) any = true;
      });
      label.classList.toggle(s.off, !any);
    });
    root.classList.toggle(s.hideUnlinked, hidden.unlinked);
    const count = hidden.boards.size + hidden.groups.size + (hidden.unlinked ? 1 : 0);
    filterButton.textContent = count ? t('common.links3dFilterHidden', { count }) : t('common.links3dFilter');
    shell.dirty = true;
  };

  const reveal = (boardId) => {
    const elements = [];
    columns.forEach((column) => {
      if (column.boardId === boardId) elements.push(column.el);
    });
    if (labels.get(boardId)) elements.push(labels.get(boardId));
    elements.forEach((element) => {
      element.classList.remove(s.entering);
      void element.offsetWidth; // eslint-disable-line no-void
      element.classList.add(s.entering);
    });
    setTimeout(() => elements.forEach((element) => element.classList.remove(s.entering)), 1300);
  };

  const boardHeights = () =>
    order.map((id) => {
      let height = 0;
      columns.forEach((column) => {
        if (column.boardId === id) height = Math.max(height, column.el.offsetHeight);
      });
      return height || 300;
    });

  const arrange = (index, animate) => {
    layout = ((index % BOARD_LAYOUTS.length) + BOARD_LAYOUTS.length) % BOARD_LAYOUTS.length;
    const current = BOARD_LAYOUTS[layout];
    layoutButton.textContent = t('common.links3dLayout', { name: t(`common.links3dLayout_${current.key}`) });
    if (animate) shell.animate();
    const heights = boardHeights();
    const visible = visibleBoards();
    const visibleHeights = visible.map((id) => heights[order.indexOf(id)]);
    const maxColumns = Math.max(1, ...data.boards.filter((board) => visible.includes(board.id)).map((board) => board.lists.length));
    data.boards.forEach((board) => {
      const vi = visible.indexOf(board.id);
      if (vi < 0) return; // hidden boards stay where they were
      board.lists.forEach((list, ci) => {
        const column = columns.get(`${board.id}|${list.id}`);
        Object.assign(column, current.position(vi, ci, visible.length, visibleHeights, maxColumns));
        place(column);
      });
      placeLabel(board.id);
    });
    Object.assign(cam, current.camera, current.cameraFor ? current.cameraFor(visible.length, maxColumns, visibleHeights, { width: root.clientWidth, height: root.clientHeight }) : {});
    shell.applyCamera();
  };

  const renderFilter = () => {
    filterBox.textContent = '';
    const row = (checked, text, tint, onChange) => {
      const label = el('label', tint ? null : s.noDot);
      const input = el('input');
      input.type = 'checkbox';
      input.checked = checked;
      input.addEventListener('change', () => onChange(input.checked));
      label.appendChild(input);
      if (tint) {
        const dot = el('i');
        dot.style.background = tint;
        label.appendChild(dot);
      }
      label.appendChild(el('span', null, text));
      return label;
    };
    const group = (title, rows) => {
      const element = el('div', s.filterGroup);
      element.setAttribute('role', 'group');
      element.setAttribute('aria-label', title);
      element.append(el('span', s.filterTitle, title), ...rows);
      return element;
    };
    filterBox.append(
      group(
        t('common.links3dBoards'),
        data.boards.map((board) =>
          row(!hidden.boards.has(board.id), board.name, board.tint, (checked) => {
            if (checked) hidden.boards.delete(board.id);
            else hidden.boards.add(board.id);
            applyFilter();
            if (checked) reveal(board.id);
            arrange(layout, true); // the set of boards changed: lay out the visible ones again
          }),
        ),
      ),
      group(
        t('common.links3dLists'),
        listGroups.map(([key, name]) =>
          row(!hidden.groups.has(key), name, null, (checked) => {
            if (checked) hidden.groups.delete(key);
            else hidden.groups.add(key);
            applyFilter();
          }),
        ),
      ),
      group(t('common.links3dCards'), [
        row(hidden.unlinked, t('common.links3dHideUnlinked'), null, (checked) => {
          hidden.unlinked = checked;
          applyFilter();
        }),
      ]),
    );
    const footer = el('div', s.filterFooter);
    const showAll = button(null, t('common.links3dShowAll'));
    showAll.addEventListener('click', () => {
      hidden.boards.clear();
      hidden.groups.clear();
      hidden.unlinked = false;
      renderFilter();
      applyFilter();
      arrange(layout, true);
    });
    footer.appendChild(showAll);
    filterBox.appendChild(footer);
  };

  /* Lines */
  const lineFor = (key) => {
    let line = lineElements.get(key);
    if (line) return line;
    if (!defs) {
      defs = document.createElementNS(SVG_NS, 'defs');
      svg.appendChild(defs);
    }
    gradientSequence += 1;
    const id = `links3d-gradient-${gradientSequence}`;
    const gradient = document.createElementNS(SVG_NS, 'linearGradient');
    gradient.id = id;
    gradient.setAttribute('gradientUnits', 'userSpaceOnUse');
    const stop1 = document.createElementNS(SVG_NS, 'stop');
    const stop2 = document.createElementNS(SVG_NS, 'stop');
    stop1.setAttribute('offset', '0');
    stop2.setAttribute('offset', '1');
    gradient.append(stop1, stop2);
    defs.appendChild(gradient);
    const path = document.createElementNS(SVG_NS, 'path');
    path.setAttribute('stroke', `url(#${id})`);
    const dot1 = document.createElementNS(SVG_NS, 'circle');
    const dot2 = document.createElementNS(SVG_NS, 'circle');
    dot1.setAttribute('r', '3');
    dot2.setAttribute('r', '3');
    svg.append(path, dot1, dot2);
    line = { gradient, stop1, stop2, path, dot1, dot2, hash: hashOf(key) };
    lineElements.set(key, line);
    return line;
  };

  const draw = () => {
    const { box, top } = shell.boxes();
    const seen = new Set();
    links.forEach(([a, b]) => {
      const elementA = cardElements.get(a);
      const elementB = cardElements.get(b);
      const pointA = shell.centerOf(elementA, box);
      const pointB = shell.centerOf(elementB, box);
      if (!pointA || !pointB || Math.max(pointA[1], pointB[1]) < top) return;
      const key = `${a}>${b}`;
      seen.add(key);
      const line = lineFor(key);
      const tintA = tints.get(cardBoard.get(a));
      const tintB = tints.get(cardBoard.get(b));
      line.stop1.setAttribute('stop-color', tintA);
      line.stop2.setAttribute('stop-color', tintB);
      line.gradient.setAttribute('x1', f1(pointA[0]));
      line.gradient.setAttribute('y1', f1(pointA[1]));
      line.gradient.setAttribute('x2', f1(pointB[0]));
      line.gradient.setAttribute('y2', f1(pointB[1]));
      line.path.setAttribute('d', trajectory(pointA[0], pointA[1], pointB[0], pointB[1], line.hash));
      const classes = [cardBoard.get(a) === cardBoard.get(b) ? s.lineSame : s.lineCross];
      if (hovered && (hovered === a || hovered === b)) classes.push(s.lit);
      line.path.setAttribute('class', classes.join(' '));
      line.dot1.setAttribute('cx', f1(pointA[0]));
      line.dot1.setAttribute('cy', f1(pointA[1]));
      line.dot1.setAttribute('fill', tintA);
      line.dot2.setAttribute('cx', f1(pointB[0]));
      line.dot2.setAttribute('cy', f1(pointB[1]));
      line.dot2.setAttribute('fill', tintB);
    });
    lineElements.forEach((line, key) => {
      if (seen.has(key)) return;
      line.gradient.remove();
      line.path.remove();
      line.dot1.remove();
      line.dot2.remove();
      lineElements.delete(key);
    });
  };

  const setHover = (cardId) => {
    if (hovered === cardId) return;
    hovered = cardId;
    const near = new Set(cardId ? [cardId, ...(linkedTo.get(cardId) || [])] : []);
    cardElements.forEach((element, id) => element.classList.toggle(s.lit, near.has(id) || id === options.focusCardId));
    shell.dirty = true;
  };

  /* Events */
  shell.bindGestures({
    down: (event) => {
      if (event.target.closest(`.${s.bar},.${s.hint},.${s.filter}`)) return { kind: 'none' };
      const header = event.target.closest('[data-drag]');
      if (header) {
        const column = columns.get(header.closest(`.${s.column}`).dataset.key);
        column.el.classList.add(s.dragging);
        return { kind: 'column', item: column };
      }
      const card = event.target.closest(`.${s.card}`);
      if (card) return { kind: 'card', cardId: card.dataset.cardId };
      return null;
    },
    hover: (event) => {
      const card = event.target.closest && event.target.closest(`.${s.card}`);
      setHover(card ? card.dataset.cardId : null);
    },
    place: placeColumn,
    up: (drag, cancelled) => {
      if (drag.kind === 'column') {
        drag.item.el.classList.remove(s.dragging);
      }
      if (drag.kind === 'card' && !drag.moved && !cancelled) options.onCardOpen(drag.cardId);
    },
  });

  shell.on(root, 'keydown', (event) => {
    if (event.key === 'Escape' && !filterBox.hidden) {
      filterBox.hidden = true;
      filterButton.setAttribute('aria-expanded', 'false');
      return;
    }
    const card = event.target.closest && event.target.closest(`.${s.card}`);
    if (card && (event.key === 'Enter' || event.key === ' ')) {
      event.preventDefault();
      options.onCardOpen(card.dataset.cardId);
    }
  });
  shell.on(root, 'focusin', (event) => {
    const card = event.target.closest && event.target.closest(`.${s.card}`);
    if (card) setHover(card.dataset.cardId);
  });

  groupsButton.addEventListener('click', () => options.onModeChange());
  filterButton.addEventListener('click', () => {
    filterBox.hidden = !filterBox.hidden;
    filterButton.setAttribute('aria-expanded', String(!filterBox.hidden));
  });
  layoutButton.addEventListener('click', () => {
    arrange(layout + 1, true);
    saveLayout();
  });
  resetButton.addEventListener('click', () => {
    arrange(DEFAULT_BOARD_LAYOUT, true);
    saveLayout();
  });

  defaultFilter();
  renderFilter();
  applyFilter();
  // Visible boards differ on every open, so lay them out again (only the chosen layout is remembered)
  arrange(loadStorage(LAYOUT_STORAGE_KEY, {})[layoutKey] ?? DEFAULT_BOARD_LAYOUT, false);
  shell.startDrawing(draw);

  return { destroy: shell.destroy };
};

/*
 * Groups mode: every connected group of linked cards (from all boards) is one area.
 */
const GROUP_LAYOUTS = [
  {
    key: 'spiral',
    camera: { rx: 16, ry: -8, z: -1500, px: 0, py: 0 },
    position: (i, n, area) => {
      const radius = 560 * Math.sqrt(i);
      const angle = i * 2.39996;
      return { x: radius * Math.cos(angle) - area.w / 2, y: radius * Math.sin(angle) * 0.55 - area.h / 2, z: -i * 90 };
    },
  },
  {
    key: 'grid',
    camera: { rx: 10, ry: 0, z: -1900, px: 0, py: 0 },
    position: (i, n, area, grid) => grid[i],
  },
  {
    key: 'sphere',
    camera: { rx: 6, ry: 0, z: 900, px: 0, py: 0 },
    position: (i, n, area) => {
      const radius = 1300 + n * 40;
      const k = n > 1 ? i / (n - 1) : 0.5;
      const phi = Math.acos(1 - 2 * (0.15 + 0.7 * k));
      const theta = Math.PI * (1 + Math.sqrt(5)) * i;
      return {
        x: radius * Math.sin(phi) * Math.sin(theta) - area.w / 2,
        y: radius * Math.cos(phi) * 0.7 - area.h / 2,
        z: -radius * Math.sin(phi) * Math.cos(theta) + 300,
      };
    },
  },
];

const gridLayout = (areas) => {
  const n = areas.length;
  const perRow = Math.max(1, Math.ceil(Math.sqrt(n * 1.6)));
  const out = [];
  const rows = [];
  let x = 0;
  let y = 0;
  let rowHeight = 0;
  let rowStart = 0;
  areas.forEach((area, i) => {
    if (i - rowStart >= perRow) {
      rows.push({ from: rowStart, to: i, w: x - 60 });
      y += rowHeight + 80;
      x = 0;
      rowHeight = 0;
      rowStart = i;
    }
    out[i] = { x, y, z: 0 };
    x += area.w + 60;
    rowHeight = Math.max(rowHeight, area.h);
  });
  rows.push({ from: rowStart, to: n, w: x - 60 });
  const height = y + rowHeight;
  rows.forEach((row) => {
    for (let i = row.from; i < row.to; i += 1) {
      out[i].x -= row.w / 2;
      out[i].y -= height / 2;
    }
  });
  return out;
};

export const mountGroups = (container, data, options, s, t) => {
  const shell = createShell(container, s, {
    title: t('common.links3dGroups'),
    hint: t('common.links3dGroupsHint'),
    camera: GROUP_LAYOUTS[0].camera,
    zoomLimits: [-9000, 1500],
  });
  const { root, world, svg, cam } = shell;
  root.classList.add(s.groupsScene);

  const info = new Map(); // cardId -> { name, boardId, boardName, tint }
  data.boards.forEach((board) =>
    board.lists.forEach((list) => list.cards.forEach((card) => info.set(card.id, { name: card.name, listName: list.name, boardId: board.id, boardName: board.name, tint: board.tint }))),
  );
  const links = data.links.filter(([a, b]) => info.has(a) && info.has(b));
  const related = new Map();
  links.forEach(([a, b]) => {
    if (!related.has(a)) related.set(a, []);
    if (!related.has(b)) related.set(b, []);
    related.get(a).push(b);
    related.get(b).push(a);
  });
  // Links to other boards first
  related.forEach((list, id) => list.sort((x, y) => (info.get(x).boardId === info.get(id).boardId) - (info.get(y).boardId === info.get(id).boardId)));

  const cardElements = new Map();
  const areas = [];
  let layout = Math.max(
    0,
    GROUP_LAYOUTS.findIndex(({ key }) => key === loadStorage(GROUPS_LAYOUT_STORAGE_KEY, null)),
  );
  let headersOnly = loadStorage(GROUPS_HEADERS_STORAGE_KEY, false) === true;
  let onlyOpened = false;
  let hovered = null;

  /* Connected components */
  const seen = new Set();
  const groups = [];
  related.forEach((_, start) => {
    if (seen.has(start)) return;
    const group = [];
    const todo = [start];
    seen.add(start);
    while (todo.length) {
      const id = todo.pop();
      group.push(id);
      related.get(id).forEach((other) => {
        if (!seen.has(other)) {
          seen.add(other);
          todo.push(other);
        }
      });
    }
    groups.push(group);
  });
  groups.sort((a, b) => b.length - a.length);

  /* Toolbar */
  shell.summary.textContent = t('common.links3dGroupsSummary', { groups: groups.length, cards: related.size, links: links.length });
  const usedBoards = new Set(Array.from(related.keys()).map((id) => info.get(id).boardId));
  data.boards
    .filter((board) => usedBoards.has(board.id))
    .forEach((board) => {
      const item = el('span');
      const dot = el('i');
      dot.style.background = board.tint;
      item.append(dot, document.createTextNode(board.name));
      shell.legend.appendChild(item);
    });
  const headersButton = button(s.barButton, t('common.links3dHeadersOnly'), t('common.links3dHeadersOnlyTitle'));
  const onlyOpenedButton = button(s.barButton, t('common.links3dHideCollapsed'));
  const layoutButton = button(s.barButton, '', t('common.links3dLayoutTitle'));
  const backButton = button(s.barButton, `← ${t('common.links3dBackToBoards')}`);
  shell.actions.append(headersButton, onlyOpenedButton, layoutButton, backButton);

  // Without lists: the most linked card in the middle, the others in rings around it (its direct neighbours first)
  const ringLayout = (box, group) => {
    const heights = group.map((id) => cardElements.get(id).offsetHeight || 150);
    const maxHeight = Math.max(...heights);
    const near = new Set(related.get(group[0]));
    const rest = group.slice(1).sort((a, b) => near.has(b) - near.has(a));
    const points = [{ x: 0, y: 0 }];
    let ring = 1;
    let left = rest.length;
    while (left > 0) {
      const rx = ring * (GROUP_CARD_WIDTH + 40) * 0.95;
      const ry = ring * (maxHeight + 40) * 0.8;
      const capacity = Math.max(4, Math.floor((2 * Math.PI * Math.max(rx, ry)) / (GROUP_CARD_WIDTH + 50)));
      const k = Math.min(capacity, left);
      const shift = ring * 0.6;
      for (let j = 0; j < k; j += 1) {
        const angle = shift + (j * 2 * Math.PI) / k;
        points.push({ x: rx * Math.cos(angle), y: ry * Math.sin(angle) });
      }
      left -= k;
      ring += 1;
    }
    const ordered = [group[0], ...rest];
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    ordered.forEach((id, i) => {
      const height = heights[group.indexOf(id)];
      const point = points[i];
      point.x -= GROUP_CARD_WIDTH / 2;
      point.y -= height / 2;
      minX = Math.min(minX, point.x);
      minY = Math.min(minY, point.y);
      maxX = Math.max(maxX, point.x + GROUP_CARD_WIDTH);
      maxY = Math.max(maxY, point.y + height);
    });
    ordered.forEach((id, i) => {
      cardElements.get(id).style.transform = `translate(${points[i].x - minX}px,${points[i].y - minY}px)`;
    });
    box.style.width = `${maxX - minX}px`; // eslint-disable-line no-param-reassign
    box.style.height = `${maxY - minY}px`; // eslint-disable-line no-param-reassign
  };

  groups.forEach((group) => {
    group.sort((a, b) => related.get(b).length - related.get(a).length);
    const head = info.get(group[0]);
    const boardsIn = Array.from(new Set(group.map((id) => info.get(id).boardId)));
    const area = el('section', s.area);
    const header = el('div', s.areaHeader);
    header.dataset.drag = '';
    header.append(el('b', null, head.name.slice(0, 60)), el('span', null, t('common.links3dCardsCount', { count: group.length })));
    const dots = el('span', s.areaDots);
    boardsIn.forEach((boardId) => {
      const dot = el('i');
      const sample = info.get(group.find((id) => info.get(id).boardId === boardId));
      dot.style.background = sample.tint;
      dot.title = sample.boardName;
      dots.appendChild(dot);
    });
    header.appendChild(dots);
    const box = el('div', s.areaCards);
    area.append(header, box);

    group.forEach((id) => {
      const card = info.get(id);
      const others = related.get(id);
      const item = el('div', id === group[0] ? `${s.groupCard} ${s.hub}` : s.groupCard);
      item.style.setProperty('--tint', card.tint);
      item.setAttribute('role', 'link');
      item.tabIndex = 0;
      item.dataset.cardId = id;
      item.append(el('div', s.groupCardBoard, `${card.boardName} · ${card.listName}`), el('div', s.cardName, card.name));
      const list = el('ul', s.related);
      others.slice(0, RELATED_SHOWN).forEach((otherId) => {
        const other = info.get(otherId);
        const row = el('li');
        const dot = el('i');
        dot.style.background = other.tint;
        row.append(dot, el('span', null, other.name));
        list.appendChild(row);
      });
      item.appendChild(list);
      if (others.length > RELATED_SHOWN) item.appendChild(el('div', s.relatedMore, t('common.links3dMore', { count: others.length - RELATED_SHOWN })));
      box.appendChild(item);
      cardElements.set(id, item);
    });

    world.appendChild(area);
    ringLayout(box, group);
    areas.push({ el: area, x: 0, y: 0, z: 0, w: 0, h: 0 });
  });

  if (!groups.length) {
    shell.message.textContent = t('common.links3dNoLinks');
    shell.message.classList.add(s.messageNote);
  } else {
    shell.message.remove();
  }

  const place = (area) => {
    area.el.style.transform = `translate3d(${area.x}px,${area.y}px,${area.z}px)`; // eslint-disable-line no-param-reassign
    shell.dirty = true;
  };

  const arrange = (index, animate) => {
    layout = ((index % GROUP_LAYOUTS.length) + GROUP_LAYOUTS.length) % GROUP_LAYOUTS.length;
    const current = GROUP_LAYOUTS[layout];
    layoutButton.textContent = t('common.links3dLayout', { name: t(`common.links3dLayout_${current.key}`) });
    saveStorage(GROUPS_LAYOUT_STORAGE_KEY, current.key);
    areas.forEach((area) => {
      area.w = area.el.offsetWidth; // eslint-disable-line no-param-reassign
      area.h = area.el.offsetHeight; // eslint-disable-line no-param-reassign
    });
    const visible = areas.filter((area) => area.el.offsetWidth > 0);
    const grid = gridLayout(visible);
    if (animate) shell.animate();
    visible.forEach((area, i) => {
      Object.assign(area, current.position(i, visible.length, area, grid));
      place(area);
    });
    Object.assign(cam, current.camera);
    shell.applyCamera();
  };

  const setOnlyOpened = (value) => {
    onlyOpened = value;
    root.classList.toggle(s.onlyOpened, value);
    onlyOpenedButton.setAttribute('aria-pressed', String(value));
  };

  const setHeadersOnly = (value) => {
    headersOnly = value;
    root.classList.toggle(s.headersOnly, value);
    areas.forEach((area) => area.el.classList.remove(s.opened));
    headersButton.setAttribute('aria-pressed', String(value));
    onlyOpenedButton.hidden = !value;
    if (!value) setOnlyOpened(false);
    saveStorage(GROUPS_HEADERS_STORAGE_KEY, value);
  };

  const draw = () => {
    const { box, top } = shell.boxes();
    const parts = [];
    links.forEach(([a, b]) => {
      const pointA = shell.centerOf(cardElements.get(a), box);
      const pointB = shell.centerOf(cardElements.get(b), box);
      if (!pointA || !pointB || Math.max(pointA[1], pointB[1]) < top) return;
      const [ax, ay] = pointA;
      const [bx, by] = pointB;
      const mx = (ax + bx) / 2;
      const my = (ay + by) / 2 - Math.min(90, Math.hypot(bx - ax, by - ay) * 0.15);
      const classes = [info.get(a).boardId === info.get(b).boardId ? s.lineSame : s.lineCross];
      if (hovered && (hovered === a || hovered === b)) classes.push(s.lit);
      parts.push(`<path class="${classes.join(' ')}" d="M${f1(ax)},${f1(ay)} Q${f1(mx)},${f1(my)} ${f1(bx)},${f1(by)}"/>`);
    });
    svg.innerHTML = parts.join('');
  };

  const setHover = (cardId) => {
    if (hovered === cardId) return;
    hovered = cardId;
    const near = new Set(cardId ? [cardId, ...(related.get(cardId) || [])] : []);
    cardElements.forEach((element, id) => element.classList.toggle(s.lit, near.has(id)));
    shell.dirty = true;
  };

  shell.bindGestures({
    down: (event) => {
      if (event.target.closest(`.${s.bar},.${s.hint}`)) return { kind: 'none' };
      const header = event.target.closest('[data-drag]');
      if (header) return { kind: 'area', item: areas.find((area) => area.el.contains(header)) };
      const card = event.target.closest(`.${s.groupCard}`);
      if (card) return { kind: 'card', cardId: card.dataset.cardId };
      return null;
    },
    hover: (event) => {
      const card = event.target.closest && event.target.closest(`.${s.groupCard}`);
      setHover(card ? card.dataset.cardId : null);
    },
    place,
    up: (drag, cancelled) => {
      if (cancelled || drag.moved) return;
      if (drag.kind === 'card') options.onCardOpen(drag.cardId);
      if (drag.kind === 'area' && headersOnly) {
        drag.item.el.classList.toggle(s.opened);
        shell.dirty = true;
        if (onlyOpened) arrange(layout, true);
      }
    },
  });

  shell.on(root, 'keydown', (event) => {
    const card = event.target.closest && event.target.closest(`.${s.groupCard}`);
    if (card && (event.key === 'Enter' || event.key === ' ')) {
      event.preventDefault();
      options.onCardOpen(card.dataset.cardId);
    }
  });
  shell.on(root, 'focusin', (event) => {
    const card = event.target.closest && event.target.closest(`.${s.groupCard}`);
    if (card) setHover(card.dataset.cardId);
  });

  headersButton.addEventListener('click', () => {
    setHeadersOnly(!headersOnly);
    arrange(layout, true); // area sizes changed: lay them out again
  });
  onlyOpenedButton.addEventListener('click', () => {
    setOnlyOpened(!onlyOpened);
    arrange(layout, true);
  });
  layoutButton.addEventListener('click', () => arrange(layout + 1, true));
  backButton.addEventListener('click', () => options.onModeChange());

  setHeadersOnly(headersOnly);
  arrange(layout, false);
  shell.startDrawing(draw);

  return { destroy: shell.destroy };
};
