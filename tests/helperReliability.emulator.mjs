// Run only against the loopback emulator with docs/firestore.rules loaded.
import assert from "node:assert/strict";
import { after, test } from "node:test";
import { randomUUID } from "node:crypto";
import { initializeApp, deleteApp } from "firebase/app";
import {
  connectFirestoreEmulator, getFirestore, doc, setDoc, getDocFromServer, deleteDoc,
  updateDoc, writeBatch, collection, query, where, getDocsFromServer, serverTimestamp, setLogLevel,
} from "firebase/firestore";
import { watchHelperStats, resolveReport, submitFlag, withdrawAssistance } from "../src/features/sos/services/reliability.js";

function readHelperStats(database, uid) {
  return new Promise((resolve, reject) => {
    const stop = watchHelperStats(database, uid, data => {
      stop();
      resolve(data);
    }, error => {
      stop();
      reject(error);
    });
  });
}

const host = process.env.FIRESTORE_EMULATOR_HOST;
assert.match(host ?? "", /^127\.0\.0\.1:\d+$/, "Set FIRESTORE_EMULATOR_HOST to the local demo emulator");
setLogLevel("silent");
const run = randomUUID().slice(0, 8);
const clients = new Map();
function client(uid, session = uid) {
  if (!clients.has(session)) {
    const app = initializeApp({ projectId: "demo-rifq" }, session ?? "anonymous");
    const db = getFirestore(app);
    connectFirestoreEmulator(db, "127.0.0.1", Number(host.split(":")[1]),
      uid ? { mockUserToken: { sub: uid, email: uid + "@example.com" } } : {});
    clients.set(session, db);
  }
  return clients.get(session);
}
after(() => Promise.all([...clients.values()].map(db => deleteApp(db.app))));
const owner = "owner-" + run;
const db = client(owner);
const denied = promise => assert.rejects(promise, { code: "permission-denied" });
// The report owner must have completed registration to create personal SOS reports.
await setDoc(doc(db, "users", owner), {
  uid: owner, email: owner + "@example.com", name: "Owner", accountType: "personal",
  specialty: null, verificationStatus: "not_required", createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
});
const report = id => doc(db, "sos", id);
async function fixture(name, size = 2, rescuer = false) {
  const id = run + "-" + name;
  await setDoc(report(id), {
    ownerId: owner, status: "active", createdAt: serverTimestamp(), caseType: "sick",
    description: "Example", location: { latitude: 1, longitude: 2 }, whatsappNumber: "+962791234567",
  });
  const helpers = Array.from({ length: size }, (_, i) => id + "-" + i);
  await Promise.all(helpers.map(uid => setDoc(doc(client(uid), "users", uid), {
    uid, email: uid + "@example.com", name: "Helper",
    accountType: rescuer ? "professional" : "personal", specialty: rescuer ? "rescuer" : null,
    verificationStatus: rescuer ? "unverified" : "not_required", createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
  })));
  if (!rescuer) await Promise.all(helpers.map(uid => setDoc(doc(client(uid), "sos", id, "offers", uid), {
    helperId: uid, ratingEligible: true, assistanceType: "rescue", message: "", createdAt: serverTimestamp(),
  })));
  return { id, helpers };
}

test("atomic batches confirm rated and unrated offers, keeping comments private", async () => {
  const { id, helpers: [a, b] } = await fixture("mixed");
  await resolveReport(db, owner, id, [{ helperId: a, stars: 5, comment: "Thanks" }, { helperId: b }]);
  assert.equal((await getDocFromServer(report(id))).data().status, "resolved");
  const stats = await readHelperStats(client(b), a);
  assert.equal(stats.average, 5);
  assert.equal(stats.ratingCount, 1);
  assert.equal(stats.completedCount, 1);
  const other = await readHelperStats(db, b);
  assert.equal(other.completedCount, 1);
  assert.equal(other.ratingCount, 0);
  assert.equal(other.average, null);
});

