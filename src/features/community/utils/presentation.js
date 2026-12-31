export function imageHeight(width, ratio) {
  return width / (Number.isFinite(ratio) && ratio > 0 ? ratio : 1);
}
export function ratingLabel(role, stats) {
  return role !== "veterinarian" &&
    stats.ratingCount > 0 &&
    Number.isFinite(stats.average) &&
    stats.average > 0
    ? "★ " + stats.average.toFixed(1) + " · " + stats.ratingCount + " تقييم"
    : null;
}
