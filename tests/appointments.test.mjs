import test from "node:test";
import assert from "node:assert/strict";
import { calendar, calendarDay, monthGrid, clinicAddress, dateKey, dayMs, filterClinics, groupBookings, isOpen,
  petTasks, slotId, slots, startMillis, timeLabel, transitions, weekday } from "../src/features/appointments/utils/schedule.js";
import { bookingFields } from "../src/features/appointments/services/bookings.js";
import { publicClinic } from "../src/features/appointments/services/directory.js";
import { days } from "../src/features/veterinarian/utils/clinic.js";

const key = 20270101;
const now = startMillis(key, 600);
const clinic = { address:"عمان", description:"عيادة", name: "عيادة", location: { latitude: 31, longitude: 35 }, workingDays: days, services: ["فحص"],
  openingTime: "10:00", closingTime: "12:00", whatsappNumber: "+962791234567" };
test("Amman midnight, day names, boundaries and Arabic time labels", () => {
  const midnight = Date.parse("2026-12-31T21:00:00Z");
  assert.equal(dateKey(midnight - 1), 20261231);
  assert.equal(dateKey(midnight), key);
  assert.equal(weekday(key), "الجمعة");
  assert.equal(startMillis(key, 0), midnight);
  assert.equal(timeLabel(720), "12:00 م");
  assert.equal(timeLabel(30), "12:30 ص");
  assert.ok(isOpen(clinic, now));
  assert.ok(!isOpen(clinic, startMillis(key, 720)));
});
test("fixed grid excludes closed days, past, occupied, partial and distant slots", () => {
  const empty = new Set();
  assert.deepEqual(slots(clinic, key, empty, now - 1), [600,630,660,690]);
  assert.deepEqual(slots(clinic, key, new Set([slotId(key,660)]), now), [630,690]);
  const closed = { ...clinic, workingDays: [days[0]] };
  assert.deepEqual(slots(closed, key, empty, now), []);
  assert.equal(calendar(now, closed)[0], 20270102);
  assert.deepEqual(slots({ ...clinic, openingTime: "10:13", closingTime: "11:44" }, key, empty, now-1), [630,660]);
  assert.deepEqual(slots(clinic, key, empty, now - 30*dayMs), [600]);
  assert.deepEqual(slots(clinic, key, empty, now - 31*dayMs), []);
});
test("directory eligibility, minimal details, search and distance with or without permission", () => {
  const user = { uid: "v", name: "Doctor", accountType: "professional", specialty: "veterinarian",
    clinicPublicationVersion: 2, verificationStatus: "verified", clinic, email: "private" };
  const first = publicClinic(user);
  for (const verificationStatus of ["pending","rejected","unverified"]) assert.equal(publicClinic({ ...user, verificationStatus }), null);
  assert.equal(publicClinic({ ...user, clinic: { ...clinic, services: [] } }), null);
  assert.equal(first.email, undefined);
  const second = { ...first, veterinarianName: "أحمد", services: ["تطعيم"], location: { latitude: 32, longitude: 35 } };
  const list = [first, second];
  assert.deepEqual(filterClinics(list, " doct ", "", null), []);
  assert.deepEqual(filterClinics(list, "عيادة", "تطعيم"), [second]);
  assert.equal(filterClinics(list, "", "", second.location)[0].distance, 0);
});
test("required reason, custom input and normalized Jordanian WhatsApp without pet fields", () => {
  const input = { reason: "أخرى", custom: " فحص ", phone: "٠٧٩١٢٣٤٥٦٧", notes: "", dateKey: key, timeKey: 0 };
  assert.deepEqual(bookingFields(input), { service: "أخرى", visitReason: "فحص", whatsappNumber: "+962791234567", notes: "" });
  for (const fields of [{ custom: " " }, { phone: "123" }, { reason: "" }, { timeKey: null }]) {
    assert.throws(() => bookingFields({ ...input, ...fields }));
  }
});
const accepted = { id: "a", dateKey: key, start: now+1800000, timeKey: 630, petId: "p", status: "accepted" };
test("home counts, expired requests, history order and transition boundaries", () => {
  const pending = { ...accepted, status: "pending" };
  const expired = { ...pending, start: now };
  const past = { ...accepted, start: now-1 };
  const next = { ...accepted, start: now+dayMs, dateKey: key+1 };
  const done = { ...past, status: "completed" };
  const groups = groupBookings([next, expired, pending, accepted, past, done, { ...done, start: now-2 }], now);
  assert.deepEqual(groups.today, [past,accepted]);
  assert.deepEqual(groups.accepted, [accepted,next]);
  assert.deepEqual(groups.pending, [pending]);
  assert.deepEqual(groups.overdue, [expired,past]);
  assert.equal(groups.completed[0], done);
  assert.deepEqual(transitions(expired, true, now), ["rejected"]);
  assert.deepEqual(transitions(past, false, now), ["cancelled"]);
  assert.deepEqual(transitions(accepted, true, now), ["cancelled"]);
  assert.deepEqual(transitions(past, true, now), ["completed","cancelled"]);
  assert.deepEqual(transitions(done, true, now), []);
});
test("only a unique future confirmed pet visit is merged among existing tasks", () => {
  const manual = ["10:10","11:15"].map(appointmentTime => ({ kind: "appointments",
    due: new Date(calendarDay(key)), record: { appointmentTime } }));
  const rows = [accepted, accepted, { ...accepted, id: "none", petId: null }, { ...accepted, id: "expired", start: now },
    ...["pending","completed","cancelled","rejected"].map(status => ({ ...accepted, status, id: status }))];
  const merged = petTasks(manual, rows, "p", now);
  assert.deepEqual(merged.map(t => t.kind), ["appointments","clinic","appointments"]);
  assert.deepEqual(petTasks(manual, rows.slice(2), "p", now), manual);
  assert.equal(manual.length, 2);
});

