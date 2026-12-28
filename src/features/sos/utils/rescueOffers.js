import { caseTypeLabels } from "../constants/reportTypes.js";
import { normalizeWhatsAppNumber } from "./whatsappNumber.js";

export const assistanceTypes = {
  transport: "توفير وسيلة نقل",
  rescue: "المساعدة في الإنقاذ",
  veterinary: "مساعدة بيطرية",
  supplies: "توفير مستلزمات",
  shelter: "توفير مأوى مؤقت",
  other: "مساعدة أخرى",
};

export const noteLimit = 200;

/**
 * @param {{ownerId?: string, status?: string} | undefined} report
 * @param {string | undefined} uid
 */
export function canOffer(report, uid) {
  return Boolean(uid && report?.ownerId && report.ownerId !== uid &&
    ["active", "in_progress"].includes(report.status ?? ""));
}

/**
 * @param {{whatsappNumber?: unknown, caseType: keyof typeof caseTypeLabels}} report
 * @param {keyof typeof assistanceTypes} type
 */
export function whatsappUrl(report, type) {
  if (typeof report.whatsappNumber !== "string" || !Object.hasOwn(assistanceTypes, type)) return null;
  const number = normalizeWhatsAppNumber(report.whatsappNumber);
  if (!number) return null;
  const title = caseTypeLabels[report.caseType] || "حالة إنقاذ";
  const text = `مرحبًا، أتواصل معك عبر رفق (RIFQ) بخصوص بلاغ «${title}». يمكنني تقديم المساعدة التالية: ${assistanceTypes[type]}.`;
  return `https://wa.me/${number.slice(1)}?text=${encodeURIComponent(text)}`;
}

/**
 * @param {{latitude: number, longitude: number} | null} location
 * @param {boolean} ios
 */
export function mapUrl(location, ios) {
  if (!location) return null;
  const { latitude, longitude } = location;
  if (!Number.isFinite(latitude) || Math.abs(latitude) > 90 ||
      !Number.isFinite(longitude) || Math.abs(longitude) > 180) return null;
  const point = `${latitude},${longitude}`;
  return ios ? `https://maps.apple.com/?q=${point}`
    : `https://www.google.com/maps/search/?api=1&query=${point}`;
}

/** @param {{toDate: () => Date} | undefined} timestamp */
export function reportDate(timestamp, { timeOnly = false } = {}) {
  const date = timestamp?.toDate?.();
  return date instanceof Date && Number.isFinite(date.getTime())
    ? date.toLocaleString("ar-JO", {
        ...(timeOnly ? {} : { day: "numeric", month: "long", year: "numeric" }),
        hour: "numeric", minute: "2-digit",
      })
    : "وقت البلاغ غير متاح";
}

/** @param {string | {city?: string, street?: string, name?: string} | null} address */
export function reportAddress(address) {
  const place = typeof address === "string" ? address :
    [address?.city, address?.street || address?.name].filter(Boolean).join("، ");
  return place || "العنوان غير متاح";
}

// Personal users can coordinate veterinary help without claiming a professional role.
export function mayOfferVeterinaryHelp(profile) {
  return (profile?.accountType === "personal" && profile.verificationStatus === "not_required")
    || (profile?.accountType === "professional" && profile.specialty === "veterinarian"
      && profile.verificationStatus === "verified");
}
