import { useLayoutEffect, useRef } from 'react';

export function CloseIcon() {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true" focusable="false"><path d="M6 6l12 12M18 6 6 18" /></svg>;
}
const stop = event => event.stopPropagation();
const isolate = {
  onPointerDown: stop, onPointerUp: stop, onMouseDown: stop, onMouseUp: stop,
  onTouchStart: stop, onTouchMove: stop, onTouchEnd: stop, onKeyDown: stop, onKeyUp: stop,
  onPointerMove: stop,
};
export function ModalDialog({ open, onClose, closeOnBackdrop = false, children, engine, ...attributes }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const dialog = ref.current;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);
  useLayoutEffect(() => {
    const dialog = ref.current;
    return () => { if (dialog.open) dialog.close(); };
  }, []);
  return <dialog {...attributes} {...isolate} ref={ref} data-modal-owner="react"
    onClose={onClose} onCancel={event => { event.preventDefault(); ref.current.close(); }}
    onClick={event => {
      event.stopPropagation();
      if (!closeOnBackdrop || event.target !== event.currentTarget) return;
      const bounds = event.currentTarget.getBoundingClientRect();
      if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) ref.current.close();
    }}>{children}</dialog>;
}
