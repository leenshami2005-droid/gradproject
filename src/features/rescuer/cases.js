import { collection, doc, query, where, runTransaction, serverTimestamp, writeBatch } from "firebase/firestore";
import { normalizeWhatsAppNumber } from "../sos/utils/whatsappNumber.js";

export const skills = {dogs:"الكلاب", cats:"القطط", snakes:"الأفاعي", reptiles:"الزواحف الأخرى", wildlife:"الحيوانات البرية", other:"حيوانات أخرى"};
export const animals = {snakes:"أفعى", dogs:"كلب عدواني", cats:"قط عدواني", wildlife:"حيوان بري", reptiles:"زواحف أخرى", other:"أخرى"};
export const statuses = {active:"متاح", in_progress:"قيد المعالجة", resolved:"مغلق", cancelled:"ملغى", released:"تم التخلي عن المهمة"};
export const outcomes = {safe:"تم التعامل مع الحالة بأمان", referred:"تم تحويل الحالة إلى الجهات المختصة",
  missing:"لم يتم العثور على الحيوان", gone:"زال الخطر قبل الوصول", unable:"تعذر التعامل مع الحالة", falseReport:"بلاغ غير صحيح", other:"أخرى"};

function requireValue(ok, message) {
  if (!ok) throw new Error(message);
}
function phone(value) {
  const number = normalizeWhatsAppNumber(value || "");
  requireValue(number,"أدخل رقم واتساب صالحاً");
  return number;
}
function field(value, limit, label, optional=false) {
  const text = (value || "").trim();
  requireValue((optional || text) && text.length <= limit, label + " · الحد الأقصى " + limit + " حرفاً");
  return text;
}
function professionalFields(data,legacy=false) {
  const { specialties } = data;
  const years = String(data.years??"").replace(/[٠-٩۰-۹]/g,d=>String(d.charCodeAt(0)&15));
  requireValue(/^\d{1,2}$/.test(String(years)), "أدخل سنوات الخبرة من 0 إلى 99");
  requireValue(Array.isArray(specialties) && specialties.length && specialties.every(k => Object.hasOwn(skills,k))
    && new Set(specialties).size === specialties.length, "اختر تخصصاً واحداً على الأقل");
  return { fullName:field(data.fullName,100,"أدخل الاسم الكامل"), phone:phone(data.phone), years:Number(years), specialties,
    organization:field(data.organization,120,"اسم الجمعية",true), experience:field(data.experience,500,"صف خبرتك في الإنقاذ",legacy), evidence:field(data.evidence,250,"معلومات داعمة",true) };
}
export function qualifications(data) { return professionalFields(data); }
export function apply(db,uid,data) {
  const batch = writeBatch(db);
  const updatedAt = serverTimestamp();
  batch.set(doc(db,"verificationRequests",uid),{ ...qualifications(data),ownerId:uid,specialty:"rescuer",
    status:"pending", approved:[], rejectionReason:null, submittedAt:updatedAt, updatedAt });
  batch.set(doc(db,"badgeBlocks",uid),{blocked:true});
  batch.update(doc(db,"users",uid),{verificationStatus:"pending",updatedAt});
  return batch.commit();
}

// Keep street-level geocoding in the private document, even when the city is missing.
export function dangerLocation(location, geocode) {
  const area = [geocode?.city, geocode?.region].map(v=>v?.trim())
    .find(v=>v && v.length<=60 && !/[0-9٠-٩۰-۹]/.test(v));
  const address = geocode?.formattedAddress?.trim() ||
    [...new Set([geocode?.street,geocode?.name,geocode?.district,geocode?.city,geocode?.region]
      .map(v=>v?.trim()).filter(Boolean))].join("، ");
  return {location,area:area || "الموقع محدد على الخريطة",address:address.slice(0,300)};
}

