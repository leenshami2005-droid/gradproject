import { test } from "node:test";
import assert from "node:assert/strict";
import dataset from "../src/features/impact/demoData.json" with { type: "json" };
import { demoRows, demoSnapshot } from "../src/features/impact/demo.js";
import { impactSource } from "../src/features/impact/impactSource.js";
import { cohortRanges, measure, publicSummary, shift } from "../src/features/impact/metrics.js";

const today = "2030-01-15";
function stats(data, days = 120) {
  const rows = demoSnapshot("impact/admin", data, today);
  assert.deepEqual(publicSummary(rows), demoSnapshot("impact/public", data, today));
  return measure(rows, shift(today, 1 - days), today);
}

test("one confirmed outcome updates rescue, trend and cohort exactly once", () => {
  const data = structuredClone(dataset);
  const report = data.sos.find(r => r.id === "park-pigeon");
  report.outcome = "unsuccessful";
  const before = stats(data, 7);
  report.outcome = "rescued";
  data.sos.push(structuredClone(report));
  const after = stats(data, 7);
  assert.equal(after.reports, before.reports);
  assert.equal(after.rescues, before.rescues + 1);
  assert.equal(after.unsuccessful, before.unsuccessful - 1);
  assert.equal(after.trend.at(-1)[1], before.trend.at(-1)[1] + 1);
  assert.equal(after.cohorts.reduce((n, b) => n + b[3], 0), after.rescues);
  data.sos.at(-1).outcome = "unsuccessful";
  assert.throws(() => demoRows(data), /Conflicting/);
});

test("editing first response, unanswered reports and repeated helper IDs", () => {
  const data = structuredClone(dataset);
  const before = stats(data);
  const report = data.sos.find(r => r.confirmedHelperIds.length);
  report.firstResponseMinutes += 2;
  report.confirmedHelperIds.push("new-volunteer", "new-volunteer");
  const after = stats(data);
  assert.equal(after.average, (before.average * before.answered + 120000) / before.answered);
  assert.equal(after.helpers, before.helpers + 1);
  assert.equal(after.contributions, before.contributions + 1);
  report.confirmedHelperIds.splice(-2);
  assert.equal(stats(data).helpers, before.helpers);
  const unanswered = data.sos.find(r => r.firstResponseMinutes === null);
  unanswered.firstResponseMinutes = 0;
  assert.equal(stats(data).rate, 100 * (before.answered + 1) / before.reports);
  unanswered.firstResponseMinutes = null;
  unanswered.confirmedHelperIds.push("impossible");
  assert.throws(() => demoRows(data), /Invalid SOS/);
});

test("incomplete events excluded, duplicate event IDs ignored, rolling dates and cohort ends", () => {
  const data = structuredClone(dataset);
  for (const [list, key, completed] of [["lostPets","reunions","reunited"],["adoptions","adoptions","adopted"],["appointments","care","completed"]]) {
    const before = stats(data)[key];
    const record = data[list].find(r => r.status !== completed);
    record.status = completed;
    data[list].push({...record});
    assert.equal(stats(data)[key], before + 1);
  }
  const all = stats(data);
  assert.ok(stats(data, 7).reports > 0 && stats(data, 30).reports < stats(data, 90).reports);
  assert.equal(all.reports, data.sos.length);
  const ranges = cohortRanges(all.cohorts);
  assert.equal(ranges.at(-1).end, today);
  for (let i=1;i<ranges.length;i++) assert.equal(ranges[i].start, shift(ranges[i-1].end, 1));
  assert.deepEqual(cohortRanges([["2026-09-01",1,0,0]]), [
    { start:"2026-09-01", end:"2026-09-01", counts:[1,0,0] }
  ]);
});

test("demo is limited to two community documents and always rejects personal paths", () => {
  for (const demo of [false,true]) {
    for (const path of ["impact/public","impact/admin"])
      assert.equal(impactSource(path, demo, "me"), demo ? "demo" : "server");
    assert.equal(impactSource("impactMembers/me", demo, "me"), "member");
    assert.equal(impactSource("impactMembers/other", demo, "me"), "denied");
    assert.equal(impactSource("impactMembers/me", demo, null), "denied");
  }
  assert.throws(() => demoSnapshot("impactMembers/me", dataset), /No personal/);
});
