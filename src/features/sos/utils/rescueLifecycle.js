export const personalReportStatuses = ["active", "in_progress", "resolved"];

/**
 * @param {{ownerId?: string, status?: string} | undefined} report
 * @param {string | undefined} uid
 */
export function canDeleteReport(report, uid) {
  return Boolean(uid && report?.ownerId === uid && personalReportStatuses.includes(report.status ?? ""));
}

export const rescueStatuses = {
  active: "بحاجة للمساعدة",
  in_progress: "الإنقاذ جارٍ",
  resolved: "تم الإنقاذ",
  cancelled: "ملغى",
};

/**
 * @param {{ownerId?: string, status?: string} | undefined} report
 * @param {string | undefined} uid
 * @param {string} next
 */
export function canChangeStatus(report, uid, next) {
  if (!uid || report?.ownerId !== uid) return false;
  if (report.status === "active") return next === "in_progress" || next === "resolved";
  return report.status === "in_progress" && next === "resolved";
}

/**
 * @param {string[]} ids
 * @param {string | undefined} selectedId
 * @param {number} previousIndex
 */
export function rescueIndex(ids, selectedId, previousIndex) {
  const retained = selectedId ? ids.indexOf(selectedId) : -1;
  return retained >= 0 ? retained : Math.max(0, Math.min(previousIndex, ids.length - 1));
}
