import test from "node:test";
import assert from "node:assert/strict";
import { assistanceTypes, canOffer, mapUrl, reportDate, whatsappUrl } from "../src/features/sos/utils/rescueOffers.js";

const report = { caseType: "injured", ownerId: "owner", status: "active", whatsappNumber: "٠٧٩١٢٣٤٥٦٧" };

test("only signed-in non-owners can offer on open reports", () => {
  assert.ok(canOffer(report, "helper"));
  assert.ok(canOffer({ ...report, status: "in_progress" }, "helper"));
  for (const uid of ["owner", null, ""]) assert.equal(canOffer(report, uid), false);
  for (const status of ["resolved", "cancelled", undefined]) {
    assert.equal(canOffer({ ...report, status }, "helper"), false);
  }
  assert.equal(canOffer(undefined, "helper"), false);
});

test("WhatsApp uses digits only and a prefilled Arabic message for each type", () => {
  assert.equal(Object.keys(assistanceTypes).length, 6);
  for (const [type, label] of Object.entries(assistanceTypes)) {
    const url = new URL(whatsappUrl(report, type));
    assert.equal(url.origin + url.pathname, "https://wa.me/962791234567");
    const text = url.searchParams.get("text");
    for (const part of ["RIFQ", "حيوان مصاب", label]) assert.ok(text.includes(part));
  }
});

test("missing or malformed contacts and unknown types produce no link", () => {
  for (const whatsappNumber of [null, undefined, 123, "bad", "+9620791234567"]) {
    assert.equal(whatsappUrl({ ...report, whatsappNumber }, "transport"), null);
  }
  assert.equal(whatsappUrl(report, "unknown"), null);
});

test("map links validate coordinates and preserve zero", () => {
  const location = { latitude: 0, longitude: -35 };
  assert.equal(mapUrl(location, true), "https://maps.apple.com/?q=0,-35");
  assert.equal(mapUrl(location, false), "https://www.google.com/maps/search/?api=1&query=0,-35");
  for (const point of [null, {}, { latitude: 91, longitude: 0 }, { latitude: 0, longitude: NaN }]) {
    assert.equal(mapUrl(point, false), null);
  }
});

test("report dates accept Firestore timestamps and fall back for old reports", () => {
  assert.notEqual(reportDate({ toDate: () => new Date(0) }), reportDate(null));
  assert.equal(reportDate(undefined), "وقت البلاغ غير متاح");
});
