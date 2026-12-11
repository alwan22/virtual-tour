// Reattach early after an intentional iframe reload, without waiting for embeds.
export function bindTourDocument(frame, onDocument, { onPending = () => {}, onPageHide = () => {} } = {}) {
  let attached = null, observedEngine, timer, disposed = false;
  function watch() {
    if (disposed) return;
    clearInterval(timer);
    onPending();
    timer = setInterval(inspect, 100);
  }
  function pageHidden() {
    // Dispose portal effects while the old iframe timer/document realm exists.
    onPageHide();
    attached = null;
    watch();
  }
  function inspect() {
    if (disposed) return;
    try {
      const document = frame.contentDocument;
      const engine = frame.contentWindow;
      if (!document?.body || !engine?.AtlasTourDocumentReady || document === attached) return;
      observedEngine?.removeEventListener?.('pagehide', pageHidden);
      attached = document;
      observedEngine = engine;
      engine.addEventListener?.('pagehide', pageHidden);
      clearInterval(timer);
      onDocument(document);
    } catch { /* Wait for the same-origin engine document. */ }
  }
  function loaded() {
    try { if (frame.contentDocument === attached) return; } catch { /* Wait for same-origin document. */ }
    watch(); inspect();
  }
  frame.addEventListener('load', loaded);
  watch(); inspect();
  return () => {
    disposed = true;
    frame.removeEventListener('load', loaded);
    observedEngine?.removeEventListener?.('pagehide', pageHidden);
    clearInterval(timer);
  };
}
