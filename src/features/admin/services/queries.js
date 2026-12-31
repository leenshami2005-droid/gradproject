import {completeClinic,completeListing} from "../../veterinarian/utils/clinic.js";
import {completeRescuer,permissions} from "../../rescuer/cases.js";
import { collection, collectionGroup, doc, getCountFromServer, getDocFromServer, getDocsFromServer,
  limit, orderBy, query, startAfter, where, documentId, startAt, endBefore } from "firebase/firestore";
import { activeRestriction } from "./moderation.js";

const pageSize = 10;
const eq = (key, value) => where(key, "==", value);
const read = async (db,...path) => (await getDocFromServer(doc(db,...path))).data();
const count = async source => (await getCountFromServer(source)).data().count;

// Only these two namespaces contain moderation complaints. Dangerous animal
// intake has its own top-level collection and never participates here.
function complaintGroup(db,kind) {
  if (kind !== "communityPosts" && kind !== "sos") throw new Error("نوع الشكوى غير صالح");
  return collectionGroup(db,kind === "sos" ? "flags" : "reports");
}
function pendingComplaints(db,kind) {
  // Group cursors use full path strings. Bound the first path segment so
  // a similarly named child under dangerReports cannot affect totals.
  return count(query(complaintGroup(db,kind),eq("status","pending"),orderBy(documentId()),
    startAt(kind+"/\u0001"),endBefore(kind+"!/_")));
}

export async function dashboard(db) {
  const users = collection(db, "users");
  return Promise.all([
    count(users),
    count(query(users, eq("specialty","veterinarian"), eq("verificationStatus","verified"))),
    count(query(collection(db,"verificationRequests"), eq("status","pending"))),
    pendingComplaints(db,"communityPosts"),
    pendingComplaints(db,"sos"),
    count(query(collection(db,"restrictions"), where("expiresAt",">",new Date()))),
  ]);
}

async function page(source, filters, cursor) {
  const q = query(source, ...filters, ...(cursor ? [startAfter(cursor)] : []), limit(pageSize + 1));
  const result = await getDocsFromServer(q);
  const docs = result.docs.slice(0, pageSize);
  return { rows: docs.map(d => ({ ...d.data(), id: d.id, path: d.ref.path })),
    next: result.size > pageSize ? docs[pageSize - 1] : null };
}

export async function accounts(db, { clinics, rescuers, filter, search, cursor, field }) {
  const key = clinics && field !== "name" ? "clinic.name" : "name";
  const filters = [clinics || rescuers ? eq("specialty",clinics?"veterinarian":"rescuer"):eq("accountType","personal")];
  if ((clinics || rescuers) && ["verified","unverified","pending","rejected","revoked"].includes(filter)) filters.push(eq("verificationStatus", filter));
  if (clinics && filter === "disabled") filters.push(eq("clinicDisabled", true));
  if (search) filters.push(where(key, ">=", search), where(key, "<=", search + "\uf8ff"));
  const result=await page(collection(db,"users"), [...filters,orderBy(key)], cursor);
  const rows=await Promise.all(result.rows.map(async p=>{
    const [membership,restriction,listing,r]=await Promise.all([
      read(db,"administrators",p.id), read(db,"restrictions",p.id),
      clinics && read(db,"publicClinics",p.id),(clinics||rescuers) && read(db,"verificationRequests",p.id)
    ]);
    if(membership?.active) return null;
    const restricted=activeRestriction(restriction);
    const available=completeListing(listing) && !restricted && !p.clinicDisabled && p.verificationStatus==="verified";
    const orphan=(clinics || rescuers) && p.verificationStatus==="pending" && !r;
    const incomplete=orphan || (clinics?!completeClinic(p.verificationStatus==="verified"?p.clinic:r?.clinic || p.clinic):rescuers && !completeRescuer(r));
    const correction=rescuers && p.verificationStatus==="verified" && !permissions(p,r).length;
    const states={orphan,restricted,active:!restricted,available,unavailable:!available,incomplete,correction};
    if(Object.hasOwn(states,filter) && !states[filter]) return null;
    return {...p,clinic:clinics && r?.status==="pending"?r.clinic || p.clinic:p.clinic,orphan,incomplete,restricted,available,correction};
  }));
  return {...result,rows:rows.filter(Boolean)};
}

export async function requests(db,{ filter, cursor }) {
  const result = await page(collection(db,"verificationRequests"), [eq("status",filter),orderBy("updatedAt","desc")],cursor);
  const rows = await Promise.all(result.rows.map(async item => {
    const user = await read(db,"users",item.id);
    return { id:item.id, name:user?.name, clinic:item.specialty==="rescuer"?"منقذ حيوانات":item.clinic?.name || user?.clinic?.name, updatedAt:item.updatedAt };
  }));
  return { ...result, rows };
}

export async function reports(db,{ kind, filter, cursor }) {
  const result = await page(complaintGroup(db,kind),
    [filter === "pending" ? eq("status","pending") : where("status","in",["resolved","dismissed"]),
      orderBy("createdAt","desc")],cursor);
  return {...result, rows:result.rows.filter(item=>{
    const parts=item.path.split("/");
    return parts.length===4 && parts[0]===kind;
  })};
}

export async function history(db,{ id, cursor }) {
  const result=await page(collection(db,"moderationAudit"), [...(id ? [eq("subjectId",id)] : []), orderBy("at","desc")],cursor);
  if(!result.rows.length) return result;
  const ids=[...new Set(result.rows.flatMap(r=>[r.adminId,r.subjectId]))];
  const storeIds=result.rows.filter(r=>r.action.endsWith("Store")).map(r=>r.subjectId);
  const names=async (kind,keys)=>new Map((await getDocsFromServer(query(collection(db,kind),where(documentId(),"in",keys)))).docs.map(d=>[d.id,d.data()]));
  const users=await names("users",ids);
  const stores=storeIds.length?await names("petStores",storeIds):new Map();
  return {...result,rows:result.rows.map(r=>{
    const subject=stores.get(r.subjectId)||users.get(r.subjectId);
    const label=(name,key,fallback)=>name?.trim() && name!==key?name:fallback;
    return {...r,adminName:label(users.get(r.adminId)?.name,r.adminId,"مسؤول رفق"),
      subjectName:label(subject?.name,r.subjectId,"الاسم غير متاح"),specialty:subject?.specialty};
  })};
}

export async function account(db,{ id }) {
  const profile = await read(db,"users",id);
  if (!profile || (await read(db,"administrators",id))?.active) throw new Error("missing profile");
  const vet = profile.specialty === "veterinarian";
  const [restriction, listing, request] = await Promise.all([
    read(db,"restrictions",id), vet && read(db,"publicClinics",id),
    (vet || profile.specialty==="rescuer") && read(db,"verificationRequests",id),
  ]);
  return { profile, restriction, available:completeListing(listing), request };
}

export async function reportDetail(db,{kind, id, reporter}) {
  if (!["communityPosts","sos"].includes(kind)) throw new Error("نوع الشكوى غير صالح");
  const community = kind === "communityPosts";
  const report = await read(db,kind,id,community ? "reports" : "flags",reporter);
  if (!report) throw new Error("missing report");
  const current = await read(db,kind,id);
  const evidence = community && await read(db,"communityEvidence",id,"items",reporter);
  const archived = community && !current && await read(db,"hiddenCommunity",id);
  const content = current || archived?.post;
  const owner = community ? (content || evidence)?.authorId : content?.ownerId;
  const name = content?.authorName || (owner && (await read(db,"users",owner))?.name);
  return { report, content, name, owner, archived, evidence };
}