export function reportFields(data) {
  const {category,location} = data;
  requireValue(Object.hasOwn(animals,category),"اختر نوع الحيوان");
  requireValue(Number.isFinite(location?.latitude) && Math.abs(location.latitude)<=90 &&
    Number.isFinite(location.longitude) && Math.abs(location.longitude)<=180,"اختر الموقع على الخريطة");
  const description = field(data.description,250,"أدخل وصفاً مختصراً");
  const area = field(data.area || "الموقع محدد على الخريطة",60,"المنطقة التقريبية");
  requireValue(!/[0-9٠-٩۰-۹]/.test(description+area),"اترك الأرقام والعنوان الدقيق خارج الوصف والمنطقة");
  return { summary:{category,description,area,latCell:Math.floor(location.latitude*50),lngCell:Math.floor(location.longitude*50)},
    details:{latitude:location.latitude,longitude:location.longitude,address:field(data.address || "الموقع محدد على الخريطة",300,"العنوان"),phone:phone(data.phone)} };
}

export async function publishDanger(db,ownerId,data,image={}) {
  const {summary,details} = reportFields(data);
  const ref = doc(collection(db,"dangerReports"));
  const batch = writeBatch(db);
  batch.set(ref,{ ...summary, ownerId, status:"active", hidden:false, createdAt:serverTimestamp(),
    assignedId:null, assignmentId:null, firstAcceptedAt:null });
  batch.set(doc(ref,"private","details"),{...details,imageUrl:image?.imageUrl??null,imagePublicId:image?.imagePublicId??null});
  await batch.commit();
  return ref.id;
}
export function available(db,approved) {
  return query(collection(db,"dangerReports"),where("category","in",approved),where("status","==","active"),where("hidden","==",false));
}
export function accept(db,uid,id) {
  const report = doc(db,"dangerReports",id);
  const job = doc(collection(db,"dangerAssignments"));
  return runTransaction(db,async tx=>{
    const r = (await tx.get(report)).data();
    requireValue(r?.status==="active" && !r.hidden && r.ownerId!==uid,"لم يعد البلاغ متاحاً");
    const p = (await tx.get(doc(db,"verificationRequests",uid))).data();
    requireValue(p?.status==="verified" && p.approved?.includes(r.category) && p.specialties?.includes(r.category),"التخصص غير معتمد");
    const acceptedAt = serverTimestamp();
    tx.update(report,{status:"in_progress",assignedId:uid,assignmentId:job.id,firstAcceptedAt:r.firstAcceptedAt??acceptedAt});
    tx.set(job,{reportId:id,category:r.category,rescuerId:uid,acceptedAt,status:"in_progress",
      fullName:p.fullName,organization:p.organization,phone:p.phone,years:p.years});
    return job.id;
  });
}
export function result(outcome,notes) {
  requireValue(Object.hasOwn(outcomes,outcome),"اختر نتيجة الحالة");
  return {outcome,notes:field(notes,500,"ملاحظات",true),successful:outcome==="safe",referred:outcome==="referred"};
}
export const released = {status:"active",assignedId:null,assignmentId:null};
export function finish(db,job,{reason,outcome,notes}) {
  const batch = writeBatch(db);
  const release = reason!==undefined;
  const status = release ? "released" : "resolved";
  batch.update(doc(db,"dangerAssignments",job.id),{status,endedAt:serverTimestamp(),
    ...(release ? {reason:field(reason,500,"أدخل سبب التخلي")} : result(outcome,notes))});
  batch.update(doc(db,"dangerReports",job.reportId),release ? released : {status,outcome});
  return batch.commit();
}
export function cancel(db,id) {
  const batch = writeBatch(db);
  batch.update(doc(db,"dangerReports",id),{status:"cancelled",cancelledAt:serverTimestamp()});
  return batch.commit();
}

export function completeRescuer(r) {
  // Historical decisions predate the narrative field. Never copy evidence into experience.
  const legacy=r?.status==="verified" && !Object.hasOwn(r,"experience") && typeof r.evidence==="string" && !!r.evidence.trim();
  try {return !!professionalFields(r,legacy);} catch {return false;}
}
export function permissions(profile,r) {
  if(profile?.verificationStatus!=="verified" || r?.status!=="verified") return [];
  return (Array.isArray(r.approved) ? r.approved : []).filter(k=>Object.hasOwn(skills,k) && r.specialties?.includes(k));
}
