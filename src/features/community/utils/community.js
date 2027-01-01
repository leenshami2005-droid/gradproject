import { normalizeWhatsAppNumber } from "../../sos/utils/whatsappNumber.js";

export const COMMUNITY_IMAGE_LIMIT = 5;
export const COMMUNITY_POST_TEXT_LIMIT = 2000;
export const COMMUNITY_COMMENT_LIMIT = 500;
export const COMMUNITY_REPORT_EXPLANATION_LIMIT = 500;

export const communityReportReasons = [
  "محتوى غير مناسب",
  "إساءة للحيوانات",
  "معلومات مضللة",
  "إعلان مزعج",
  "أخرى",
];

export function prepareCommunityPost(text, images) {
  if (typeof text !== "string" || !Array.isArray(images)) {
    throw new Error("بيانات المنشور غير صالحة.");
  }

  const trimmedText = text.trim();
  if (trimmedText.length > COMMUNITY_POST_TEXT_LIMIT) {
    throw new Error(`لا يمكن أن يتجاوز المنشور ${COMMUNITY_POST_TEXT_LIMIT} حرف.`);
  }
  if (images.length > COMMUNITY_IMAGE_LIMIT) {
    throw new Error(`يمكنك إضافة ${COMMUNITY_IMAGE_LIMIT} صور كحد أقصى.`);
  }
  if (!trimmedText && images.length === 0) {
    throw new Error("أضف نصًا أو صورة قبل النشر.");
  }
  if (images.some(image => !image || typeof image.uri !== "string" || !image.uri)) {
    throw new Error("توجد صورة غير صالحة. أزلها ثم حاول مجددًا.");
  }

  return { text: trimmedText, images };
}

export function prepareCommunityComment(text) {
  if (typeof text !== "string") throw new Error("اكتب تعليقًا صالحًا.");
  const comment = text.trim();
  if (!comment) throw new Error("اكتب تعليقًا قبل الإرسال.");
  if (comment.length > COMMUNITY_COMMENT_LIMIT) {
    throw new Error(`لا يمكن أن يتجاوز التعليق ${COMMUNITY_COMMENT_LIMIT} حرف.`);
  }
  return comment;
}

export function prepareCommunityContact(phone, allowWhatsApp) {
  if (typeof phone !== "string" || typeof allowWhatsApp !== "boolean") {
    throw new Error("إعدادات التواصل غير صالحة.");
  }

  const trimmed = phone.trim();
  const whatsappNumber = trimmed ? normalizeWhatsAppNumber(trimmed) : null;
  if (trimmed && !whatsappNumber) {
    throw new Error("أدخل رقم واتساب صحيحًا مع رمز الدولة.");
  }
  if (allowWhatsApp && !whatsappNumber) {
    throw new Error("أضف رقم واتساب صحيحًا قبل تفعيل التواصل.");
  }
  return { whatsappNumber, allowWhatsApp };
}

export function prepareCommunityReport(reason, explanation) {
  if (!communityReportReasons.includes(reason)) {
    throw new Error("اختر سببًا صالحًا للإبلاغ.");
  }
  if (typeof explanation !== "string") {
    throw new Error("نص التوضيح غير صالح.");
  }
  const trimmedExplanation = explanation.trim();
  if (trimmedExplanation.length > COMMUNITY_REPORT_EXPLANATION_LIMIT) {
    throw new Error(`لا يمكن أن يتجاوز التوضيح ${COMMUNITY_REPORT_EXPLANATION_LIMIT} حرف.`);
  }
  return { reason, explanation: trimmedExplanation };
}

export function communityInitials(name) {
  const words = typeof name === "string" ? name.trim().split(/\s+/).filter(Boolean) : [];
  return words.slice(0, 2).map(word => word[0]).join("") || "ر";
}

export async function uploadedImages(images, resolveImageForSave) {
  const uploaded = [];
  for (const image of images) {
    const saved = await resolveImageForSave(image.uri, image.imagePublicId);
    if (!saved.imageUrl || !saved.imagePublicId) {
      throw new Error("تعذّر حفظ إحدى الصور. أزلها أو اختر صورة أخرى.");
    }
    uploaded.push({ imageUrl: saved.imageUrl, imagePublicId: saved.imagePublicId });
  }
  return uploaded;
}
