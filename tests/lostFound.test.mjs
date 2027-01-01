import assert from "node:assert/strict";
import test from "node:test";
import { prepareReport, filterReports, canManageReport, whatsappContactUrl } from "../src/features/lostFound/utils/lostFound.js";

const lost = {
  ownerId: "other", kind: "lost", name: "  لوز ", type: "قط شيرازي", description: "أبيض", area: "خلدا",
  eventDate: "٢٩/٠٢/٢٠٢٤", phone: "٠٧٩ ١٢٣ ٤٥٦٧",
};
const found = { ...lost, kind: "found", type: "كلب", name: "", area: "الجبيهة" };

test("lost report normalizes phone and calendar day and ignores protected input", () => {
  assert.deepEqual(prepareReport({ ...lost, ownerId: "fake", status: "closed", location: {} }), {
    name: "لوز", type: lost.type, description: lost.description, area: lost.area,
    eventDate: "2024-02-29", phone: "+962791234567", imageUrl: null, imagePublicId: null,
  });
});

test("only lost reports require names and found reports never store a pet name", () => {
  assert.throws(() => prepareReport({ ...lost, name: "  " }));
  assert.equal(prepareReport({ ...found, name: "ignored" }).name, "");
  assert.equal(prepareReport({ ...found, phone: "+44 7700 900123" }).phone, "+447700900123");
});

test("rejects invalid dates, phone numbers, empty and oversized fields", () => {
  for (const changes of [
    { kind: "other" }, { eventDate: "2023-02-29" }, { eventDate: "01-01-2999" },
    { phone: "1234" }, { type: " " }, { area: "" }, { description: "\n" },
    { name: "a".repeat(61) }, { type: "a".repeat(61) },
    { area: "a".repeat(101) }, { description: "a".repeat(601) },
  ]) assert.throws(() => prepareReport({ ...lost, ...changes }));
});

test("tab, category and search apply together without mixing reports", () => {
  const reports = [lost, found, { ...found, type: "أرنب" }, { ...lost, type: "ببغاء" }];
  assert.deepEqual(filterReports(reports, "found", "كلاب", " الجبيهة ", "viewer"), [found]);
  assert.deepEqual(filterReports(reports, "lost", "قطط", "أبيض", "viewer"), [lost]);
  assert.deepEqual(filterReports(reports, "found", "الكل", "خلدا", "viewer"), []);
  assert.equal(filterReports(reports, "lost", "طيور", "لوز", "viewer").length, 1);
  assert.equal(filterReports(reports, "found", "أرانب", "", "viewer").length, 1);
});

test("only the authenticated owner can manage an active report", () => {
  const report = { ownerId: "owner", status: "active" };
  assert.equal(canManageReport(report, "owner"), true);
  assert.equal(canManageReport(report, "other"), false);
  assert.equal(canManageReport(report, null), false);
  assert.equal(canManageReport(undefined, "owner"), false);
  assert.equal(canManageReport({ ...report, status: "closed" }, "owner"), false);
});

test("both public tabs hide the viewer's own reports even when search matches", () => {
  for (const report of [lost, found]) {
    const mine = { ...report, ownerId: "viewer" };
    const reports = [mine, report];
    assert.deepEqual(filterReports(reports, report.kind, "الكل", report.area, "viewer"), [report]);
    assert.deepEqual(filterReports([mine], report.kind, "الكل", "", "viewer"), []);
    assert.deepEqual(filterReports(reports, report.kind, "الكل", "", "other"), [mine]);
    assert.deepEqual(filterReports(reports, report.kind, "الكل", "", null), []);
  }
});

test("WhatsApp contact links use international digits for both report types", () => {
  assert.equal(whatsappContactUrl(lost.phone), "https://wa.me/962791234567");
  assert.equal(whatsappContactUrl(prepareReport(found).phone), "https://wa.me/962791234567");
  assert.equal(whatsappContactUrl("+44 7700 900123"), "https://wa.me/447700900123");
  assert.equal(whatsappContactUrl("001 (202) 555-0123"), "https://wa.me/12025550123");
});

test("missing or invalid phone data never generates a WhatsApp link", () => {
  for (const phone of [null, undefined, 123, {}, "", "1234", "+96212345678", "+12345678?text=test"]) {
    assert.equal(whatsappContactUrl(phone), null);
  }
});

import { linkCandidates } from "../src/features/lostFound/utils/lostFound.js";
test("only active lost reports belonging to the viewer can link to another user's found report",()=>{
  const found={ownerId:"a",kind:"found",status:"active"};
  const lost={ownerId:"b",kind:"lost",status:"active"};
  const reports=[found,lost,{...lost,status:"closed"},{...lost,ownerId:"c"},{...lost,kind:"found"}];
  assert.deepEqual(linkCandidates(found,"b",reports),[lost]);
  assert.deepEqual(linkCandidates(found,"a",reports),[]);
  assert.deepEqual(linkCandidates(found,"d",reports),[]);
  assert.deepEqual(linkCandidates({...found,status:"closed"},"b",reports),[]);
});
