import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { normalizeRegistration } from "../src/features/auth/utils/registration.js";
import { firstSlot, validateClinic, sensitiveChange } from "../src/features/veterinarian/utils/clinic.js";
import { scopedBookings, dateKey } from "../src/features/appointments/utils/schedule.js";
import { assistanceState } from "../src/features/sos/utils/history.js";
const source = (name) => readFileSync(new URL("../src/features/" + name + ".js", import.meta.url), "utf8");
const clinic = { name: "عيادة", location: { latitude: 31, longitude: 35 }, address: "المدينة" };

test("F01 F02 registration retains resolved clinic address and names the real completion action", () => {
  const ui = source("auth/screens/SignupScreen");
  assert.match(ui, /hint="حدّد موقع العيادة/);
  assert.match(ui, /«استكمال المعلومات»/);
  assert.match(source("verification/Completion"), /استكمال المعلومات/);
  assert.doesNotMatch(ui, /انضم إلى مجتمع رفق/);
  assert.deepEqual(
    normalizeRegistration({ accountType: "professional", specialty: "veterinarian", clinic }).clinic,
    clinic,
  );
});
test("F03 account version comes from Expo app metadata", () => {
  assert.match(source("account/components/AccountView"), /app.expo.version/);
});
test("F04 admin release is contextual and acceptance opens the real work item", () => {
  assert.match(source("admin/screens/AdminDetails"), /<AdminAssignments uid=\{id\}/);
  const danger = source("rescuer/Danger");
  assert.match(danger, /action:\s*"releaseDanger"/);
  assert.match(danger, /onAssigned\(\{\s*id:\s*jobId,\s*reportId:\s*id/);
  assert.match(danger, /mode="work" item=\{selected\}/);
});
test("F05 half-hour alignment retains valid non-aligned hours", () => {
  const draft = { ...clinic, workingDays: ["السبت"], openingTime: "09:05" };
  assert.equal(firstSlot(draft.openingTime), 570);
  assert.ok(validateClinic({ ...draft, closingTime: "09:35" }).error);
  assert.ok(validateClinic({ ...draft, closingTime: "10:00" }).data);
  assert.ok(validateClinic({ ...draft, openingTime: "09:00", closingTime: "09:30" }).data);
});
test("sensitive comparisons ignore map key order and operations", () => {
  const licenses = { practiceLicenseNumber: "A1", clinicLicenseNumber: "B1" };
  assert.equal(
    sensitiveChange(
      clinic,
      { ...clinic, location: { longitude: 35, latitude: 31 }, services: ["خدمة"] },
      licenses,
      licenses,
    ),
    false,
  );
  assert.equal(sensitiveChange(clinic, { ...clinic, address: "عنوان" }, licenses, licenses), true);
  assert.equal(sensitiveChange(clinic, clinic, licenses, { ...licenses, clinicLicenseNumber: "B2" }), true);
});
test("today shortcut includes elapsed confirmations and scopes all counts", () => {
  const now = Date.UTC(2027, 0, 3, 9),
    day = dateKey(now);
  const rows = ["accepted", "accepted", "completed", "pending"].map((status, i) => ({
    status,
    dateKey: day,
    start: now + i,
  }));
  rows.push({ status: "completed", dateKey: day - 1, start: now - 86400000 });
  const groups = scopedBookings(rows, now, day);
  assert.equal(groups.confirmed.length, 2);
  assert.equal(groups.completed.length, 1);
  assert.equal(groups.overdue.length, 1);
  assert.deepEqual(groups.confirmed, scopedBookings(rows, now, null).today);
});
test("SOS closure, selection and rating alone never assert rescue success", () => {
  const r = { status: "resolved" };
  assert.match(assistanceState(r, {}), /دون تأكيد/);
  assert.match(assistanceState(r, {}, null, { stars: 5 }), /المبلّغ/);
  assert.match(assistanceState(r, {}, { ownerYes: true }), /بانتظار/);
  assert.match(assistanceState(r, {}, { ownerYes: false, peerYes: true }), /لم يتأكد/);
  assert.match(assistanceState(r, {}, { ownerYes: true, peerYes: true }), /^تم تأكيد/);
});
