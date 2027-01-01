import assert from "node:assert/strict";
import test from "node:test";
import { flagReasons, helperSummary, validSelections, withinClosureBudget } from "../src/features/sos/utils/reliability.js";
import { resolveReport, submitFlag } from "../src/features/sos/services/reliability.js";

const owner = "owner";
const rated = { helperId: "a", stars: 5, comment: "شكراً" };

test("unassisted, unrated and all five star grades are valid", () => {
  assert.ok(validSelections([], owner));
  for (const stars of [undefined, null, 1, 2, 3, 4, 5]) {
    assert.ok(validSelections([{ ...rated, stars }, { helperId: "b" }], owner));
  }
});

test("reject self-rating, duplicate helpers and invalid paths before a Firestore call", async () => {
  for (const helperId of [owner, "a", "", null, "a/other/path"]) {
    await assert.rejects(resolveReport(null, owner, "r", [rated, { helperId }]), /Invalid assistance/);
  }
  await assert.rejects(resolveReport(null, null, "r", []), /Invalid assistance/);
});

test("malformed ratings and comments cannot enter the batch", () => {
  for (const stars of [0, -1, 6, 2.5, "5", true, NaN, Infinity]) {
    assert.equal(validSelections([{ ...rated, stars }], owner), false);
  }
  for (const comment of [123, null, "x".repeat(501)]) {
    assert.equal(validSelections([{ ...rated, comment }], owner), false);
  }
  assert.ok(validSelections([{ ...rated, comment: "a".repeat(500) }], owner));
});

test("the no-cache access budget includes private comments and never truncates selections", () => {
  for (const [size, comments, allowed] of [[3, 3, true], [4, 2, true], [4, 3, false],
    [5, 0, true], [5, 1, false], [6, 0, false]]) {
    const entries = Array.from({ length: size }, (_, i) => ({
      helperId: String(i), comment: i < comments ? "note" : "  ",
    }));
    assert.equal(withinClosureBudget(entries), allowed);
    assert.equal(validSelections(entries, owner), allowed);
    assert.equal(entries.length, size);
  }
});

test("unrated assistance contributes to completion count only", () => {
  assert.equal(helperSummary().label, "لا توجد تقييمات بعد");
  assert.equal(helperSummary({ completedCount: 1 }).average, null);
  const stats = helperSummary({ completedCount: 3, ratingCount: 2, ratingSum: 7 });
  assert.equal(stats.average, 3.5);
  assert.equal(stats.ratingCount, 2);
  assert.equal(stats.completedCount, 3);
});

test("only supported reasons and bounded explanations can be submitted", async () => {
  assert.deepEqual(Object.keys(flagReasons), [
    "false_report", "incorrect_location", "misleading_information", "abuse", "other",
  ]);
  for (const args of [["other", 5], ["wrong"], ["abuse", "x".repeat(501)]]) {
    await assert.rejects(submitFlag(null, "a", "r", ...args), /Invalid flag/);
  }
});

test("frozen earlier totals and new confirmations use a weighted average", () => {
  const stats = helperSummary(
    { completedCount: 2, ratingCount: 1, ratingSum: 3 },
    { completedCount: 4, ratingCount: 3, ratingSum: 13 },
  );
  assert.equal(stats.average, 4);
  assert.equal(stats.ratingCount, 4);
  assert.equal(stats.completedCount, 6);
});

test("cached and pending snapshots stay loading, timeout recovers, disposed listeners stay silent", async t => {
  const { watchData } = await import("../src/features/sos/services/watchData.js");
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const log = t.mock.method(console, "warn", () => {});
  let next;
  const states = [];
  const stop = watchData(null, "list offers", snapshot => states.push(snapshot.size),
    () => states.push("error"), (_, options, receive) => {
      assert.ok(options.includeMetadataChanges);
      next = receive;
      return () => {};
    });
  next({ metadata: { fromCache: true }, size: 0 });
  next({ metadata: { hasPendingWrites: true }, size: 2 });
  assert.deepEqual(states, []);
  t.mock.timers.tick(15000);
  assert.equal(log.mock.calls[0].arguments[2].code, "client-timeout");
  next({ metadata: {}, size: 0 });
  next({ metadata: {}, size: 1 });
  stop();
  next({ metadata: {}, size: 3 });
  assert.deepEqual(states, ["error", 0, 1]);
});

test("real Firestore errors include the operation and code without a later timeout", async t => {
  const { watchData } = await import("../src/features/sos/services/watchData.js");
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const log = t.mock.method(console, "warn", () => {});
  const failure = { code: "permission-denied", message: "denied" };
  const errors = [];
  const stop = watchData(null, "list sos/r/offers", assert.fail, error => errors.push(error),
    (_, options, next, fail) => { fail(failure); return () => {}; });
  t.mock.timers.tick(16000);
  assert.deepEqual(errors, [failure]);
  assert.deepEqual(log.mock.calls[0].arguments, ["[SOS]", "list sos/r/offers", failure]);
  stop();
});
