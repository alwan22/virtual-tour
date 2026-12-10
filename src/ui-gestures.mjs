const stop = event => event.stopPropagation();
export const isolatedGestures = {
  onClick: stop, onPointerDown: stop, onPointerUp: stop, onPointerMove: stop,
  onMouseDown: stop, onMouseUp: stop, onTouchStart: stop, onTouchMove: stop,
  onTouchEnd: stop, onKeyDown: stop, onKeyUp: stop,
};
