export const clampZoom = value => Math.max(1, Math.min(4, value));
export function fitPage(width, height, naturalWidth, naturalHeight, zoom) {
  if (!width || !height || !naturalWidth || !naturalHeight) return null;
  const fit = Math.max(0, Math.min((width - 24) / naturalWidth, (height - 24) / naturalHeight));
  const imageWidth = naturalWidth * fit * zoom;
  const imageHeight = naturalHeight * fit * zoom;
  return { imageWidth, imageHeight, canvasWidth: Math.max(width, imageWidth + 24), canvasHeight: Math.max(height, imageHeight + 24) };
}
export function swipeDirection(dx, dy, zoom) {
  return zoom === 1 && Math.abs(dx) >= 45 && Math.abs(dx) > Math.abs(dy) * 1.3 ? (dx < 0 ? 1 : -1) : 0;
}

export function bindBrochureGestures(stage, { getState, showPage, setZoom }) {
  let start, pinch, drag;
  const distance = touches => Math.hypot(touches[1].clientX - touches[0].clientX, touches[1].clientY - touches[0].clientY);
  const handlers = {
    touchstart(event) {
      const state = getState();
      if (event.touches.length === 2 && state.loaded) { pinch = { distance: distance(event.touches), zoom: state.zoom }; start = null; }
      else if (event.touches.length === 1 && state.zoom === 1) start = { x: event.touches[0].clientX, y: event.touches[0].clientY };
    },
    touchmove(event) {
      if (pinch && event.touches.length === 2) { event.preventDefault(); setZoom(pinch.zoom * distance(event.touches) / (pinch.distance || 1)); }
      else if (start && event.touches.length === 1) {
        const dx = Math.abs(event.touches[0].clientX - start.x), dy = Math.abs(event.touches[0].clientY - start.y);
        if (dx > dy && dx > 8) event.preventDefault();
      }
    },
    touchend(event) {
      if (pinch) { if (!event.touches.length) pinch = null; return; }
      if (!start || event.touches.length) return;
      const touch = event.changedTouches[0];
      const state = getState();
      const direction = swipeDirection(touch.clientX - start.x, touch.clientY - start.y, state.zoom);
      start = null;
      if (direction) showPage(state.index + direction);
    },
    touchcancel() { start = pinch = null; },
    pointerdown(event) {
      if (event.pointerType !== 'mouse' || event.button !== 0 || getState().zoom <= 1) return;
      drag = { x: event.clientX, y: event.clientY, left: stage.scrollLeft, top: stage.scrollTop };
      stage.setPointerCapture(event.pointerId);
      stage.classList.add('is-dragging');
      event.preventDefault();
    },
    pointermove(event) {
      if (!drag) return;
      stage.scrollLeft = drag.left - (event.clientX - drag.x);
      stage.scrollTop = drag.top - (event.clientY - drag.y);
    },
    pointerup() { drag = null; stage.classList.remove('is-dragging'); },
    lostpointercapture() { drag = null; stage.classList.remove('is-dragging'); },
  };
  for (const [name, handler] of Object.entries(handlers)) stage.addEventListener(name, handler, { passive: name === 'touchstart' });
  return () => { for (const [name, handler] of Object.entries(handlers)) stage.removeEventListener(name, handler); };
}
