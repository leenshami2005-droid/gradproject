import { query, where } from "firebase/firestore";
import { directoryQuery, syncClinic, publicClinic } from "../src/features/appointments/services/directory.js";
import { createBooking, changeBooking, conflict } from "../src/features/appointments/services/bookings.js";
import { dateKey, dayMs, startMillis, weekday } from "../src/features/appointments/utils/schedule.js";
import { submitVerification } from "../src/features/verification/services/submitVerification.js";
import { resolveReport } from "../src/features/sos/services/reliability.js";
import assert from "node:assert/strict";
import { after, test } from "node:test";
import { randomUUID } from "node:crypto";
import { initializeApp, deleteApp } from "firebase/app";
import { connectFirestoreEmulator, getFirestore, doc, setDoc, getDocFromServer, updateDoc,
  serverTimestamp, setLogLevel, GeoPoint, deleteDoc, collection, getDocs, writeBatch } from "firebase/firestore";
import { profileFields } from "../src/features/auth/utils/registration.js";
import { days, services, validateClinic } from "../src/features/veterinarian/utils/clinic.js";

const host = process.env.FIRESTORE_EMULATOR_HOST;
assert.match(host ?? "", /^127\.0\.0\.1:\d+$/, "Only run on the local demo emulator");
setLogLevel("silent");
const apps = [];
after(() => Promise.all(apps.map(app => deleteApp(app))));
const denied = operation => assert.rejects(operation, { code: "permission-denied" });
const location = new GeoPoint(31.95, 35.91);
const clinic = { name: "عيادة", location };

async function register(vet) {
  const uid = randomUUID();
  const email = uid + "@example.com";
  const app = initializeApp({ projectId: "demo-rifq" }, uid);
  apps.push(app);
  const db = getFirestore(app);
  connectFirestoreEmulator(db, "127.0.0.1", Number(host.split(":")[1]), { mockUserToken: { sub: uid, email } });
  const ref = doc(db, "users", uid);
  const profile = profileFields({ uid, email }, { name: "Test", accountType: vet ? "professional" : "personal",
    specialty: vet ? "veterinarian" : null, clinic }, serverTimestamp);
  if (vet) {
    profile.clinic.location = location;
    for (const verificationStatus of ["pending", "verified", "rejected"]) {
      await denied(setDoc(ref, { ...profile, verificationStatus }));
    }
  }
  await setDoc(ref, profile);
  return { uid, db, ref };
}

test("unverified clinic updates persist privately and protected fields cannot change", async () => {
  const vet = await register(true);
  const other = await register(true);
  const personal = await register(false);
  const { data } = validateClinic({ ...clinic, name: "New name", openingTime: "09:30", closingTime: "17:00",
    whatsappNumber: "0791234567", services: [...services, "custom"], workingDays: days });
  const write = (ref, fields) => updateDoc(ref, { ...fields, updatedAt: serverTimestamp() });
  const ref = vet.ref;
  await write(ref, { clinic: { ...data, location } });
  await write(ref, { name: "Updated" });
  const image = { imageUrl: "https://res.cloudinary.com/cavu5idb/image/upload/v1/clinic.jpg", imagePublicId: "clinic" };
  await write(ref, { clinic: { ...data, ...image } });
  await write(ref, { clinic: { ...data, imageUrl: image.imageUrl.replace("clinic.jpg", "second.jpg"), imagePublicId: "second" } });
  await write(ref, { clinic: data });
  const saved = (await getDocFromServer(ref)).data();
  assert.deepEqual(saved.clinic, data);
  assert.equal(saved.verificationStatus, "unverified");
  assert.equal(saved.name, "Updated");
  for (const fields of [{ uid: other.uid }, { accountType: "personal" }, { specialty: "rescuer" },
    { verificationStatus: "verified" }, { clinic: { ...data, unexpected: true } }]) await denied(write(ref, fields));
  for (const patch of [{ workingDays: ["other"] }, { services: [1] }, { openingTime: "24:00" },
    { closingTime: "09:30" }, { location: { latitude: -92, longitude: 34 } }, { whatsappNumber: "123" },
    { ...image, imageUrl: "https://example.com/image.jpg" }]) await denied(write(ref, { clinic: { ...data, ...patch } }));
  const foreign = doc(other.db, "users", vet.uid);
  await denied(getDocFromServer(foreign));
  await denied(write(foreign, { clinic: data }));
  await denied(write(personal.ref, { clinic: data }));
});

