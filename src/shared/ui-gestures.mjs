const stop = event => event.stopPropagation();
export const isolatedPointerGestures = {
  onClick: stop, onPointerDown: stop, onPointerUp: stop, onPointerMove: stop,
  onMouseDown: stop, onMouseUp: stop, onTouchStart: stop, onTouchMove: stop,
  onTouchEnd: stop,
};

export const isolatedGestures = { ...isolatedPointerGestures, onKeyDown: stop, onKeyUp: stop };
