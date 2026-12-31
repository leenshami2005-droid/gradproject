// Standalone Node tool. No mobile credentials or demo dataset.
import { readFile } from "node:fs/promises";
import { compile } from "./impact-source.mjs";
import { publicSummary } from "../src/features/impact/metrics.js";

const host = process.env.FIRESTORE_EMULATOR_HOST;
if (host && !/^127\.0\.0\.1:\d+$/.test(host)) throw Error("Loopback only");
const project = host ? (process.env.IMPACT_EMULATOR_PROJECT || "demo-rifq") : process.env.IMPACT_PROJECT;
if (process.env.FIRESTORE_EMULATOR_HOST && !project.startsWith("demo-")) throw Error("Expected a demo emulator project");
const token = host ? "owner" : process.env.IMPACT_TOKEN;
if (!token || !/^[a-z][a-z0-9-]{4,29}$/.test(project || "")) throw Error("Missing credentials");
const review = JSON.parse(await readFile(process.argv[2], "utf8"));
if (
  !review.sos ||
  ![review.adoptions, review.reunions, review.exclude].every(Array.isArray) ||
  Object.values(review.sos).some((item) => !Array.isArray(item.helpers))
)
  throw Error("Invalid review");
if (review.project !== project) throw Error("Wrong review project");
const root = "projects/" + project + "/databases/(default)/documents";
const base = (host ? "http://" + host : "https://firestore.googleapis.com") + "/v1/" + root;
async function post(path, data) {
  const response = await fetch(base + path, {
    method: "POST",
    headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!response.ok) throw Error("Firestore " + response.status + " " + (await response.text()).slice(0, 250));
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
const writes = [];
function add(path, data, currentDocument) {
  if (path.split("/").length !== 2) throw Error("Unexpected document path");
  const payload = JSON.stringify(data);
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
for (const { id } of await list("impactMembers"))
  if (!members.has(id)) writes.push({ delete: root + "/impactMembers/" + id });
if (writes.length > 500) throw Error("Snapshot exceeds atomic budget");
console.log({ project, readTime, writes: writes.length, events: summary.trend.at(-1)?.[1] ?? 0 });
if (process.argv[3] === "--publish=" + project) await post(":commit", { writes });
else console.log("Dry run");
