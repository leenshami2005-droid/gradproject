import assert from "node:assert/strict";
import test from "node:test";
import { isVeterinarian, registrationRoute, profileFields } from "../src/features/auth/utils/registration.js";
import { bookingReady, clinicDraft, days, services, toggle, validateClinic } from "../src/features/veterinarian/utils/clinic.js";
import { canOffer } from "../src/features/sos/utils/rescueOffers.js";
import { sortByDistance } from "../src/shared/utils/locationUtils.js";

const user = { uid: "vet", email: "vet@example.com" };
const location = { latitude: 31.95, longitude: 35.91 };
const clinic = { name: "عيادة رفق", location };
const profile = profileFields(user, { name: "سارة", accountType: "professional", specialty: "veterinarian", clinic }, () => 1);
const filled = { address:"عمان", description:"عيادة", ...clinic, workingDays: days.slice(0, 3), openingTime: "08:30", closingTime: "17:00",
  services: [...services, "العناية"], whatsappNumber: "٠٧٩١٢٣٤٥٦٧" };

test("only completed, matching sessions enter the vet navigator across verification states", () => {
  for (const verificationStatus of ["unverified", "pending", "verified", "rejected"]) {
    const current = { ...profile, verificationStatus };
    assert.equal(registrationRoute({ user, profile: current, profileStatus: "ready" }), "main");
    assert.equal(isVeterinarian(current), true);
    for (const profileStatus of ["loading", "error"]) {
      assert.notEqual(registrationRoute({ user, profile: current, profileStatus }), "main");
    }
  }
  for (const specialty of ["rescuer", "pet_shop", null]) {
    const current = specialty === "pet_shop"
      ? { ...user, name:"Ali", accountType:"professional", specialty, verificationStatus:"unverified", createdAt:1, updatedAt:1 }
      : profileFields(user, { accountType: specialty ? "professional" : "personal", name: "Ali", specialty }, () => 1);
    assert.equal(registrationRoute({ user, profile: current, profileStatus: "ready" }), "main");
    assert.equal(isVeterinarian(current), false);
  }
  assert.equal(isVeterinarian({ accountType: "personal", specialty: "veterinarian" }), false);
  assert.equal(registrationRoute({ user: null, profile }), "login");
});

test("legacy clinic loads without migration and can be saved incomplete", () => {
  const draft = clinicDraft(profile.clinic);
  assert.deepEqual(draft.location, location);
  assert.equal(draft.name, clinic.name);
  assert.equal(validateClinic(draft).data.openingTime, null);
  assert.equal(bookingReady(profile), false);
  assert.equal(bookingReady({ ...profile, clinic: filled }), false);
  assert.equal(bookingReady({ ...profile, clinic: filled, clinicPublicationVersion: 2, verificationStatus: "verified" }), true);
});

test("clinic edits trim values, normalize Jordanian numbers and exclude protected fields", () => {
  const moved = { latitude: 32, longitude: 36 };
  const { data } = validateClinic({ ...filled, location: moved, name: " عيادة ", description: " وصف ",
    verificationStatus: "verified", uid: "other", address: " عمان " });
  assert.deepEqual(data.location, moved);
  assert.equal(data.name, "عيادة");
  assert.equal(data.description, "وصف");
  assert.equal(data.address, "عمان");
  assert.equal(data.whatsappNumber, "+962791234567");
  assert.equal("uid" in data || "verificationStatus" in data, false);
  assert.deepEqual(profile.clinic, clinic);
});

test("hours, location, contact, services and days are validated before saving", () => {
  for (const patch of [{ name: " " }, { description: "x".repeat(501) }, { openingTime: "24:00" },
    { closingTime: "08:30" }, { closingTime: "01:00" }, { closingTime: null }, { openingTime: "9:05" },
    { workingDays: ["other"] }, { services: [" "] }, { services: ["x".repeat(61)] }, { whatsappNumber: "123" },
    { location: { latitude: 91, longitude: 1 } }, { location: { latitude: 1, longitude: -181 } }]) {
    assert.ok(validateClinic({ ...filled, ...patch }).error);
  }
  assert.deepEqual(toggle(toggle([], days[0]), days[0]), []);
  assert.deepEqual(toggle(["service", "custom"], "custom"), ["service"]);
});

test("nearby assistance uses the shared SOS eligibility and distance order", () => {
  const report = { ownerId: "owner", status: "active", location };
  const reports = [{ ...report, location: { latitude: 33, longitude: 35 } }, { ...report, status: "in_progress" },
    { ...report, status: "resolved" }, { ...report, status: "deleted" }, { ...report, ownerId: user.uid }];
  const result = sortByDistance(reports.filter(r => canOffer(r, user.uid)), location);
  assert.deepEqual(result.map(r => r.status), ["in_progress", "active"]);
  assert.equal(result[0].distance, 0);
});
