export const flagReasons = {
  false_report: "بلاغ كاذب",
  incorrect_location: "موقع غير صحيح",
  misleading_information: "معلومات مضللة",
  abuse: "إساءة",
  other: "أخرى",
};

export function helperSummary(data, baseline) {
  const ratingSum = (baseline?.ratingSum ?? 0) + (data?.ratingSum ?? 0);
  const ratingCount = (baseline?.ratingCount ?? 0) + (data?.ratingCount ?? 0);
  const completedCount = (baseline?.completedCount ?? 0) + (data?.completedCount ?? 0);
  const average = ratingCount ? ratingSum / ratingCount : null;
  return {
    completedCount, ratingCount, average,
    label: average === null ? "لا توجد تقييمات بعد" : `★ ${average.toFixed(1)} · عدد التقييمات: ${ratingCount}`,
  };
}

// Earlier veterinary offers have no role marker. Keep them confirmation-only.
export function confirmationOnly(offer) {
  return offer.professionalRole === "veterinarian" ||
    (offer.assistanceType === "veterinary" && offer.personalCoordination !== true);
}

export function selectionForOffer(offer, selection) {
  if (!selection) return selection;
  if (!confirmationOnly(offer)) {
    return offer.ratingEligible ? selection : { ...selection, legacyOffer: true };
  }
  return { helperId: offer.helperId, confirmationOnly: true };
}

// Veterinary results also check that the atomic batch contains no review.
// Count every lookup even if Firestore can cache repeated paths.
export function withinClosureBudget(helpers, votes = false) {
  return helpers.reduce((cost, item) => {
    const comment = !!item.comment?.trim();
    // Legacy comment-only feedback needs both the comment check and profile lookup.
    const checks = item.legacyOffer && comment && !item.stars ? 2
      : item.legacyOffer || item.confirmationOnly ? 1 : 0;
    return cost + (votes ? 6 : 3) + checks + (comment ? 2 : 0);
  }, 4) <= 20;
}

export function validSelections(helpers, ownerId, votes = false) {
  if (!Array.isArray(helpers)) return false;
  const seen = new Set();
  for (const item of helpers) {
    const { helperId, stars = null, comment = "" } = item ?? {};
    if (typeof helperId !== "string" || !helperId || helperId.includes("/") ||
        helperId === ownerId || seen.has(helperId)) return false;
    if (stars !== null && (!Number.isInteger(stars) || stars < 1 || stars > 5)) return false;
    if (typeof comment !== "string" || comment.length > 500) return false;
    if (item.confirmationOnly && (stars !== null || comment.trim())) return false;
    seen.add(helperId);
  }
  return withinClosureBudget(helpers, votes);
}