// Send raw batches to exercise server rules independently of client validation.
function closureBatch(database, id, entries, key = doc(collection(database, "sosClosures")).id) {
  const batch = writeBatch(database);
  batch.update(doc(database, "sos", id), { status: "resolved", resolvedAt: serverTimestamp() });
  batch.set(doc(database, "sos", id, "closure", "receipt"), { key });
  batch.set(doc(database, "sosClosures", key), { reportId: id, ownerId: owner });
  for (const { uid, result = { stars: 3, rated: 1 }, comment } of entries) {
    batch.set(doc(database, "helperStats", uid, "results", key), result);
    if (comment) batch.set(doc(database, "sosClosures", key, "comments", uid), { comment });
  }
  return { batch, key };
}

test("owner, helper, outsiders and guests cannot forge, replay or change results", async () => {
  const { id, helpers: [a, b] } = await fixture("permissions");
  for (const actor of [a, null, "outsider"]) {
    await denied(closureBatch(client(actor), id, [{ uid: b }]).batch.commit());
  }
  for (const uid of [owner, "no-offer"]) {
    await denied(closureBatch(db, id, [{ uid: a }, { uid }]).batch.commit());
  }
  for (const result of [
    { stars: 6, rated: 1 }, { stars: 0, rated: 1 }, { stars: 2.5, rated: 1 },
    { stars: 3, rated: 0 }, { stars: null, rated: 1 }, { stars: 2, rated: 1, comment: "private" },
  ]) await denied(closureBatch(db, id, [{ uid: a, result }]).batch.commit());
  await denied(closureBatch(db, id, [{ uid: a, comment: "x".repeat(501) }]).batch.commit());
  assert.equal((await getDocFromServer(report(id))).data().status, "active");
  assert.equal((await readHelperStats(db, a)).completedCount, 0);
  const { batch, key } = closureBatch(db, id, [{ uid: a, comment: "private" }]);
  await batch.commit();
  for (const actor of [owner, a, b, null]) {
    const user = client(actor);
    const result = doc(user, "helperStats", a, "results", key);
    await denied(setDoc(doc(user, "helperStats", a), { ratingSum: 99 }));
    await denied(updateDoc(result, { stars: 5 }));
    await denied(deleteDoc(result));
    await denied(setDoc(doc(user, "helperStats", b, "results", key), { stars: 4, rated: 1 }));
    await denied(getDocFromServer(doc(user, "sosClosures", key)));
    await denied(getDocFromServer(doc(user, "sosClosures", key, "comments", a)));
    await denied(getDocFromServer(doc(user, "sos", id, "closure", "receipt")));
  }
  await denied(readHelperStats(client(null), a));
  await denied(closureBatch(db, id, [{ uid: a }]).batch.commit());
  assert.deepEqual((await getDocFromServer(doc(db, "helperStats", a, "results", key))).data(),
    { stars: 3, rated: 1 });
});

test("an unpaired or cross-linked closure cannot authorize assistance", async () => {
  const { id, helpers: [a] } = await fixture("unpaired");
  const source = doc(collection(db, "sosClosures"));
  const link = doc(report(id), "closure", "receipt");
  await denied(setDoc(source, { ownerId: owner, reportId: id }));
  await denied(setDoc(link, { key: source.id }));
  await denied(setDoc(doc(db, "helperStats", a, "results", source.id), { stars: 4, rated: 1 }));
  const another = await fixture("cross-link");
  const mismatched = writeBatch(db);
  mismatched.update(report(id), { status: "resolved", resolvedAt: serverTimestamp() });
  mismatched.set(link, { key: source.id });
  mismatched.set(source, { ownerId: owner, reportId: another.id });
  await denied(mismatched.commit());
  assert.equal((await getDocFromServer(report(id))).data().status, "active");
  await updateDoc(report(id), { status: "in_progress" });
  await denied(resolveReport(client(a), a, id));
  await resolveReport(db, owner, id);
  await denied(resolveReport(db, owner, id));
  assert.equal((await readHelperStats(db, a)).completedCount, 0);
  assert.equal((await getDocFromServer(report(id))).data().status, "resolved");
  await denied(closureBatch(db, id, [{ uid: a }]).batch.commit());
});