test("vet cannot access personal features, but can assist and withdraw on an active SOS", async () => {
  const vet = await register(true);
  const owner = await register(false);
  const id = randomUUID();
  const pet = { ownerId: owner.uid, name: "pet" };
  await setDoc(doc(owner.db, "pets", id), pet);
  await denied(setDoc(doc(vet.db, "pets", id + "v"), { ...pet, ownerId: vet.uid }));
  for (const path of ["pets", "lostFoundReports", "adoptionListings", "adoptionRequests"]) {
    await denied(getDocFromServer(doc(vet.db, path, id)));
  }
  const dose = doc(owner.db, "pets", id, "vaccinations", id);
  await setDoc(dose, { ownerId: owner.uid, vaccineName: "dose", vaccinationDate: new Date(),
    nextVaccinationDate: null, reminderStatus: null, clinicName: "", notes: "",
    createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
  await denied(getDocFromServer(doc(vet.db, dose.path)));
  const report = { status: "active", caseType: "sick", description: "help", createdAt: serverTimestamp(),
    location: { latitude: 31, longitude: 35 }, whatsappNumber: "+962791234567" };
  const ref = doc(vet.db, "sos", id);
  await denied(setDoc(ref, { ...report, ownerId: vet.uid }));
  await setDoc(doc(owner.db, ref.path), { ...report, ownerId: owner.uid });
  assert.equal((await getDocFromServer(ref)).data().status, "active");
  await denied(updateDoc(ref, { status: "in_progress" }));
  const offer = doc(ref, "offers", vet.uid);
  const payload = { helperId: vet.uid, assistanceType: "veterinary", message: "", createdAt: serverTimestamp() };
  const professional = { ...payload, professionalRole: "veterinarian" };
  for (const status of ["unverified", "pending", "rejected"]) {
    await seedStatus(vet.uid, status);
    await denied(setDoc(offer, payload));
    await denied(setDoc(offer, professional));
    await denied(setDoc(offer, { ...payload, assistanceType: "rescue" }));
    await setDoc(offer, { ...professional, assistanceType: "transport" });
    await deleteDoc(offer);
  }
  await seedStatus(vet.uid, "verified");
  await setDoc(offer, professional);
  await denied(setDoc(offer, professional));
  await seedStatus(vet.uid, "rejected");
  assert.equal((await getDocFromServer(offer)).data().assistanceType, "veterinary");
  await deleteDoc(offer);
  const personal = await register(false);
  const generic = doc(personal.db, "sos", id, "offers", personal.uid);
  await denied(setDoc(generic, { ...professional, helperId: personal.uid }));
  await setDoc(generic, { ...payload, helperId: personal.uid });
  await deleteDoc(generic);
});

async function seed(path, fields, mask = "") {
  const response = await fetch("http://" + host + "/v1/projects/demo-rifq/databases/(default)/documents/" + path + mask, {
    method: "PATCH", redirect: "error",
    headers: { Authorization: "Bearer owner", "Content-Type": "application/json" },
    body: JSON.stringify({ fields }),
  });
  assert.equal(response.status, 200);
}
const seedStatus = (uid, status) => seed("users/" + uid,
  { verificationStatus: { stringValue: status } }, "?updateMask.fieldPaths=verificationStatus");

const numbers = { practiceLicenseNumber: "ن-١٢٣", clinicLicenseNumber: "C-012" };

import { moderate } from "../src/features/admin/services/moderation.js";
function reviewer(uid = randomUUID()) {
  const app = initializeApp({ projectId: "demo-rifq" }, randomUUID());
  apps.push(app);
  const db = getFirestore(app);
  connectFirestoreEmulator(db, "127.0.0.1", Number(host.split(":")[1]),
    { mockUserToken: { sub: uid, verificationAdmin: true } });
  return db;
}

function decide(db, uid, status, rejectionReason = null, extra = {}) {
  const batch = writeBatch(db);
  batch.update(doc(db, "users", uid), { verificationStatus: status, updatedAt: serverTimestamp() });
  batch.update(doc(db, "verificationRequests", uid), { status, rejectionReason, updatedAt: serverTimestamp(), ...extra });
  return batch.commit();
}

function rawSubmission(db, uid, fields = {}) {
  const batch = writeBatch(db);
  batch.update(doc(db, "users", uid), { verificationStatus: "pending", updatedAt: serverTimestamp() });
  batch.set(doc(db, "verificationRequests", uid), { ...numbers, ownerId: uid, specialty: "veterinarian",
    status: "pending", rejectionReason: null, submittedAt: serverTimestamp(), updatedAt: serverTimestamp(), ...fields });
  return batch.commit();
}

test("private license requests require paired writes, corrected resubmission and independent review", async () => {
  const { uid, db, ref } = await register(true);
  const other = await register(true);
  const personal = await register(false);
  const adminId = randomUUID();
  const admin = reviewer(adminId);
  const legacy = reviewer();
  await seed("administrators/" + adminId, {active:{booleanValue:true}});
  const request = doc(db, "verificationRequests", uid);
  const read = async ref => (await getDocFromServer(ref)).data();
  await denied(rawSubmission(personal.db, personal.uid));
  await denied(rawSubmission(other.db, uid));
  await denied(updateDoc(ref, { verificationStatus: "pending", updatedAt: serverTimestamp() }));
  await denied(setDoc(request, { ...numbers, ownerId: uid, specialty: "veterinarian",
    status: "pending", rejectionReason: null, submittedAt: serverTimestamp(), updatedAt: serverTimestamp() }));
  for (const fields of [{ practiceLicenseNumber: "" }, { clinicLicenseNumber: " " }, { clinicLicenseNumber: 42 },
    { practiceLicenseNumber: "abc" }, { ownerId: other.uid }, { status: "verified" }, { rejectionReason: "forged" },
    { submittedAt: new Date(1) }, { imageUrl: "https://example.org" }, { specialty: "rescuer" }]) {
    await denied(rawSubmission(db, uid, fields));
  }
  assert.equal((await read(ref)).verificationStatus, "unverified");
  await assert.rejects(submitVerification(db,uid,numbers));
  await updateDoc(ref,{clinic:validateClinic({...clinic,description:"عيادة",address:"عمان",workingDays:days,openingTime:"08:00",closingTime:"16:00",services,whatsappNumber:"0791234567"}).data,updatedAt:serverTimestamp()});
  const attempts = await Promise.allSettled([submitVerification(db, uid, numbers), submitVerification(db, uid, numbers)]);
  assert.equal(attempts.filter(r => r.status === "fulfilled").length, 1, String(attempts[0].reason));
  assert.equal((await read(ref)).verificationStatus, "pending");
  assert.equal((await read(ref)).practiceLicenseNumber, undefined);
  assert.equal((await read(request)).practiceLicenseNumber, numbers.practiceLicenseNumber);
  assert.equal((await read(doc(admin, request.path))).clinicLicenseNumber, numbers.clinicLicenseNumber);
  await denied(getDocFromServer(doc(other.db, request.path)));
  await denied(getDocs(collection(db, "verificationRequests")));
  await denied(deleteDoc(request));
  await denied(rawSubmission(db, uid, { clinicLicenseNumber: "123" }));
  await denied(decide(db, uid, "verified"));
  await denied(decide(reviewer(uid), uid, "verified"));
  await denied(decide(other.db, uid, "rejected", "forged"));
  await denied(decide(admin, uid, "verified", null, { clinicLicenseNumber: "1" }));
  await denied(decide(admin, uid, "rejected", " "));
  await denied(updateDoc(doc(admin, ref.path), { verificationStatus: "verified", updatedAt: serverTimestamp() }));
  await denied(updateDoc(doc(admin, request.path), { status: "verified", updatedAt: serverTimestamp() }));
  await denied(getDocFromServer(doc(legacy, request.path)));
  await denied(decide(legacy, uid, "verified"));
  await denied(decide(legacy, uid, "rejected", "legacy"));
  await denied(decide(admin, uid, "verified"));
  const review = async action => moderate(admin, adminId, {
    action, id:uid, reason:"صحّح رقم العيادة", expected:(await read(ref)).updatedAt,
    submittedAt:(await read(request)).submittedAt,
  });
  await review("reject");
  assert.equal((await read(request)).rejectionReason, "صحّح رقم العيادة");
  await denied(rawSubmission(db, uid));
  await assert.rejects(submitVerification(db, uid, numbers), /unchanged/);
  await submitVerification(db, uid, { ...numbers, clinicLicenseNumber: "C-123" });
  assert.equal((await read(request)).rejectionReason, null);
  await review("approve");
  assert.equal((await read(ref)).verificationStatus, "verified");
  assert.equal((await read(request)).status, "verified");
  await denied(rawSubmission(db, uid));
  await denied(decide(admin, uid, "rejected", "stale"));
  await assert.rejects(submitVerification(db, uid, numbers), /ineligible/);
});

test("vet assistance is confirmable without stars or comments, personal and rescuer offers stay rateable", async () => {
  const owner = await register(false);
  const vet = await register(true);
  const personal = await register(false);
  const rescuer = await register(false);
  await seed(rescuer.ref.path, { accountType: { stringValue: "professional" }, specialty: { stringValue: "rescuer" },
    verificationStatus: { stringValue: "unverified" } },
    "?updateMask.fieldPaths=accountType&updateMask.fieldPaths=specialty&updateMask.fieldPaths=verificationStatus");
  await seedStatus(vet.uid, "verified");
  const id = randomUUID();
  const report = doc(owner.db, "sos", id);
  await setDoc(report, { ownerId: owner.uid, status: "active", caseType: "sick", description: "help",
    createdAt: serverTimestamp(), location: { latitude: 31, longitude: 35 }, whatsappNumber: "+962791234567" });
  const offer = (helper, fields) => setDoc(doc(helper.db, "sos", id, "offers", helper.uid), {
    helperId: helper.uid, assistanceType: "veterinary", message: "", createdAt: serverTimestamp(), ...fields });
  await denied(offer(vet, { personalCoordination: true }));
  await denied(offer(vet, {}));
  await offer(vet, { professionalRole: "veterinarian" });
  await offer(personal, { personalCoordination: true });
  await offer(rescuer, { assistanceType: "rescue" });
  const close = helpers => resolveReport(owner.db, owner.uid, id, helpers);
  await denied(close([{ helperId: vet.uid, stars: 5 }]));
  await denied(close([{ helperId: vet.uid, comment: "private" }]));
  await close([{ helperId: vet.uid, confirmationOnly: true }, { helperId: personal.uid, stars: 4, comment: "thanks" },
    { helperId: rescuer.uid, stars: 5, comment: "great" }]);
  for (const [helper, stars] of [[vet, null], [personal, 4], [rescuer, 5]]) {
    const results = await getDocs(collection(owner.db, "helperStats", helper.uid, "results"));
    assert.equal(results.size, 1);
    assert.equal(results.docs[0].data().stars, stars);
  }
});

test("trusted verification changes allow clinic and name edits without allowing self-approval", async () => {
  const vet = await register(true);
  const { data } = validateClinic(clinic);
  for (const status of ["pending", "verified", "rejected"]) {
    await seedStatus(vet.uid, status);
    await updateDoc(vet.ref, { name: "Test " + status, updatedAt: serverTimestamp() });
    const edit=updateDoc(vet.ref, { clinic: { ...data, name: status }, updatedAt: serverTimestamp() });
    await (status==="rejected"?edit:denied(edit));
    assert.equal((await getDocFromServer(vet.ref)).data().verificationStatus, status);
    await denied(updateDoc(vet.ref, { verificationStatus: status === "pending" ? "verified" : "pending", updatedAt: serverTimestamp() }));
  }
});

const readyClinic = validateClinic({ ...clinic, description:"عيادة",address:"عمان",workingDays: days, openingTime: "10:00",
  closingTime: "12:00", services: ["فحص"], whatsappNumber: "0791234567" }).data;
const input = (timeKey = 600) => ({ dateKey: dateKey(Date.now() + dayMs), timeKey,
  reason: "فحص", notes: "test", phone: "0797654321" });
const appointment = (account, id) => doc(account.db, "veterinaryAppointments", id);
const slot = (account, vet, key) => doc(account.db, "clinicSlots", vet.uid, "slots", key);
const readData = async ref => (await getDocFromServer(ref)).data();
const listing = (account, vet) => doc(account.db, "publicClinics", vet.uid);
async function approveClinic(vet) {
  const adminId = randomUUID();
  await seed("administrators/" + adminId, {active:{booleanValue:true}});
  await submitVerification(vet.db,vet.uid,numbers);
  await moderate(reviewer(adminId),adminId,{
    action:"approve", id:vet.uid, expected:(await readData(vet.ref)).updatedAt,
    submittedAt:(await readData(doc(vet.db,"verificationRequests",vet.uid))).submittedAt,
  });
}

async function practice() {
  const vet = await register(true);
  await syncClinic(vet.db, vet.uid, { clinic: readyClinic });
  await approveClinic(vet);
  await syncClinic(vet.db,vet.uid);
  return vet;
}
const book = (person, vet, form = input()) => createBooking(person.db, person.uid, vet.uid, form);
const move = (actor, id, status) => changeBooking(actor.db, actor.uid, id, status);

test("only verified complete public projections, bound to profile changes, no private fields", async () => {
  const vet = await register(true);
  const owner = await register(false);
  const ref = listing(vet, vet);
  await syncClinic(vet.db, vet.uid, { clinic: readyClinic });
  assert.equal(await readData(ref), undefined);
  const forged = publicClinic({ ...(await readData(vet.ref)), clinicPublicationVersion:2, verificationStatus: "verified" });
  await denied(setDoc(ref, { ...forged, updatedAt: serverTimestamp() }));
  await approveClinic(vet);
  await syncClinic(vet.db, vet.uid);
  const data = await readData(listing(owner, vet));
  assert.equal(data.clinicName, readyClinic.name);
  assert.equal(data.email, undefined);
  await denied(getDocFromServer(doc(owner.db, vet.ref.path)));
  await denied(setDoc(listing(owner, vet), { ...data, updatedAt: serverTimestamp() }));
  for (const extra of [{ email: "bad" }, { clinicLicenseNumber: "secret" }, { clinicName: "fake" }]) {
    await denied(updateDoc(ref, { ...extra, updatedAt: serverTimestamp() }));
  }
  await denied(updateDoc(vet.ref, { name: "stale", updatedAt: serverTimestamp() }));
  await syncClinic(vet.db, vet.uid, { name: "Doctor" });
  assert.equal((await readData(ref)).veterinarianName, "Doctor");
  await denied(syncClinic(vet.db, vet.uid, { clinic: { ...readyClinic, services: [] } }));
  await seedStatus(vet.uid,"revoked");
  await syncClinic(vet.db,vet.uid);
  assert.equal(await readData(ref), undefined);
  await denied(setDoc(ref, { ...data, updatedAt: serverTimestamp() }));
  await assert.rejects(book(owner, vet));
});

test("two customers race, one pending slot, participant access, release and rebook", async () => {
  const vet = await practice();
  const customers = [await register(false), await register(false)];
  const results = await Promise.allSettled(customers.map(c => book(c, vet)));
  const winner = results.findIndex(r => r.status === "fulfilled");
  assert.notEqual(winner, -1, String(results[0].reason));
  assert.equal(results[1-winner].reason.message, conflict);
  const owner = customers[winner], stranger = customers[1-winner], id = results[winner].value;
  const ref = appointment(owner, id);
  const item = await readData(ref);
  assert.equal(item.status, "pending");
  assert.equal(item.petSnapshot, null);
  const lock = slot(owner, vet, item.slotId);
  assert.deepEqual(Object.keys(await readData(lock)).sort(), ["appointmentId", "createdAt", "dateKey", "timeKey"]);
  await denied(getDocFromServer(appointment(stranger, id)));
  await denied(getDocs(collection(owner.db, "veterinaryAppointments")));
  for (const [actor, field] of [[owner, "ownerId"], [vet, "veterinarianId"]]) {
    const q = query(collection(actor.db, "veterinaryAppointments"), where(field, "==", actor.uid));
    assert.equal((await getDocs(q)).size, 1);
  }
  await denied(deleteDoc(ref));
  await denied(deleteDoc(lock));
  await denied(updateDoc(lock, { appointmentId: "bad" }));
  await denied(updateDoc(ref, { status: "cancelled", cancelledAt: serverTimestamp(), updatedAt: serverTimestamp(), cancelledBy: owner.uid }));
  await denied(updateDoc(ref, { status: "accepted", acceptedAt: serverTimestamp(), updatedAt: serverTimestamp() }));
  await denied(updateDoc(appointment(vet, id), { status: "accepted", acceptedAt: serverTimestamp(), updatedAt: serverTimestamp(), notes: "edited" }));
  await denied(updateDoc(appointment(stranger, id), { status: "cancelled" }));
  await move(vet, id, "rejected");
  assert.equal(await readData(lock), undefined);
  const next = await book(stranger, vet);
  await denied(deleteDoc(lock));
  await denied(updateDoc(ref, { status: "pending", updatedAt: serverTimestamp() }));
  await move(stranger, next, "cancelled");
  assert.equal((await readData(appointment(stranger, next))).cancelledBy, stranger.uid);
  const accepted = await book(owner, vet);
  await move(vet, accepted, "accepted");
  await assert.rejects(book(stranger, vet), { message: conflict });
  await denied(updateDoc(appointment(vet, accepted), { status: "completed", completedAt: serverTimestamp(), updatedAt: serverTimestamp() }));
  await move(vet, accepted, "cancelled");
  assert.equal((await readData(lock)), undefined);
});

test("minimal owned pet snapshot survives pet deletion and schedule changes", async () => {
  const vet = await practice();
  const owner = await register(false);
  const petId = randomUUID();
  const pet = doc(owner.db, "pets", petId);
  await setDoc(pet, { ownerId: owner.uid, name: "لوز", species: "قط", health: "secret", imageUrl: null });
  const id = await book(owner, vet, { ...input(630), petId });
  await denied(getDocFromServer(doc(vet.db, pet.path)));
  await denied(getDocFromServer(doc(vet.db, pet.path, "medicalRecords", "private")));
  await deleteDoc(pet);
  await syncClinic(vet.db, vet.uid, { clinic: { ...readyClinic, openingTime: "10:10" } });
  await assert.rejects(book(owner, vet, input(630)), { message: conflict });
  await syncClinic(vet.db, vet.uid, { clinic: { ...readyClinic, openingTime: "11:00" } });
  await assert.rejects(book(owner, vet));
  await move(vet, id, "accepted");
  const item = await readData(appointment(vet, id));
  assert.deepEqual(item.petSnapshot, { name: "لوز", species: "قط", imageUrl: null });
  await denied(syncClinic(vet.db, vet.uid, { clinic: { ...readyClinic, services: [] } }));
  await move(owner, id, "cancelled");
  assert.equal((await readData(appointment(owner, id))).status, "cancelled");
});

test("direct writes require a canonical, future, working slot, eligible participants and owned pet", async () => {
  const vet = await practice();
  const owner = await register(false);
  const other = await register(false);
  const original = await book(owner, vet);
  const template = await readData(appointment(owner, original));
  await move(owner, original, "cancelled");
  const tomorrow = template.dateKey;
  const pet = doc(other.db, "pets", randomUUID());
  const snapshot = { name: "لوز", species: "قط", imageUrl: null };
  await setDoc(pet, { ...snapshot, ownerId: other.uid });
  function attempt(changes = {}, actor = owner, lockChanges = {}, mode = "both") {
    const batch = writeBatch(actor.db);
    const ref = doc(collection(actor.db, "veterinaryAppointments"));
    const { dateKey = tomorrow, timeKey = 600 } = changes;
    const data = { ...template, dateKey, timeKey, ownerId: actor.uid,
      appointmentDateTime: new Date(startMillis(dateKey, timeKey)), slotId: dateKey + "_" + timeKey,
      createdAt: serverTimestamp(), updatedAt: serverTimestamp(), ...changes };
    if (mode !== "slot") batch.set(ref, data);
    if (mode !== "appointment") batch.set(slot(actor, vet, data.slotId), {
      appointmentId: ref.id, dateKey, timeKey, createdAt: serverTimestamp(), ...lockChanges,
    });
    return batch.commit();
  }
  for (const changes of [{ timeKey: 570 }, { timeKey: 615 }, { timeKey: 720 },
    { dateKey: dateKey(Date.now() - dayMs) }, { dateKey: dateKey(Date.now() + 31*dayMs) },
    { slotId: "other" }, { appointmentDateTime: new Date(startMillis(tomorrow, 600)+1) },
    { status: "accepted" }, { ownerId: other.uid }, { notes: "a".repeat(501) }, { clinicName: "fake" },
    { service: "fake" }, { petId: pet.id, petSnapshot: snapshot }, { petSnapshot: snapshot }]) {
    await denied(attempt(changes));
  }
  await denied(attempt({}, await register(true)));
  await denied(attempt({}, owner, { ownerId: owner.uid }));
  await denied(attempt({}, owner, { timeKey: 630 }));
  await denied(attempt({}, owner, {}, "appointment"));
  await denied(attempt({}, owner, {}, "slot"));
  await syncClinic(vet.db, vet.uid, { clinic: { ...readyClinic, workingDays: days.filter(d => d !== weekday(tomorrow)) } });
  await denied(attempt());
  await syncClinic(vet.db, vet.uid, { clinic: readyClinic });
  await seedStatus(vet.uid, "rejected");
  await denied(attempt());
  await seedStatus(vet.uid, "verified");
  await attempt();
});

test("expired requests cannot be accepted, only assigned vet can complete after start, live pet query is scoped", async () => {
  const vet = await practice();
  const owner = await register(false);
  const pet = doc(owner.db, "pets", randomUUID());
  await setDoc(pet, { ownerId: owner.uid, name: "لوز", species: "قط",
    imageUrl: "https://res.cloudinary.com/cavu5idb/image/upload/v1/pet.jpg" });
  const id = await book(owner, vet, { ...input(), petId: pet.id });
  const acceptedForPet = query(collection(owner.db, "veterinaryAppointments"),
    where("ownerId", "==", owner.uid), where("petId", "==", pet.id), where("status", "==", "accepted"));
  assert.equal((await getDocs(acceptedForPet)).size, 0);
  await move(vet, id, "accepted");
  assert.equal((await getDocs(acceptedForPet)).size, 1);
  const expire = key => seed(appointment(owner, key).path, {
    appointmentDateTime: { timestampValue: new Date(Date.now()-60000).toISOString() },
  }, "?updateMask.fieldPaths=appointmentDateTime");
  await expire(id);
  await denied(updateDoc(appointment(owner, id), { status: "completed", completedAt: serverTimestamp(), updatedAt: serverTimestamp() }));
  await move(vet, id, "completed");
  assert.equal((await getDocs(acceptedForPet)).size, 0);
  assert.ok((await readData(appointment(owner, id))).completedAt);
  await denied(updateDoc(appointment(vet, id), { status: "accepted", updatedAt: serverTimestamp() }));
  const pending = await book(owner, vet, input(660));
  await expire(pending);
  await denied(updateDoc(appointment(vet, pending), { status: "accepted", acceptedAt: serverTimestamp(), updatedAt: serverTimestamp() }));
  await move(vet, pending, "rejected");
});

test("full clinic schedule, directory and availability query, cross-slot release and concurrent decisions", async () => {
  const vet = await practice();
  const owner = await register(false);
  const business = { ...readyClinic, services: [...services, "فحص", "خدمة أ", "خدمة ب", "خدمة ج"] };
  await syncClinic(vet.db, vet.uid, { clinic: business });
  const directory = await getDocs(directoryQuery(owner.db));
  assert.ok(directory.docs.some(d => d.id === vet.uid && d.data().services.length === 12));
  const a = await book(owner, vet);
  const b = await book(owner, vet, input(630));
  const day = input().dateKey;
  const locks = query(collection(owner.db, "clinicSlots", vet.uid, "slots"), where("dateKey","==",day));
  assert.equal((await getDocs(locks)).size, 2);
  const wrong = writeBatch(owner.db);
  wrong.update(appointment(owner, a), { status: "cancelled", cancelledBy: owner.uid,
    cancelledAt: serverTimestamp(), updatedAt: serverTimestamp() });
  wrong.delete(slot(owner, vet, day + "_630"));
  await denied(wrong.commit());
  assert.equal((await getDocs(locks)).size, 2);
  const decisions = await Promise.allSettled([move(owner, a, "cancelled"), move(vet, a, "rejected")]);
  assert.equal(decisions.filter(d => d.status === "fulfilled").length, 1);
  const remaining = await getDocs(locks);
  assert.equal(remaining.size, 1);
  assert.equal(remaining.docs[0].data().appointmentId, b);
});
