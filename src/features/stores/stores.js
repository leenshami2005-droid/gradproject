import { collection, doc, query, runTransaction, serverTimestamp, where } from "firebase/firestore";
import { sortByDistance } from "../../shared/utils/locationUtils.js";
import { validCoordinates } from "../auth/utils/registration.js";
import { normalizeWhatsAppNumber } from "../sos/utils/whatsappNumber.js";
import { actions } from "../admin/services/moderation.js";

export const categories = {
  food:"أغذية الحيوانات", supplies:"مستلزمات الحيوانات", accessories:"إكسسوارات", care:"العناية والنظافة",
  cats:"مستلزمات القطط", dogs:"مستلزمات الكلاب", birds:"مستلزمات الطيور", fish:"مستلزمات الأسماك", other:"أخرى",
};

export function directory(db, admin=false) {
  const stores = collection(db,"petStores");
  return admin ? stores : query(stores,where("active","==",true));
}

const normalize = text => text.trim().toLowerCase().replace(/[أإآ]/g,"ا").replace(/[ً-ْـ]/g,"");
export function filterStores(rows, search, category, origin, status="all") {
  const term = normalize(search);
  return sortByDistance(rows.filter(s =>
    (status==="all" || s.active===(status==="active")) &&
    (!category || s.categories.includes(category)) &&
    normalize([s.name,s.area,s.address,...s.categories.map(k=>categories[k])].join(" ")).includes(term)
  ),origin);
}

// Keep native and web parsing identical. Only accept a public DNS name,
// an optional website port and a path/query/fragment without credentials.
const hostPattern = /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/;
const socialHosts = {
  instagram: /^(?:www\.|m\.)?instagram\.com$/,
  facebook: /^(?:(?:www|m|mobile|web|mbasic)\.)?(?:facebook\.com|fb\.com)$/,
};
export function storeLink(value, field) {
  if (typeof value !== "string") return "";
  // iOS may include invisible direction marks around a link copied from RTL text.
  // Strip them only at the edges, never within a hostname.
  const text = value.replace(/^[\s\u200e\u200f\u061c]+|[\s\u200e\u200f\u061c]+$/g, "");
  if (!text || text.length > 1024 || /[\s\\<>"\u0000-\u001f\u007f-\u009f\u061c\u200b-\u200f\u202a-\u202e\u2066-\u2069]|%(?![a-f\d]{2})/i.test(text)) return "";
  const match = /^(?:(https?):\/\/)?([a-z\d.-]+)(?::(\d{1,5}))?([/?#].*)?$/i.exec(text);
  if (!match) return "";
  const [, scheme="https", name, port, suffix=""] = match;
  const host=name.toLowerCase();
  if (host.length>253 || !hostPattern.test(host) || (port && (+port<1 || +port>65535))) return "";
  const social=socialHosts[field];
  if (social && (!social.test(host) || port || !/^\/[^/?#]/.test(suffix) ||
      /^\/(?:l\.php|away\.php|flx\/warn|redirect)(?:[/?#]|$)/i.test(suffix))) return "";
  const url=(social ? "https" : scheme.toLowerCase())+"://"+host+(port?":"+Number(port):"")+suffix;
  return url.length<=1024 ? url : "";
}

export function contacts(data) {
  const number = (data.phone || "").trim().replace(/[٠-٩۰-۹]/g,d=>String(d.charCodeAt(0)&15))
    .replace(/[\s().-]/g,"").replace(/^00/,"+").replace(/^0(?=[1-9])/,"+962");
  return {
    phone:/^\+[1-9]\d{7,14}$/.test(number) ? number : "",
    whatsappNumber:normalizeWhatsAppNumber(data.whatsappNumber || "") || "",
    website:storeLink(data.website,"website"),
    instagram:storeLink(data.instagram,"instagram"),
    facebook:storeLink(data.facebook,"facebook"),
  };
}
export function storeFields(input) {
  const fields = contacts(input);
  for (const key of Object.keys(fields)) {
    if (input[key]?.trim() && !fields[key]) throw new Error(["phone","whatsappNumber"].includes(key)
      ? "تحقق من رقم الهاتف أو واتساب." : {
        website:"أدخل رابط موقع صالحاً يبدأ بـ http:// أو https://.",
        instagram:"أدخل رابطاً صالحاً من instagram.com.",
        facebook:"أدخل رابطاً صالحاً من facebook.com.",
      }[key]);
  }
  for (const [key,max] of Object.entries({name:100,area:80,address:250,description:500,hours:150})) {
    fields[key] = (input[key] || "").trim();
    if (fields[key].length>max) throw new Error("تجاوز النص الطول المسموح.");
  }
  if (!fields.name || !fields.area || !fields.address) throw new Error("أدخل اسم المتجر والمنطقة والعنوان.");
  const { latitude,longitude } = input.location || {};
  if (!validCoordinates(latitude,longitude)) throw new Error("حدد موقع المتجر على الخريطة.");
  const keys = input.categories;
  if (!Array.isArray(keys) || !keys.length || keys.length!==new Set(keys).size ||
    !keys.every(k=>Object.hasOwn(categories,k))) throw new Error("اختر فئة واحدة على الأقل.");
  if (typeof input.active!=="boolean") throw new Error("اختر حالة النشر.");
  return {...fields,location:{latitude,longitude},categories:keys,active:input.active,
    imageUrl:input.imageUrl || null,imagePublicId:input.imagePublicId || null};
}

// Admin identities live only in the existing protected audit collection.
export async function saveStore(db,adminId,input,previous) {
  const fields = storeFields(input);
  if (!fields.facebook && !previous?.facebook) delete fields.facebook;
  const ref = previous ? doc(db,"petStores",previous.id) : doc(collection(db,"petStores"));
  const audit = doc(collection(db,"moderationAudit"));
  const at = serverTimestamp();
  await runTransaction(db,async tx=>{
    let action = "createStore";
    const changes = {...fields,updatedAt:at,auditId:audit.id};
    if (previous) {
      const old = (await tx.get(ref)).data();
      if (!old || old.auditId!==previous.auditId) throw new Error("تغيّرت بيانات المتجر. أعد فتحه قبل الحفظ.");
      action = old.active===fields.active ? "editStore" : fields.active ? "activateStore" : "deactivateStore";
      tx.update(ref,changes);
    } else {
      tx.set(ref,{...changes,createdAt:at,creationAuditId:audit.id});
    }
    tx.set(audit,{adminId,subjectId:ref.id,targetId:ref.id,action,reason:actions[action]+" · "+fields.name,at});
  });
  return ref.id;
}
