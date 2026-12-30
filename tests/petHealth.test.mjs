import test from "node:test";
import assert from "node:assert/strict";
import { today, dueLabel, displayDate, history, upcoming, prepare } from "../src/features/pets/utils/health.js";

const now = new Date(2026, 2, 8, 13, 30);
const day = n => new Date(Date.UTC(2026, 2, n));
const vaccine = { vaccineName: "  جرعة  ", vaccinationDate: day(1), nextVaccinationDate: day(7) };
const medical = { conditionName: "حالة", diagnosisDate: day(8), status: "chronic", nextFollowUpDate: day(8) };
const manual = { title: "موعد", appointmentDate: day(8), appointmentTime: "14:00" };
const check = (kind, input, original) => prepare(kind, input, original, now);

test("local calendar labels survive UTC offsets and daylight saving", () => {
  assert.equal(displayDate(today(now)), "08/03/2026");
  assert.deepEqual([7, 8, 9, 10].map(n => dueLabel(day(n), now)), ["متأخر", "اليوم", "غداً", "قادم"]);
});

test("records require valid dates, names, chronological reminders and known statuses", () => {
  for (const changes of [{ vaccineName: " " }, { vaccinationDate: day(9), nextVaccinationDate: null },
    { vaccinationDate: new Date(NaN) }, { nextVaccinationDate: day(1) }]) {
    assert.ok(check("vaccinations", { ...vaccine, ...changes }).error);
  }
  for (const changes of [{ status: "invalid" }, { diagnosisDate: day(9), nextFollowUpDate: null }, { nextFollowUpDate: day(7) }]) {
    assert.ok(check("medicalRecords", { ...medical, ...changes }).error);
  }
  assert.equal(check("medicalRecords", medical).data.reminderStatus, "pending");
  assert.equal(check("vaccinations", vaccine).data.vaccineName, "جرعة");
});

test("appointments reject elapsed slots but allow editing overdue notes", () => {
  const past = { ...manual, appointmentDate: day(7) };
  assert.ok(check("appointments", past).error);
  assert.ok(check("appointments", { ...past, notes: "info" }, past).data);
  for (const appointmentTime of ["13:29", "24:00", "15:60"]) {
    assert.ok(check("appointments", { ...manual, appointmentTime }).error);
  }
  assert.equal(check("appointments", { ...manual, appointmentTime: "" }).data.appointmentTime, null);
});

test("completed reminders stay closed until rescheduled", () => {
  const old = { ...vaccine, reminderStatus: "completed" };
  for (const [nextVaccinationDate, expected] of [[day(7), "completed"], [day(9), "pending"], [null, null]]) {
    assert.equal(check("vaccinations", { ...old, nextVaccinationDate }, old).data.reminderStatus, expected);
  }
});

test("merge overdue and timed tasks once, omit completed and deleted sources, preserve history", () => {
  const groups = {
    appointments: [check("appointments", manual).data, { ...manual, status: "completed" },
      { ...manual, status: "upcoming", appointmentTime: "13:45" }],
    vaccinations: [check("vaccinations", vaccine).data, { ...vaccine, vaccinationDate: day(2), reminderStatus: "completed" }],
    medicalRecords: [check("medicalRecords", medical).data],
  };
  assert.deepEqual(upcoming(groups).map(x => x.record.appointmentTime || x.kind),
    ["vaccinations", "medicalRecords", "13:45", "14:00"]);
  assert.deepEqual(history("vaccinations", groups.vaccinations).map(x => x.vaccinationDate), [day(2), day(1)]);
  groups.medicalRecords = [];
  assert.equal(upcoming(groups).length, 3);
});
