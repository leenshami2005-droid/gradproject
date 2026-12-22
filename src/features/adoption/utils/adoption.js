import { currentCalendarDay, parsePetBirthDate } from "../../pets/utils/petBirthDate.js";
import { normalizeWhatsAppNumber } from "../../sos/utils/whatsappNumber.js";

export const species = ["قطط", "كلاب", "أرانب", "طيور", "أخرى"];
export const ages = ["جميع الأعمار", "أقل من سنة", "من سنة إلى 3 سنوات", "أكثر من 3 سنوات"];
export const listingLabels = {
  available: "متاح للتبني", reserved: "محجوز", adopted: "تم التبني", hidden: "مخفي",
};
export const requestLabels = {
  pending: "قيد الانتظار", accepted: "مقبول", rejected: "مرفوض", cancelled: "ملغى",
};

const singular = { قطط: "قطة", كلاب: "كلب", أرانب: "أرنب", طيور: "طائر" };

export function filterListings(listings, uid, search, type, age) {
  const query = search.trim().toLowerCase();
  return listings.filter(item => {
    if (!uid || item.ownerId === uid || item.status !== "available") return false;
    if (type !== "الكل" && item.type !== type) return false;
    if (age === ages[1] && item.ageMonths >= 12) return false;
    if (age === ages[2] && (item.ageMonths < 12 || item.ageMonths > 36)) return false;
    if (age === ages[3] && item.ageMonths <= 36) return false;
    const text = [item.name, item.type, singular[item.type], item.description].join(" ").toLowerCase();
    return text.includes(query);
  });
}

export function ageLabel(months) {
  if (months === 0) return "أقل من شهر";
  const years = Math.floor(months / 12);
  const remainder = months % 12;
  const parts = [];
  if (years === 1) parts.push("سنة");
  if (years === 2) parts.push("سنتان");
  if (years >= 3) parts.push(years + (years <= 10 ? " سنوات" : " سنة"));
  if (remainder === 1) parts.push("شهر");
  if (remainder === 2) parts.push("شهران");
  if (remainder >= 3) parts.push(remainder + (remainder === 11 ? " شهرًا" : " أشهر"));
  return parts.join(" و");
}

function digits(text) {
  return text.replace(/[٠-٩]/g, d => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)))
    .replace(/[۰-۹]/g, d => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)));
}

function petAge(pet, today) {
  const birth = parsePetBirthDate(pet.birthDate, today);
  if (birth) {
    let months = (today.getUTCFullYear() - birth.getUTCFullYear()) * 12
      + today.getUTCMonth() - birth.getUTCMonth();
    const tomorrow = new Date(today.getTime() + 86400000);
    if (today.getUTCDate() < birth.getUTCDate() && tomorrow.getUTCDate() !== 1) months--;
    return String(months);
  }
  const estimate = digits(String(pet.estimatedAge ?? "").trim());
  if (estimate === "سنة ونصف") return "18";
  if (estimate === "سنة") return "12";
  if (estimate === "سنتان" || estimate === "سنتين") return "24";
  if (estimate === "شهر") return "1";
  if (estimate === "شهران" || estimate === "شهرين") return "2";
  const match = estimate.match(/^(\d+)\s*(سنة|سنوات|سنين|شهر|أشهر|اشهر|شهور)$/);
  if (!match) return "";
  if (match[2].startsWith("س")) return String(Number(match[1]) * 12);
  return match[1];
}

export function petFields(pet, today = currentCalendarDay()) {
  const value = pet.species || "";
  let type = "أخرى";
  if (/قط|بسة|هرير|cat/i.test(value)) type = "قطط";
  else if (/كلب|كلاب|جرو|dog/i.test(value)) type = "كلاب";
  else if (/[أا]رنب|أرانب|rabbit/i.test(value)) type = "أرانب";
  else if (/طائر|طيور|عصفور|ببغاء|حمام|كناري|bird/i.test(value)) type = "طيور";
  let gender = pet.gender;
  if (gender === "male") gender = "ذكر";
  if (gender === "female") gender = "أنثى";
  const image = pet.imageUrl || pet.image;
  return {
    name: pet.name || "", type, ageMonths: petAge(pet, today),
    gender: ["ذكر", "أنثى"].includes(gender) ? gender : "",
    description: pet.description || pet.breed || "",
    imageUrl: validImage(image) ? image : "",
    imagePublicId: pet.imagePublicId || null,
  };
}

export function validImage(url) {
  return typeof url === "string" && url.length <= 2048 && /^https:\/\/[^\s/]+\/\S+$/i.test(url);
}

function required(value, limit) {
  const text = value?.trim();
  if (!text || text.length > limit) throw new Error("تحقق من الحقول المطلوبة وطول النص.");
  return text;
}

function phoneNumber(value) {
  const number = normalizeWhatsAppNumber(value || "");
  if (!number) throw new Error("أدخل رقم واتساب أردنيًا يبدأ بـ 07 أو رقمًا دوليًا مع رمز الدولة.");
  return number;
}

export function listingFields(form) {
  const age = digits(String(form.ageMonths ?? "").trim());
  if (!/^\d+$/.test(age) || Number(age) > 2400) throw new Error("أدخل العمر بالأشهر كعدد صحيح من 0 إلى 2400.");
  if (!species.includes(form.type)) throw new Error("اختر نوع الحيوان.");
  if (!["ذكر", "أنثى"].includes(form.gender)) throw new Error("اختر جنس الحيوان.");
  return {
    name: required(form.name, 60), type: form.type, ageMonths: Number(age), gender: form.gender,
    description: required(form.description, 600), area: required(form.area, 100),
    whatsappNumber: phoneNumber(form.whatsappNumber), imageUrl: validImage(form.imageUrl) ? form.imageUrl : "",
    imagePublicId: form.imagePublicId || null,
  };
}

export function requestFields(form) {
  return {
    applicantName: required(form.applicantName, 80),
    whatsappNumber: phoneNumber(form.whatsappNumber),
    message: required(form.message, 400),
  };
}

export function canApply(listing, uid, previous) {
  if (!uid || listing?.status !== "available" || listing.ownerId === uid) return false;
  return !previous || previous.status === "cancelled" || previous.status === "rejected";
}

export function canDecide(request, uid, decision) {
  if (!uid || request?.status !== "pending") return false;
  if (decision === "cancelled") return request.applicantId === uid;
  return request.ownerId === uid && (decision === "accepted" || decision === "rejected");
}

export function canManage(listing, uid, action) {
  if (!uid || listing?.ownerId !== uid) return false;
  if (listing.status === "available") return ["edit", "reserved", "hidden", "adopted"].includes(action);
  if (listing.status === "reserved") return ["available", "adopted"].includes(action);
  return false;
}
