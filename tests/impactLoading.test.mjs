import test from "node:test";
import assert from "node:assert/strict";
import { impactError, impactSource, readImpact } from "../src/features/impact/impactSource.js";
import { publicSummary } from "../src/features/impact/metrics.js";

test("only the signed-in member's path can be observed", () => {
  assert.equal(impactSource("impactMembers/self", false, "self"), "member");
  assert.equal(impactSource("impactMembers/other", false, "self"), "denied");
});

for (const [path, data] of [
  ["impact/public", publicSummary([])],
  ["impact/admin", []],
  ["impactMembers/self", { cases: 0, rescues: 0, adoptions: 0, reunions: 0 }],
]) {
  test(path + " distinguishes unpublished, valid zero and malformed results", () => {
    assert.deepEqual(readImpact(path, { exists: () => false }), { missing: true });
    const snapshot = payload => ({
      exists: () => true,
      data: () => ({ payload, asOf: { toMillis: () => Date.now() } }),
    });
    assert.deepEqual(readImpact(path, snapshot(JSON.stringify(data))).data, data);
    assert.throws(() => readImpact(path, snapshot("{}")));
  });
}

test("Firestore failures remain distinct", () => {
  for (const [code, expected] of Object.entries({
    "permission-denied": "permission", unauthenticated: "auth", unavailable: "network",
    "deadline-exceeded": "network", "failed-precondition": "configuration", internal: "unknown",
  })) assert.equal(impactError({ code }), expected);
});
