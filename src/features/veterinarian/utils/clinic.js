import { validCoordinates } from "../../auth/utils/registration.js";
import { normalizeWhatsAppNumber } from "../../sos/utils/whatsappNumber.js";

export const days = ["السبت", "الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة"];
export const services = ["فحص عام", "تطعيمات", "علاج الإصابات", "العمليات الجراحية", "التعقيم", "الأسنان", "الفحوصات المخبرية", "خدمات الطوارئ"];

export function clinicDraft(clinic) {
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

export function bookingReady(profile) {
  if (profile?.accountType !== "professional" || profile.specialty !== "veterinarian" || !profile.clinic?.location) return false;
  const { data } = validateClinic(profile.clinic);
  return Boolean(profile.verificationStatus === "verified" && !profile.clinicDisabled && data?.workingDays.length &&
    data.openingTime && data.closingTime && data.services.length && data.whatsappNumber);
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
