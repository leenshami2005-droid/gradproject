// Official RIFQ support channels only. Use international numbers with a leading +.
export const support = { whatsapp: "", phone: "", email: "" };

export function channels({ whatsapp, phone, email }) {
  const valid = (n) => /^\+[1-9]\d{7,14}$/.test(n);
  return [
    valid(whatsapp) && ["واتساب", "https://wa.me/" + whatsapp.slice(1)],
    valid(phone) && ["اتصال هاتفي", "tel:" + phone],
    /^[a-z0-9._+-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(email) && ["البريد الإلكتروني", "mailto:" + email],
  ].filter(Boolean);
}
