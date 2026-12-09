// Observe the same-origin engine without modifying or reinitializing it.
export function bindTourFrame(frame, hostWindow) {
  if (!frame) return () => {};
  let detachEngine = () => {};

  function engineWindow() {
    try {
      const child = frame.contentWindow;
      if (!child || child.location.href === 'about:blank' ||
          child.location.origin !== hostWindow.location.origin) return null;
      return child;
    } catch {
      return null;
    }
  }

  function syncToEngine() {
    const child = engineWindow();
    if (child && child.location.hash !== hostWindow.location.hash) {
      child.location.hash = hostWindow.location.hash;
    }
  }

  function attachEngine() {
    detachEngine();
    detachEngine = () => {};
    const child = engineWindow();
    if (!child) return;

    function syncToShell() {
      const hash = child.location.hash;
      if (hostWindow.location.hash === hash) return;
      const address = hostWindow.location.pathname + hostWindow.location.search + hash;
      hostWindow.history.replaceState(hostWindow.history.state, '', address);
    }

    child.addEventListener('hashchange', syncToShell);
    detachEngine = () => child.removeEventListener('hashchange', syncToShell);
    syncToEngine();
  }

  frame.addEventListener('load', attachEngine);
  hostWindow.addEventListener('hashchange', syncToEngine);
  hostWindow.addEventListener('popstate', syncToEngine);
  if (frame.contentDocument?.readyState === 'complete') attachEngine();

  return () => {
    frame.removeEventListener('load', attachEngine);
    hostWindow.removeEventListener('hashchange', syncToEngine);
    hostWindow.removeEventListener('popstate', syncToEngine);
    detachEngine();
  };
}