test("concurrent closures have one winner and a withdrawn offer aborts every write", async () => {
  const { id, helpers: [a, b] } = await fixture("race");
  await deleteDoc(doc(client(b), "sos", id, "offers", b));
  await denied(resolveReport(db, owner, id, [{ helperId: a, stars: 2 }, { helperId: b }]));
  assert.equal((await getDocFromServer(report(id))).data().status, "active");
  assert.equal((await readHelperStats(db, a)).completedCount, 0);
  const attempts = await Promise.allSettled([1, 5].map(stars =>
    resolveReport(client(owner, "owner-device-" + stars), owner, id, [{ helperId: a, stars }])));
  assert.equal(attempts.filter(item => item.status === "fulfilled").length, 1);
  const stats = await readHelperStats(db, a);
  assert.equal(stats.ratingCount, 1);
  assert.equal(stats.completedCount, 1);
  assert.ok([1, 5].includes(stats.average));
});

test("duplicate flags race safely and keep explanations private with no penalties", async () => {
  const { id, helpers: [a, b] } = await fixture("flags");
  const own = client(a);
  const flag = database => doc(database, "sos", id, "flags", a);
  const good = { status: "pending", reason: "abuse", explanation: "private", createdAt: serverTimestamp() };
  for (const actor of [owner, b, null, "stranger"]) await denied(setDoc(flag(client(actor)), good));
  await denied(setDoc(doc(db, "sos", id, "flags", owner), good));
  await denied(setDoc(doc(client("stranger"), "sos", id, "flags", "stranger"), good));
  for (const invalid of [{ reason: "bogus" }, { status: "approved" }, { explanation: "x".repeat(501) }, { penalty: 1 }]) {
    await denied(setDoc(flag(own), { ...good, ...invalid }));
  }
  const attempts = await Promise.allSettled([1, 2].map(device =>
    submitFlag(client(a, "helper-device-" + device), a, id, "abuse", "private")));
  assert.equal(attempts.filter(item => item.status === "fulfilled").length, 1);
  assert.equal(attempts.find(item => item.status === "rejected").reason.code, "permission-denied");
  const saved = (await getDocFromServer(flag(own))).data();
  assert.equal(saved.status, "pending");
  assert.equal(saved.explanation, "private");
  await denied(setDoc(flag(own), good));
  await denied(deleteDoc(flag(own)));
  for (const actor of [owner, b, null]) await denied(getDocFromServer(flag(client(actor))));
  await denied(getDocsFromServer(collection(db, "sos", id, "flags")));
  assert.equal((await getDocFromServer(report(id))).data().status, "active");
  assert.equal((await readHelperStats(db, a)).completedCount, 0);
  await resolveReport(db, owner, id);
  await submitFlag(client(b), b, id, "incorrect_location");
});

test("batch limits: 20 uncached rule accesses succeed and oversize client requests fail atomically", async () => {
  const { id, helpers } = await fixture("budget", 6);
  const entries = helpers.map((helperId, i) => ({ helperId, stars: 1, comment: i < 2 ? "thanks" : "" }));
  await assert.rejects(resolveReport(db, owner, id, entries), /Invalid assistance/);
  assert.equal((await getDocFromServer(report(id))).data().status, "active");
  await resolveReport(db, owner, id, entries.slice(0, 4));
  for (const uid of helpers.slice(0, 4)) assert.equal((await readHelperStats(db, uid)).completedCount, 1);
});

test("one rated and one unrated confirmation across reports give one rating and two completions", async () => {
  const { id, helpers: [a] } = await fixture("history", 1);
  await resolveReport(db, owner, id, [{ helperId: a, stars: 4 }]);
  const other = await fixture("another", 0);
  await setDoc(doc(client(a), "sos", other.id, "offers", a), {
    helperId: a, assistanceType: "transport", message: "", createdAt: serverTimestamp(),
  });
  await resolveReport(db, owner, other.id, [{ helperId: a }]);
  const stats = await readHelperStats(client(a), a);
  assert.equal(stats.ratingCount, 1);
  assert.equal(stats.average, 4);
  assert.equal(stats.completedCount, 2);
});

