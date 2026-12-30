import test from "node:test";
import assert from "node:assert/strict";
import {
  ageLabel, ages, canApply, canDecide, canManage, filterListings, listingFields, petFields, requestFields,
} from "../src/features/adoption/utils/adoption.js";
import { whatsappContactUrl } from "../src/features/lostFound/utils/lostFound.js";

const form = {
  name: " مشمش ", type: "قطط", ageMonths: "١٣", gender: "ذكر",
  description: "ودود", area: "خلدا", whatsappNumber: "079 123 4567",
};
const listing = { ...listingFields(form), ownerId: "owner", status: "available" };
const request = { ownerId: "owner", applicantId: "visitor", status: "pending" };

test("manual listing trims fields, normalizes age and WhatsApp and excludes private fields", () => {
  const fields = listingFields({ ...form, ownerId: "other", status: "hidden", imageUrl: "file:///private" });
  assert.equal(fields.name, "مشمش");
  assert.equal(fields.ageMonths, 13);
  assert.equal(fields.whatsappNumber, "+962791234567");
  assert.equal(whatsappContactUrl(fields.whatsappNumber), "https://wa.me/962791234567");
  assert.equal(fields.imageUrl, "");
  assert.equal(fields.ownerId, undefined);
  assert.equal(fields.status, undefined);
});

test("rejects invalid listing and request fields", () => {
  for (const ageMonths of ["", "-1", "1.5", "2401"]) assert.throws(() => listingFields({ ...form, ageMonths }));
  for (const key of Object.keys(form)) assert.throws(() => listingFields({ ...form, [key]: " " }));
  const applicant = { applicantName: "ليلى", message: "لدي مساحة مناسبة", whatsappNumber: "+44 7700 900123" };
  assert.equal(requestFields(applicant).whatsappNumber, "+447700900123");
  for (const key of Object.keys(applicant)) assert.throws(() => requestFields({ ...applicant, [key]: "" }));
  assert.throws(() => requestFields({ ...applicant, whatsappNumber: "123" }));
});

test("My Pets creates a snapshot, with age calculated on the listing date", () => {
  const pet = { id: "p", name: "صخر", species: "كلب", breed: "هاسكي", gender: "male",
    birthDate: "15-02-2024", imageUrl: "https://example.org/dog.jpg" };
  const fields = petFields(pet, new Date("2025-04-14T00:00:00Z"));
  pet.name = "changed";
  assert.deepEqual(fields, { name: "صخر", type: "كلاب", description: "هاسكي", gender: "ذكر",
    ageMonths: "13", imageUrl: pet.imageUrl, imagePublicId: null });
  assert.equal(listingFields({ ...form, ...fields }).name, "صخر");
  assert.equal(petFields({ estimatedAge: "٣ سنوات" }).ageMonths, "36");
  assert.equal(petFields({ estimatedAge: "صغير" }).ageMonths, "");
  assert.equal(ageLabel(13), "سنة وشهر");
  assert.equal(ageLabel(0), "أقل من شهر");
});

test("search and combined filters cover each boundary once, omitting own and closed listings", () => {
  const items = [11, 12, 36, 37].map(ageMonths => ({ ...listing, ageMonths }));
  items.push({ ...listing, type: "كلاب" }, { ...listing, status: "reserved" },
    { ...listing, status: "adopted" }, { ...listing, ownerId: "visitor" });
  const find = (text, age) => filterListings(items, "visitor", text, "قطط", age).map(item => item.ageMonths);
  assert.deepEqual(find("مشمش", ages[1]), [11]);
  assert.deepEqual(find("قطة", ages[2]), [12, 36]);
  assert.deepEqual(find("ودود", ages[3]), [37]);
  assert.deepEqual(find("خلدا", ages[0]), []);
  assert.deepEqual(filterListings(items, "owner", "كلب", "الكل", ages[0]), []);
  assert.deepEqual(filterListings(items, "", "", "الكل", ages[0]), []);
});

test("a visitor may apply once, and reapply after cancellation or rejection", () => {
  assert.ok(canApply(listing, "visitor"));
  assert.ok(!canApply(listing, "owner"));
  assert.ok(!canApply(listing, null));
  assert.ok(!canApply(listing, "visitor", request));
  for (const status of ["reserved", "hidden", "adopted"]) assert.ok(!canApply({ ...listing, status }, "visitor"));
  for (const status of ["cancelled", "rejected"]) assert.ok(canApply(listing, "visitor", { ...request, status }));
});

test("only applicant cancels pending and only owner decides", () => {
  assert.ok(canDecide(request, "visitor", "cancelled"));
  assert.ok(!canDecide(request, "owner", "cancelled"));
  for (const decision of ["accepted", "rejected"]) {
    assert.ok(canDecide(request, "owner", decision));
    assert.ok(!canDecide(request, "visitor", decision));
    assert.ok(!canDecide(request, "other", decision));
    assert.ok(!canDecide({ ...request, status: "cancelled" }, "owner", decision));
  }
});

test("only owner manages listings, a reservation prevents a second winner and adoption is final", () => {
  const reserved = { ...listing, status: "reserved" };
  for (const action of ["edit", "hidden", "reserved", "adopted"]) {
    assert.ok(canManage(listing, "owner", action));
    assert.ok(!canManage(listing, "visitor", action));
    assert.ok(!canManage({ ...listing, status: "adopted" }, "owner", action));
  }
  assert.ok(!canManage(reserved, "owner", "reserved"));
  assert.ok(!canManage(reserved, "owner", "edit"));
  assert.ok(canManage(reserved, "owner", "available"));
  assert.ok(canManage(reserved, "owner", "adopted"));
  assert.ok(!canManage({ ...listing, status: "adopted" }, "owner", "available"));
});
