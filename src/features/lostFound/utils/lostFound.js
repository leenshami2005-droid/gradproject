import { parsePetBirthDate } from "../../pets/utils/petBirthDate.js";
import { normalizeWhatsAppNumber } from "../../sos/utils/whatsappNumber.js";

export const categories = ["الكل", "قطط", "كلاب", "أرانب", "طيور", "أخرى"];

export function validReportImage(url) {
  return typeof url === "string" && url.length <= 2048 && /^https:\/\/[^\s/]+\/\S+$/i.test(url);
}

function animalCategory(type) {
  if (/قط|هرير|بسة|بسه|^cat/i.test(type)) return "قطط";
  if (/كلب|كلاب|جرو|^dog/i.test(type)) return "كلاب";
  if (/[أا]رنب|أرانب|^rabbit/i.test(type)) return "أرانب";
  if (/طائر|طيور|عصفور|ببغاء|حمام|كناري|^bird/i.test(type)) return "طيور";
  return "أخرى";
}

export function filterReports(reports, kind, category, search, uid) {
  if (!uid) return [];
  const query = search.trim().toLowerCase();
  return reports.filter(report => {
    if (report.ownerId === uid) return false;
    if (report.kind !== kind) return false;
    const reportCategory = animalCategory(report.type);
    if (category !== "الكل" && category !== reportCategory) return false;
    const text = [report.name, report.type, reportCategory, report.area, report.description].join(" ");
    return text.toLowerCase().includes(query);
  });
}

export function prepareReport(form) {
  if (form.kind !== "lost" && form.kind !== "found") {
    throw new Error("نوع الإعلان غير صحيح.");
  }

  const lost = form.kind === "lost";
  const name = lost ? form.name.trim() : "";
  const type = form.type.trim();
  const description = form.description.trim();
  const area = form.area.trim();
  const missingName = lost && !name;

  if (missingName || !type || !description || !area) {
    throw new Error("يرجى تعبئة جميع الحقول.");
  }
  if (name.length > 60 || type.length > 60 || area.length > 100 || description.length > 600) {
    throw new Error("تجاوز أحد الحقول الطول المسموح به.");
  }

  const date = String(form.eventDate ?? "")
    .replace(/[٠-٩]/g, digit => String("٠١٢٣٤٥٦٧٨٩".indexOf(digit)))
    .replace(/[۰-۹]/g, digit => String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit)))
    .replaceAll("/", "-");
  const day = parsePetBirthDate(date);
  if (!day) throw new Error("أدخل تاريخًا صحيحًا غير مستقبلي بصيغة DD-MM-YYYY.");

  const phone = normalizeWhatsAppNumber(form.phone);
  if (!phone) throw new Error("أدخل رقم واتساب أردني يبدأ بـ 07 أو رقمًا دوليًا مع رمز الدولة.");

  const eventDate = day.toISOString().slice(0, 10);
  return {
    name, type, description, area, eventDate, phone,
    imageUrl: form.imageUrl || null,
    imagePublicId: form.imagePublicId || null,
  };
}

export function canManageReport(report, uid) {
  if (!uid || !report) return false;
  return report.ownerId === uid && report.status === "active";
}

export function reportLabel(report) {
  const kind = report.kind === "lost" ? "مفقود" : "معثور عليه";
  const status = report.status === "closed" ? "مغلق" : "نشط";
  return kind + " · " + status;
}

export function whatsappContactUrl(phone = "") {
  if (typeof phone !== "string") return null;
  const number = normalizeWhatsAppNumber(phone);
  if (!number) return null;
  return "https://wa.me/" + number.slice(1);
}

export function linkCandidates(report, uid, reports) {
  if (!uid || report.ownerId === uid || report.status !== "active") return [];
  const kind = report.kind === "found" ? "lost" : "found";
  return reports.filter(r => r.ownerId === uid && r.status === "active" && r.kind === kind);
}