test("raw requests exceeding 20 distinct offer lookups cannot partially commit", async () => {
  const { id, helpers } = await fixture("over-limit", 21);
  await denied(closureBatch(db, id, helpers.map(uid => ({ uid }))).batch.commit());
  assert.equal((await getDocFromServer(report(id))).data().status, "active");
  assert.equal((await readHelperStats(db, helpers[0])).completedCount, 0);
});

test("rating, comment and flag records are immutable, including after soft deletion", async () => {
  const { id, helpers: [a] } = await fixture("immutable", 1);
  const own = client(a);
  await submitFlag(own, a, id, "false_report");
  const { batch, key } = closureBatch(db, id, [{ uid: a, comment: "private" }]);
  await batch.commit();
  const note = doc(db, "sosClosures", key, "comments", a);
  await denied(updateDoc(note, { comment: "overwrite" }));
  await denied(deleteDoc(note));
  await denied(setDoc(doc(db, "sosClosures", key, "comments", owner), { comment: "fake" }));
  await denied(updateDoc(doc(own, "sos", id, "flags", a), { status: "approved" }));
  await updateDoc(report(id), { status: "deleted", deletedAt: serverTimestamp() });
  await denied(getDocFromServer(doc(own, "sos", id, "flags", a)));
  await denied(closureBatch(db, id, [{ uid: a }]).batch.commit());
  assert.equal((await readHelperStats(own, a)).completedCount, 1);
});

test("a helper cannot withdraw an offer in the same batch as a flag", async () => {
  const { id, helpers: [a] } = await fixture("flag-withdrawal", 1);
  const own = client(a);
  const tx = writeBatch(own);
  tx.delete(doc(own, "sos", id, "offers", a));
  tx.set(doc(own, "sos", id, "flags", a), {
    status: "pending", reason: "other", explanation: "", createdAt: serverTimestamp(),
  });
  await denied(tx.commit());
  assert.equal((await getDocFromServer(doc(own, "sos", id, "offers", a))).exists(), true);
  assert.equal((await getDocFromServer(doc(own, "sos", id, "flags", a))).exists(), false);
});

test("concurrent withdrawal and confirmation cannot both commit", async () => {
  const { id, helpers: [a] } = await fixture("withdraw-race", 1);
  const offer = doc(client(a), "sos", id, "offers", a);
  const [closure, withdrawal] = await Promise.allSettled([
    resolveReport(db, owner, id, [{ helperId: a, stars: 5 }]),
    deleteDoc(offer),
  ]);
  const closed = closure.status === "fulfilled";
  assert.equal(withdrawal.status === "fulfilled", !closed);
  assert.equal((await getDocFromServer(offer)).exists(), closed);
  assert.equal((await getDocFromServer(report(id))).data().status, closed ? "resolved" : "active");
  assert.equal((await readHelperStats(db, a)).completedCount, closed ? 1 : 0);
});

test("different helpers can flag once each and every supported reason stays pending", async () => {
  const reasons = ["false_report", "incorrect_location", "misleading_information", "abuse", "other"];
  const { id, helpers } = await fixture("reasons", reasons.length);
  await Promise.all(helpers.map(async (uid, i) => {
    const own = client(uid);
    await submitFlag(own, uid, id, reasons[i]);
    const flag = (await getDocFromServer(doc(own, "sos", id, "flags", uid))).data();
    assert.equal(flag.reason, reasons[i]);
    assert.equal(flag.status, "pending");
    assert.equal(flag.explanation, "");
  }));
  assert.equal((await getDocFromServer(report(id))).data().status, "active");
});

