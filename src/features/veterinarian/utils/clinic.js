import { licenseError, statusLabels } from "../../verification/utils/verification.js";
import { validCoordinates } from "../../auth/utils/registration.js";
import { normalizeWhatsAppNumber } from "../../sos/utils/whatsappNumber.js";

export const days = ["السبت", "الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة"];
export const services = ["فحص عام", "تطعيمات", "علاج الإصابات", "العمليات الجراحية", "التعقيم", "الأسنان", "الفحوصات المخبرية", "خدمات الطوارئ"];

export function clinicDraft(clinic = {}) {
  const { latitude, longitude } = clinic.location || {};
  return {
    name: clinic.name || "", location: { latitude, longitude },
    address: clinic.address ?? "", description: clinic.description ?? "",
    workingDays: clinic.workingDays ?? [], services: clinic.services ?? [],
    openingTime: clinic.openingTime ?? null, closingTime: clinic.closingTime ?? null,
    whatsappNumber: clinic.whatsappNumber ?? "",
    imageUrl: clinic.imageUrl ?? null, imagePublicId: clinic.imagePublicId ?? null,
  };
}

export function toggle(items, value) {
  return items.includes(value) ? items.filter(item => item !== value) : [...items, value];
}

const time = /^([01]\d|2[0-3]):[0-5]\d$/;

export function firstSlot(opening) {
  const [h,m]=opening.split(":").map(Number);
  return h*60+Math.ceil(m/30)*30;
}
export function fitsSlot(opening, closing) {
  return firstSlot(opening)+30 <= Number(closing.slice(0,2))*60+Number(closing.slice(3));
}
export function sensitiveChange(current,next,previous,numbers) {
  return current?.name!==next.name || current?.address!==next.address ||
    current?.location?.latitude!==next.location.latitude || current?.location?.longitude!==next.location.longitude ||
    previous?.practiceLicenseNumber!==numbers.practiceLicenseNumber || previous?.clinicLicenseNumber!==numbers.clinicLicenseNumber;
}

export function validateClinic(input) {
  const data = clinicDraft(input);
  data.name = data.name.trim();
  data.address = data.address.trim();
  data.description = data.description.trim();
  if (!data.name || data.name.length > 100) return { error: "أدخل اسم العيادة بما لا يتجاوز ١٠٠ حرف." };
  if (!validCoordinates(data.location.latitude, data.location.longitude)) return { error: "حدّد موقعاً صحيحاً." };
  if (data.description.length > 500 || data.address.length > 250) return { error: "اختصر النبذة أو العنوان." };
  if (data.workingDays.some(day => !days.includes(day))) return { error: "اختر أياماً صحيحة." };
  data.workingDays = days.filter(day => data.workingDays.includes(day));
  const { openingTime, closingTime } = data;
  if ((openingTime !== null || closingTime !== null) &&
      (!time.test(openingTime) || !time.test(closingTime) || openingTime >= closingTime)) {
    return { error: "حدّد وقتي الدوام بحيث يكون الإغلاق بعد الفتح في اليوم نفسه." };
  }
  if (openingTime && !fitsSlot(openingTime,closingTime)) {
    return {error:"اختر دواماً يتّسع لموعد مدته نصف ساعة يبدأ عند الساعة أو النصف."};
  }
  data.services = [...new Set(data.services.map(item => item.trim()))];
  if (data.services.length > 12 || data.services.some(item => !item || item.length > 60)) {
    return { error: "اختر حتى ١٢ خدمة، بحد أقصى ٦٠ حرفاً للخدمة." };
  }
  data.whatsappNumber = data.whatsappNumber.trim();
  if (data.whatsappNumber) {
    data.whatsappNumber = normalizeWhatsAppNumber(data.whatsappNumber);
    if (!data.whatsappNumber) return { error: "أدخل رقم واتساب صالحاً مثل 0791234567." };
  }
  return { data };
}

export const visibilityVersion = 2;

export function bookingReady(profile) {
  if (profile?.accountType !== "professional" || profile.specialty !== "veterinarian" || !profile.clinic?.location) return false;
  return profile.clinicPublicationVersion === visibilityVersion && profile.verificationStatus === "verified" && profile.clinicVisible !== false && !profile.clinicDisabled && completeClinic(profile.clinic);
}

