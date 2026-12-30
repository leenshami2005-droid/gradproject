import { accessToken } from "./token.mjs";
import { compile } from "./impact-source.mjs";
import { publicSummary, parseImpact } from "./metrics.mjs";

const project = "rifq-app-2026";
const token = await accessToken();
const root = "projects/" + project + "/databases/(default)/documents";
const base = "https://firestore.googleapis.com" + "/v1/" + root;
async function post(path, data) {
  const response = await fetch(base + path, {
    method: "POST",
    headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!response.ok) throw Error("Firestore " + response.status + " " + path.split(":").at(-1));
  return response.json();
}
function unpack(doc) {
  const data = {};
  for (const [key, v] of Object.entries(doc.fields || {})) {
    data[key] = v.timestampValue ? Date.parse(v.timestampValue) : (v.stringValue ?? v.booleanValue);
  }
  return { ...data, id: doc.name.split("/").at(-1) };
}
const [prior] = await post(":batchGet", { documents: [root + "/impact/public"] });
const readTime = prior.readTime;
if (!readTime) throw Error("Missing snapshot time");
async function list(collectionId, parent = "") {
  const docs = [];
  let startAt;
  while (true) {
    const response = await post(parent + ":runQuery", {
      readTime,
      structuredQuery: {
        from: [{ collectionId }],
        orderBy: [{ field: { fieldPath: "__name__" }, direction: "ASCENDING" }],
        limit: 100,
        startAt,
      },
    });
    const page = response.filter((item) => item.document).map((item) => item.document);
    docs.push(...page.map(unpack));
    if (page.length < 100) return docs;
    startAt = { values: [{ referenceValue: page.at(-1).name }], before: false };
  }
}
// Only trusted server attestations may supplement verifiable in-app outcomes.
 // Neither owner selections nor applicant requests prove a handover.
const [attestation] = await post(":batchGet", {
  readTime, documents: [root + "/impactVerifications/current"],
});
const review = attestation.found
  ? JSON.parse(attestation.found.fields.payload.stringValue)
  : { sos: {}, adoptions: [], reunions: [], exclude: [] };
if (!review.sos || ![review.adoptions, review.reunions, review.exclude].every(Array.isArray)
    || !Object.values(review.sos).every(v => Array.isArray(v.helpers)))
  throw Error("Invalid verification data");
const source = {};
for (const name of [
  "sos",
  "adoptionRequests",
  "adoptionListings",
  "veterinaryAppointments",
  "lostFoundReports",
])
  source[name] = await list(name);
const closures = new Map((await list("sosClosures")).map((c) => [c.reportId, c]));
for (const r of source.sos) {
  r.offers = await list("offers", "/sos/" + encodeURIComponent(r.id));
  const c = closures.get(r.id);
  if (!c || c.ownerId !== r.ownerId) continue;
  for (const o of r.offers) {
    const [result] = await post(":batchGet", {
      readTime,
      documents: [root + "/helperStats/" + o.id + "/results/" + c.id],
    });
    o.confirmed = !!result.found;
  }
}
const { rows, members } = compile(source, review);
const summary = publicSummary(rows);
// Explicit zero totals for actual participants and revoked credits.
const participants = new Set((await list("impactMembers")).map(v => v.id));
for (const r of source.sos) for (const offer of r.offers)
  if (offer.helperId === offer.id && r.ownerId !== offer.id) participants.add(offer.id);
for (const a of source.adoptionRequests) {
  participants.add(a.ownerId);
  participants.add(a.applicantId);
}
for (const r of source.lostFoundReports) participants.add(r.ownerId);
for (const uid of participants)
  if (typeof uid === "string" && uid && !uid.includes("/") && !members.has(uid))
    members.set(uid, { cases: 0, rescues: 0, adoptions: 0, reunions: 0 });
const writes = [];
function add(path, data, currentDocument) {
  if (path.split("/").length !== 2) throw Error("Unexpected document path");
  const payload = JSON.stringify(data);
  parseImpact(path, payload);
  if (Buffer.byteLength(payload) > 900000) throw Error("Snapshot too large");
  writes.push({
    update: {
      name: root + "/" + path,
      fields: { payload: { stringValue: payload }, asOf: { timestampValue: readTime } },
    },
    currentDocument,
  });
}
add("impact/public", summary, prior.found ? { updateTime: prior.found.updateTime } : { exists: false });
add("impact/admin", rows);
for (const [uid, data] of members) add("impactMembers/" + uid, data);
if (writes.length > 500) throw Error("Snapshot exceeds atomic budget");
const { commitTime } = await post(":commit", { writes });
// Check the exact committed version without exposing private data in public logs.
const expected = new Map(writes.map(({ update }) => [update.name, update.fields.payload.stringValue]));
const stored = await post(":batchGet", { readTime: commitTime, documents: [...expected.keys()] });
for (const { found } of stored) {
  if (!found || !expected.has(found.name) ||
      found.fields.payload.stringValue !== expected.get(found.name) ||
      Date.parse(found.fields.asOf.timestampValue) !== Date.parse(readTime))
    throw Error("Impact document verification failed");
  expected.delete(found.name);
}
if (expected.size) throw Error("Missing impact documents");
console.log("Verified public, admin and participant snapshots");