test("owner feed, owner offer list, helper reads and live Account statistics across closure", async () => {
  const { id, helpers: [a, b] } = await fixture("live");
  const own = client(a);
  const mine = database => query(collection(database, "sos"), where("ownerId", "==", owner),
    where("status", "in", ["active", "in_progress", "resolved"]));
  const offers = database => collection(database, "sos", id, "offers");
  assert.equal((await getDocsFromServer(offers(db))).size, 2);
  await denied(getDocsFromServer(offers(own)));
  assert.ok((await getDocFromServer(doc(offers(own), a))).exists());
  await denied(getDocFromServer(doc(offers(own), b)));
  assert.ok((await getDocsFromServer(mine(db))).docs.some(item => item.id === id));
  const home = query(collection(own, "sos"), where("status", "in", ["active", "in_progress"]));
  assert.ok((await getDocsFromServer(home)).docs.some(item => item.id === id));
  const initial = Promise.withResolvers();
  const rated = Promise.withResolvers();
  const stop = watchHelperStats(own, a, stats => {
    if (stats.completedCount) rated.resolve(stats);
    else initial.resolve(stats);
  }, error => { throw error; });
  try {
    assert.equal((await initial.promise).label, "لا توجد تقييمات بعد");
    await resolveReport(db, owner, id, [{ helperId: a, stars: 5 }, { helperId: b }]);
    const stats = await rated.promise;
    assert.equal(stats.average, 5);
    assert.equal(stats.ratingCount, 1);
    assert.deepEqual(await readHelperStats(db, a), stats);
    assert.equal((await readHelperStats(client(b), b)).label, "لا توجد تقييمات بعد");
    assert.ok((await getDocsFromServer(mine(db))).docs.some(item => item.id === id && item.data().status === "resolved"));
    assert.equal((await getDocsFromServer(offers(db))).size, 2);
    await denied(getDocsFromServer(mine(own)));
  } finally {
    stop();
  }
});

test("SOS transaction race keeps selection, rating, vote and professional history atomic", async () => {
  const rounds = Number(process.env.RIFQ_SOS_RACE_ROUNDS || 8);
  assert.ok(Number.isInteger(rounds) && rounds >= 8);
  let closures = 0;
  for (let i = 0; i < rounds; i++) {
    const { id, helpers: [a] } = await fixture("tx-race-" + i, 1, true);
    const own = client(a);
    const offer = doc(own, "sos", id, "offers", a);
    const pointer = doc(own, "users", a, "assistance", id);
    const batch = writeBatch(own);
    batch.set(offer, { helperId: a, identityVersion: 2, helperName: "Helper",
      assistanceType: "rescue", ratingEligible: true, message: "", createdAt: serverTimestamp() });
    batch.set(pointer, { createdAt: serverTimestamp() });
    await batch.commit();
    const close = () => resolveReport(db, owner, id, [{ helperId: a, stars: 5, comment: "Thanks" }], "rescued");
    const withdraw = () => withdrawAssistance(own, a, id);
    const first = i % 2 ? close : withdraw;
    const second = i % 2 ? withdraw : close;
    const results = await Promise.allSettled([first(), second()]);
    const closed = results[i % 2 ? 0 : 1].status === "fulfilled";
    closures += Number(closed);
    const state = (await getDocFromServer(report(id))).data();
    const stats = await readHelperStats(db, a);
    const votes = await getDocsFromServer(query(collection(own, "sosVotes"), where("peerId", "==", a)));
    assert.equal(results.filter(r => r.status === "fulfilled").length, 1,
      JSON.stringify({ round:i, status:state.status, errors:results.map(r=>r.reason?.message) }));
    assert.equal(state.status, closed ? "resolved" : "active");
    assert.equal((await getDocFromServer(offer)).exists(), closed);
    assert.equal((await getDocFromServer(pointer)).exists(), closed);
    assert.equal(stats.completedCount, Number(closed));
    assert.equal(stats.ratingCount, Number(closed));
    assert.equal(votes.size, Number(closed));
    if (closed) {
      assert.equal(stats.average, 5);
      const vote = votes.docs[0].data();
      assert.equal(vote.reportId, id);
      assert.equal(vote.ownerYes, true);
      assert.equal(vote.peerYes, undefined);
    }
  }
  console.log("SOS race winners", {closures, withdrawals: rounds-closures});
});
