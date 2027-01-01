// Scroll events update only sections crossing their threshold.
export function createViewport() {
  let offset = 0;
  const listeners = new Set();
  return {
    update(y) {
      offset = y;
      for (const listener of listeners) listener();
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    visible(top, size, height, portion = 0.35) {
      if (top == null || !size || !height) return false;
      const overlap = Math.min(offset + height, top + size) - Math.max(offset, top);
      return overlap >= Math.min(height, size) * portion;
    },
  };
}
