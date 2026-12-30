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

export async function accounts(db, { clinics, filter, search, cursor, field }) {
  const key = clinics && field !== "name" ? "clinic.name" : "name";
  const filters = [];
  if (clinics) filters.push(eq("specialty", "veterinarian"));
  if (["personal","professional"].includes(filter)) filters.push(eq("accountType", filter));
  if (["verified","unverified","pending","rejected","revoked"].includes(filter)) filters.push(eq("verificationStatus", filter));
  if (filter === "disabled") filters.push(eq("clinicDisabled", true));
  if (search) filters.push(where(key, ">=", search), where(key, "<=", search + "\uf8ff"));
  filters.push(orderBy(key));
  const restricted = filter === "restricted" && !search;
  const result = restricted
    ? await page(collection(db,"restrictions"), [where("expiresAt",">",new Date())],cursor)
    : await page(collection(db,"users"), filters, cursor);
  const rows = await Promise.all(result.rows.map(async item => {
    const profile = restricted ? await read(db,"users",item.id) : item;
    const restriction = restricted ? item : await read(db,"restrictions",item.id);
    const available = clinics && !!(await read(db,"publicClinics",item.id));
    return { ...profile, id:item.id, restricted:activeRestriction(restriction), available };
  }));
  return { ...result, rows: rows.filter(r => filter === "restricted" ? r.restricted :
    filter === "available" ? r.available : filter === "unavailable" ? !r.available : true) };
}

export async function requests(db,{ filter, cursor }) {
  const result = await page(collection(db,"verificationRequests"), [eq("status",filter),orderBy("updatedAt","desc")],cursor);
  const rows = await Promise.all(result.rows.map(async item => {
    const user = await read(db,"users",item.id);
    return { id:item.id, name:user?.name, clinic:item.specialty==="rescuer"?"منقذ حيوانات":user?.clinic?.name, updatedAt:item.updatedAt };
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

export function history(db,{ id, cursor }) {
  return page(collection(db,"moderationAudit"), [...(id ? [eq("subjectId",id)] : []), orderBy("at","desc")],cursor);
}

export async function account(db,{ id, review }) {
  const profile = await read(db,"users",id);
  if (!profile) throw new Error("missing profile");
  const vet = profile.specialty === "veterinarian";
  const [restriction, listing, request] = await Promise.all([
    read(db,"restrictions",id), vet && read(db,"publicClinics",id),
    review && (vet || profile.specialty==="rescuer") && read(db,"verificationRequests",id),
  ]);
  return { profile, restriction, available:!!listing, request };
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
