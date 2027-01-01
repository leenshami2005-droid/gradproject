import { normalizeWhatsAppNumber } from "../features/sos/utils/whatsappNumber.js";

export const support = { whatsapp: "", email: "" };
const emailPattern = /^[a-z0-9_+-]+(?:\.[a-z0-9_+-]+)*@(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/i;

export function contactFields(input) {
  const email = input.email.trim();
  const whatsapp = input.whatsapp.trim() ? normalizeWhatsAppNumber(input.whatsapp) : "";
  if (whatsapp === null) throw new Error("أدخل رقم واتساب صالحاً.");
  if (email && (!emailPattern.test(email) || email.length > 254 || email.indexOf("@") > 64))
    throw new Error("أدخل بريداً إلكترونياً صالحاً.");
  return { whatsapp, email };
}

export function channels({ whatsapp, email }) {
  return [
    whatsapp && normalizeWhatsAppNumber(whatsapp) === whatsapp && ["واتساب · " + whatsapp, "https://wa.me/" + whatsapp.slice(1)],
    email && emailPattern.test(email) && ["البريد الإلكتروني · " + email, "mailto:" + email],
  ].filter(Boolean);
}
