import assert from "node:assert/strict";
import test from "node:test";
import { formatPetAge } from "../src/features/pets/utils/formatPetAge.js";
import { displayPetBirthDate, parsePetBirthDate } from "../src/features/pets/utils/petBirthDate.js";

const today = new Date("2026-12-09T00:00:00Z");

test("both stored formats display day-first and normalize to the same ISO date", () => {
  for (const value of ["24-12-2022", "2022-12-24"]) {
    assert.equal(displayPetBirthDate(value), "24-12-2022");
    assert.equal(parsePetBirthDate(value, today).toISOString().slice(0, 10), "2022-12-24");
  }
});

test("validates leap days, impossible calendar dates, and future dates in both formats", () => {
  for (const value of ["29-02-2024", "2024-02-29", "09-12-2026", "2026-12-09"]) {
    assert.ok(parsePetBirthDate(value, today), value);
  }

  for (const value of [
    "29-02-2023", "2023-02-29", "31-04-2026", "2026-04-31",
    "10-12-2026", "2026-12-10", "24/12/2022", "0000-01-01", "",
  ]) {
    assert.equal(parsePetBirthDate(value, today), null, value);
  }
});

test("formats age in Arabic for both date formats and preserves the estimated age fallback", (t) => {
  t.mock.timers.enable({ apis: ["Date"], now: new Date(2026, 11, 9, 12) });

  for (const [birthDate, expected] of [
    ["24-12-2022", "٣ سنوات"],
    ["2022-12-24", "٣ سنوات"],
    ["09-12-2025", "سنة"],
    ["2026-10-09", "شهران"],
    ["06-12-2026", "٣ أيام"],
  ]) {
    assert.equal(formatPetAge({ birthDate, estimatedAge: "شهر" }), expected);
  }

  assert.equal(formatPetAge({ birthDate: "29-02-2023", estimatedAge: " سنة ونصف " }), "سنة ونصف");
  assert.equal(formatPetAge({ birthDate: "2026-12-10", estimatedAge: "شهر" }), "شهر");
  assert.equal(formatPetAge({ estimatedAge: "سنتان" }), "سنتان");
  assert.equal(formatPetAge({ birthDate: "10-12-2026" }), "غير محدد");
  assert.equal(formatPetAge({ birthDate: "", estimatedAge: "" }), "غير محدد");
});