test("Saturday-first month grid includes leap day and complete weeks", () => {
  assert.equal(monthGrid(202701)[6], 20270101);
  assert.equal(monthGrid(202802).filter(Boolean).at(-1), 20280229);
  for (let m = 1; m <= 12; m++) assert.equal(monthGrid(202700 + m).length % 7, 0);
});

test("invalid locations stay accessible after nearby clinics without coordinate labels", () => {
  const rows = [null, { latitude: 100, longitude: 35 }, clinic.location].map((location, id) =>
    ({ ...clinic, id, location }));
  assert.deepEqual(filterClinics(rows, "", "", clinic.location).map(c => c.id), [2, 0, 1]);
  assert.deepEqual(filterClinics(rows, "", "", { latitude: NaN }).map(c => c.id), [0, 1, 2]);
  assert.equal(clinicAddress("31.952، 35.903"), "");
  assert.equal(clinicAddress("عمّان، شارع الجامعة"), "عمّان، شارع الجامعة");
});

import { clinicState } from "../src/features/veterinarian/utils/clinic.js";

test("clinic visibility matrix, missing fields, review eligibility and legacy projection defaults", () => {
  const p={clinicPublicationVersion:2,uid:"vet",name:"Vet",email:"v@example.org",accountType:"professional",specialty:"veterinarian",verificationStatus:"verified",clinic};
  const r={ownerId:p.uid,specialty:p.specialty,status:"verified",practiceLicenseNumber:"P1",clinicLicenseNumber:"C2",clinic};
  for (const clinicVisible of [true,false]) for (const clinicDisabled of [true,false]) {
    const profile={...p,clinicVisible,clinicDisabled};
    assert.equal(clinicState(profile,r,true).visible,clinicVisible && !clinicDisabled);
    assert.equal(!!publicClinic(profile),clinicVisible && !clinicDisabled);
  }
  assert.ok(clinicState(p,r,true).visible);
  assert.equal(clinicState(p,r,false).shown,true);
  assert.equal(publicClinic({...p,clinicPublicationVersion:undefined}),null);
  assert.equal(clinicState(p,r,true,true).visible,false);
  assert.equal(clinicState(p,null,true).eligible,false);
  for (const status of ["pending","rejected","revoked","unverified"]) {
    const state=clinicState({...p,verificationStatus:status},{...r,status},true);
    assert.equal(state.eligible,false);
    assert.equal(state.visible,false);
  }
  const pending={...p,verificationStatus:"pending"};
  const stamp={toMillis:()=>1};
  assert.equal(clinicState(pending,null).reviewable,false);
  assert.equal(clinicState(pending,{...r,status:"pending",submittedAt:stamp,updatedAt:stamp}).reviewable,true);
  assert.equal(clinicState(pending,{...r,status:"pending",ownerId:"other",submittedAt:stamp,updatedAt:stamp}).reviewable,false);
  const incomplete=clinicState({...p,clinic:{...clinic,address:"",services:[]}},r,true);
  assert.equal(incomplete.eligible,false);
  assert.deepEqual(incomplete.missing,["العنوان","الخدمات"]);
});
