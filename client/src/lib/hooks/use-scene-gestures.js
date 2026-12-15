import { useCallback, useEffect, useRef } from 'react';

import { getTransform, PERSPECTIVE } from '../../utils/links-view-layouts';

const DRAG_THRESHOLD = 4;
const ROTATE_SPEED = 0.25;
const WHEEL_SPEED = 2;
const PINCH_SPEED = 4;
const MAX_ROTATE_X = 70;
const MAX_ROTATE_Y = 85;
const MIN_Z = -9000;
const MAX_Z = 1500;

const DragTypes = {
  ITEM: 'item',
  PAN: 'pan',
  ROTATE: 'rotate',
};

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

const getPointersDistance = (pointers) => {
  const [first, second] = [...pointers.values()];
  return Math.hypot(first.x - second.x, first.y - second.y);
};

// Moves the camera (world element) and the items of a 3D scene. Elements are updated directly, as re-rendering on every pointer move is too slow
export default (stageRef, worldRef, positions, onItemMove, onChange) => {
  const cameraRef = useRef(null);
  const pointersRef = useRef(new Map());
  const dragRef = useRef(null);
  const pinchRef = useRef(null);

  const setCamera = useCallback(
    (camera, isAnimated = false) => {
      const { x, y, z, rotateX, rotateY } = camera;
      const { style } = worldRef.current;

      cameraRef.current = camera;
      style.transition = isAnimated ? '' : 'none';
      style.transform = `translate3d(${x}px, ${y}px, ${z}px) rotateX(${rotateX}deg) rotateY(${rotateY}deg)`;
      onChange();
    },
    [worldRef, onChange],
  );

  const zoomTo = useCallback((z) => setCamera({ ...cameraRef.current, z: clamp(z, MIN_Z, MAX_Z) }), [setCamera]);

  const moveItem = useCallback(
    (deltaX, deltaY, isDepth) => {
      const { element, position } = dragRef.current;
      const camera = cameraRef.current;
      const scale = (PERSPECTIVE - camera.z - position.z) / PERSPECTIVE; // The farther the item is, the bigger the step

      if (isDepth) {
        position.z -= deltaY * scale * 2;
      } else {
        const angle = (camera.rotateY * Math.PI) / 180;
        position.x += deltaX * scale * Math.cos(angle);
        position.z += deltaX * scale * Math.sin(angle);
        position.y += deltaY * scale;
      }

      element.style.transition = 'none';
      element.style.transform = getTransform(position);
      onChange();
    },
    [onChange],
  );

  const handlePointerDown = useCallback(
    (e) => {
      pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

      if (pointersRef.current.size === 2) {
        pinchRef.current = { distance: getPointersDistance(pointersRef.current), z: cameraRef.current.z };
        dragRef.current = null;
        return;
      }

      const element = e.target.closest('[data-scene-handle]')?.closest('[data-scene-item]');
      const start = { x: e.clientX, y: e.clientY, isMoved: false };

      if (element) {
        const id = element.dataset.sceneItem;
        dragRef.current = { ...start, type: DragTypes.ITEM, id, element, position: { ...positions[id] } };
      } else {
        dragRef.current = { ...start, type: e.button === 2 || e.shiftKey ? DragTypes.PAN : DragTypes.ROTATE };
      }
    },
    [positions],
  );

  const handlePointerMove = useCallback(
    (e) => {
      if (!pointersRef.current.has(e.pointerId)) {
        return;
      }

      pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

      if (pinchRef.current) {
        zoomTo(pinchRef.current.z + (getPointersDistance(pointersRef.current) - pinchRef.current.distance) * PINCH_SPEED);
        return;
      }

      const drag = dragRef.current;
      if (!drag) {
        return;
      }

      const deltaX = e.clientX - drag.x;
      const deltaY = e.clientY - drag.y;

      if (!drag.isMoved) {
        if (Math.hypot(deltaX, deltaY) < DRAG_THRESHOLD) {
          return;
        }

        drag.isMoved = true;
        stageRef.current.setPointerCapture(e.pointerId); // Also prevents click on the element under the pointer
      }

      drag.x = e.clientX;
      drag.y = e.clientY;

      const camera = cameraRef.current;
      switch (drag.type) {
        case DragTypes.ITEM:
          moveItem(deltaX, deltaY, e.altKey);
          break;
        case DragTypes.PAN:
          setCamera({ ...camera, x: camera.x + deltaX, y: camera.y + deltaY });
          break;
        case DragTypes.ROTATE:
          setCamera({
            ...camera,
            rotateX: clamp(camera.rotateX - deltaY * ROTATE_SPEED, -MAX_ROTATE_X, MAX_ROTATE_X),
            rotateY: clamp(camera.rotateY + deltaX * ROTATE_SPEED, -MAX_ROTATE_Y, MAX_ROTATE_Y),
          });
          break;
        default:
      }
    },
    [stageRef, moveItem, setCamera, zoomTo],
  );

  const handlePointerUp = useCallback(
    (e) => {
      const drag = dragRef.current;

      pointersRef.current.delete(e.pointerId);
      pinchRef.current = null;
      dragRef.current = null;

      if (drag?.type === DragTypes.ITEM && drag.isMoved) {
        drag.element.style.transition = '';
        onItemMove(drag.id, drag.position);
      }
    },
    [onItemMove],
  );

  useEffect(() => {
    const stage = stageRef.current;

    const handleWheel = (e) => {
      e.preventDefault(); // Not possible in React onWheel, as it is passive
      zoomTo(cameraRef.current.z - e.deltaY * WHEEL_SPEED);
    };

    stage.addEventListener('wheel', handleWheel, { passive: false });
    return () => stage.removeEventListener('wheel', handleWheel);
  }, [stageRef, zoomTo]);

  return [setCamera, { onPointerDown: handlePointerDown, onPointerMove: handlePointerMove, onPointerUp: handlePointerUp, onPointerCancel: handlePointerUp }];
};
