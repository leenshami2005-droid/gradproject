// A virtual slot can cross either end without reversing the rotation.
export function pageAt(slot, count) {
  return count ? ((slot % count) + count) % count : 0;
}
// Camera progress can be fractional during a drag or stale after a list change.
export function mapProgress(slot, count, looping) {
  return looping ? pageAt(slot, count) : Math.max(0, Math.min(count - 1, slot));
}
export function destination(start, current, vx) {
  const delta = current - start;
  const direction =
    Math.abs(vx) > 0.45
      ? Math.sign(vx)
      : Math.abs(delta) > 0.28
        ? Math.sign(delta)
        : 0;
  return Math.round(start) + direction;
}
