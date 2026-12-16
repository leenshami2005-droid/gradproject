import assert from "node:assert/strict";
import test from "node:test";
import { canChangeStatus, canDeleteReport, personalReportStatuses, rescueIndex } from "../src/features/sos/utils/rescueLifecycle.js";
import { canOffer, reportAddress } from "../src/features/sos/utils/rescueOffers.js";

test("only the owner can perform the three lifecycle transitions", () => {
  const states = ["active", "in_progress", "resolved", "cancelled", "unknown"];
  const allowed = ["active/in_progress", "active/resolved", "in_progress/resolved"];
  for (const status of states) {
    for (const next of states) {
      const report = { ownerId: "owner", status };
      assert.equal(canChangeStatus(report, "owner", next), allowed.includes(status + "/" + next));
      assert.equal(canChangeStatus(report, "helper", next), false);
      assert.equal(canChangeStatus(report, undefined, next), false);
    }
  }
  assert.equal(canChangeStatus(undefined, "owner", "resolved"), false);
});

test("carousel keeps selected ID on reorder and clamps after closure", () => {
  assert.equal(rescueIndex(["c", "b", "a"], "a", 0), 2);
  assert.equal(rescueIndex(["a", "c"], "b", 1), 1);
  assert.equal(rescueIndex(["a"], "b", 1), 0);
  assert.equal(rescueIndex([], "b", 1), 0);
  assert.equal(rescueIndex(["new"], undefined, 0), 0);
});

test("history and details share legacy address fallbacks", () => {
  assert.equal(reportAddress("عمّان"), "عمّان");
  assert.equal(reportAddress({ city: "عمّان", name: "الجبيهة" }), "عمّان، الجبيهة");
  assert.equal(reportAddress(null), "العنوان غير متاح");
});

test("only owners can soft-delete reports in the personal feed", () => {
  assert.deepEqual(personalReportStatuses, ["active", "in_progress", "resolved"]);
  for (const status of personalReportStatuses) {
    const report = { ownerId: "owner", status };
    assert.ok(canDeleteReport(report, "owner"));
    assert.equal(canDeleteReport(report, "helper"), false);
    assert.equal(canDeleteReport(report, undefined), false);
  }
  assert.equal(canDeleteReport(undefined, "owner"), false);
});

test("deletion is terminal and blocks assistance", () => {
  const deleted = { ownerId: "owner", status: "deleted" };
  assert.equal(canDeleteReport(deleted, "owner"), false);
  assert.equal(canOffer(deleted, "helper"), false);
  for (const status of personalReportStatuses) {
    assert.equal(canChangeStatus(deleted, "owner", status), false);
    assert.equal(canChangeStatus({ ...deleted, status }, "owner", "deleted"), false);
  }
});
