// Attach as soon as the engine's DOM is ready, without waiting for external embeds.
export function bindTourDocument(frame, onDocument) {
  let attached = null;
  let timer;
  function inspect() {
    try {
      const document = frame.contentDocument;
      const engine = frame.contentWindow;
      if (!document?.body || !engine?.AtlasTourDocumentReady || document === attached) return;
      attached = document;
      clearInterval(timer);
      onDocument(document);
    } catch { /* Wait for the same-origin engine document. */ }
  }
  frame.addEventListener('load', inspect);
  timer = setInterval(inspect, 100);
  inspect();
  return () => {
    frame.removeEventListener('load', inspect);
    clearInterval(timer);
  };
}