export function completeListing(listing) {
  return listing?.visibilityVersion === visibilityVersion && completeClinic({...listing,name:listing.clinicName});
}

export function requiredClinic(input) {
  const {data,error}=validateClinic(input || {});
  if(error) throw new Error(error);
  if(!data.description) throw new Error("أدخل نبذة عن العيادة.");
  if(!data.address || !/\p{L}/u.test(data.address)) throw new Error("أدخل عنواناً واضحاً للعيادة.");
  if(!data.workingDays.length || !data.openingTime) throw new Error("حدّد أيام الدوام وساعاته.");
  if(!data.services.length) throw new Error("اختر خدمة واحدة على الأقل.");
  if(!data.whatsappNumber) throw new Error("أدخل رقم واتساب العيادة.");
  return data;
}
export function completeClinic(input) {
  try { return !!requiredClinic(input); } catch { return false; }
}

export const visibilityHint = "يتطلب إظهار العيادة استكمال البيانات وتوثيق الحساب";

// Review the submitted clinic until approval. Later operational edits live on the profile.
export function clinicState(p, r, listed = false, restricted = false) {
  const status = p.verificationStatus;
  const paired = !!r && r.ownerId === p.uid && r.specialty === "veterinarian" && r.status === status;
  const clinic = (paired && ["pending","rejected"].includes(status) && r.clinic) || p.clinic || {};
  const c = clinicDraft(clinic);
  const missing = [];
  if (!p.name?.trim()) missing.push("اسم الطبيب");
  if (!p.email?.trim()) missing.push("البريد الإلكتروني");
  if (!c.name.trim() || c.name.trim().length > 100) missing.push("اسم العيادة");
  if (!validCoordinates(c.location.latitude,c.location.longitude)) missing.push("الموقع");
  if (!/\p{L}/u.test(c.address) || c.address.length > 250) missing.push("العنوان");
  if (!c.description.trim() || c.description.length > 500) missing.push("نبذة العيادة");
  if (!c.workingDays.length || c.workingDays.some(d => !days.includes(d))) missing.push("أيام الدوام");
  if (!time.test(c.openingTime) || !time.test(c.closingTime) || c.openingTime >= c.closingTime) missing.push("ساعات الدوام");
  if (!c.services.length || c.services.length > 12 || c.services.some(s => !s.trim() || s.length > 60)) missing.push("الخدمات");
  if (!normalizeWhatsAppNumber(c.whatsappNumber)) missing.push("واتساب العيادة");
  if (licenseError(r?.practiceLicenseNumber)) missing.push("رقم مزاولة المهنة");
  if (licenseError(r?.clinicLicenseNumber)) missing.push("رقم ترخيص العيادة");
  if (c.openingTime && c.closingTime && !missing.includes("ساعات الدوام") && !fitsSlot(c.openingTime,c.closingTime)) missing.push("ساعات الدوام");
  const complete = !missing.length && completeClinic(clinic);
  const eligible = complete && paired && status === "verified";
  const repairHours = paired && status==="verified" && missing.length===1 && missing[0]==="ساعات الدوام"
    && time.test(c.openingTime) && time.test(c.closingTime) && c.openingTime<c.closingTime;
  const canPublish = eligible && p.clinicPublicationVersion === visibilityVersion;
  const allowed = !p.clinicDisabled;
  const shown = p.clinicVisible ?? (p.clinicPublicationVersion === visibilityVersion || status !== "verified");
  const label = !complete && !["rejected","revoked"].includes(status) ? "غير مكتمل"
    : !paired && ["pending","verified"].includes(status) ? "غير موثق" : statusLabels[status] || "غير موثق";
  return { clinic, missing, complete, eligible, repairHours, shown, allowed, label, paired,
    reviewable: paired && status === "pending" && !!r.submittedAt?.toMillis && !!r.updatedAt?.toMillis && !!r.clinic,
    canPublish, visible: canPublish && shown && allowed && listed && !restricted };
}
