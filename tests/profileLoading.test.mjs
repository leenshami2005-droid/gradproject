import assert from "node:assert/strict";
import test from "node:test";
import { observeProfile } from "../src/features/auth/services/observeProfile.js";
import { registrationRoute } from "../src/features/auth/utils/registration.js";

const user = { uid: "owner" };
const profile = {
  ...user, name: "ليلى", email: "user@example.com", accountType: "personal",
  specialty: null, verificationStatus: "not_required", createdAt: 1, updatedAt: 1,
};
const draft = { name: "ليلى", accountType: "professional", specialty: "rescuer" };
const tick = () => new Promise(resolve => setImmediate(resolve));
const snapshot = (data, metadata = {}) => ({ metadata, exists: () => data !== null, data: () => data });

async function watch(saved = null) {
  const server = Promise.withResolvers();
  const h = { routes: ["loading"], reads: 0, cleared: [], failures: [], server };
  h.stop = observeProfile({
    uid: user.uid,
    registrationService: {
      async loadPending() { return saved; },
      async clearPending(uid) { h.cleared.push(uid); },
    },
    subscribe(next, fail) {
      h.next = next;
      h.fail = fail;
      return () => { h.stopped = true; };
    },
    readServer() { h.reads++; return server.promise; },
    onLoaded(data, signupDraft) {
      h.routes.push(registrationRoute({ user, profile: data, signupDraft, profileStatus: "ready" }));
    },
    onFailure(operation, error, signupDraft) {
      h.failures.push({ operation, error, signupDraft });
      h.routes.push(signupDraft ? "resume" : "error");
    },
  });
  await tick();
  return h;
}

test("cache-first login goes directly from loading to main, ignoring a late failed probe", async () => {
  const h = await watch();
  h.next(snapshot(null, { fromCache: true }));
  h.next(snapshot(profile, { fromCache: true }));
  h.next(snapshot(profile, { hasPendingWrites: true }));
  assert.deepEqual(h.routes, ["loading"]);
  assert.equal(h.reads, 1);
  h.next(snapshot(profile));
  h.server.reject(new Error("late offline response"));
  await tick();
  h.next(snapshot(null, { fromCache: true }));
  assert.deepEqual(h.routes, ["loading", "main"]);
  assert.equal(h.failures.length, 0);
});

test("a saved draft cannot flash recovery before a valid server profile", async () => {
  const h = await watch(draft);
  h.next(snapshot(null, { fromCache: true }));
  h.server.resolve(snapshot(profile));
  await tick();
  assert.deepEqual(h.routes, ["loading", "main"]);
  assert.deepEqual(h.cleared, [user.uid]);
});

test("confirmed missing profiles resume a draft or request account type without migration", async () => {
  for (const saved of [null, draft]) {
    const h = await watch(saved);
    h.next(snapshot(null));
    assert.deepEqual(h.routes, ["loading", saved ? "signup" : "accountType"]);
    assert.deepEqual(h.cleared, []);
    assert.equal(h.reads, 0);
  }
});

test("a brief offline probe never flashes recovery or survives sign-out", async t => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  for (const stop of [false, true]) {
    const h = await watch(draft);
    h.next(snapshot(null, { fromCache: true }));
    h.server.reject(Object.assign(new Error("offline"), { code: "unavailable" }));
    await tick();
    t.mock.timers.tick(1000);
    if (stop) h.stop();
    else h.next(snapshot(profile));
    t.mock.timers.tick(3000);
    assert.deepEqual(h.routes, stop ? ["loading"] : ["loading", "main"]);
    assert.equal(h.reads, 1);
  }
});

test("permission errors from the server probe reach recovery immediately", async () => {
  const h = await watch();
  h.next(snapshot(null, { fromCache: true }));
  h.server.reject(Object.assign(new Error("denied"), { code: "permission-denied" }));
  await tick();
  assert.deepEqual(h.routes, ["loading", "error"]);
});

test("offline server rejection preserves the Firebase error and permits reconnect", async t => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const h = await watch();
  const error = Object.assign(new Error("offline"), { code: "unavailable" });
  h.next(snapshot(null, { fromCache: true }));
  h.server.reject(error);
  await tick();
  assert.deepEqual(h.routes, ["loading"]);
  t.mock.timers.tick(3000);
  assert.deepEqual(h.failures, [{ operation: "getDocFromServer", error, signupDraft: null }]);
  h.next(snapshot(profile));
  assert.deepEqual(h.routes, ["loading", "error", "main"]);
});

test("permission denial keeps the draft and cannot be overwritten by a stale read", async () => {
  const h = await watch(draft);
  const error = Object.assign(new Error("denied"), { code: "permission-denied" });
  h.next(snapshot(null, { fromCache: true }));
  h.fail(error);
  h.server.resolve(snapshot(profile));
  await tick();
  assert.deepEqual(h.failures, [{ operation: "onSnapshot", error, signupDraft: draft }]);
  assert.deepEqual(h.routes, ["loading", "resume"]);
  assert.deepEqual(h.cleared, []);
});

test("sign-out and retry discard old callbacks, including pending draft reads", async () => {
  const read = Promise.withResolvers();
  const before = await watch(read.promise);
  before.stop();
  read.resolve(draft);
  await tick();
  assert.equal(before.next, undefined);
  const old = await watch();
  old.next(snapshot(null, { fromCache: true }));
  old.stop();
  old.fail(new Error("stale listener"));
  old.next(snapshot(profile));
  old.server.reject(new Error("stale read"));
  const retry = await watch();
  retry.next(snapshot(profile));
  assert.equal(old.stopped, true);
  assert.deepEqual(old.routes, ["loading"]);
  assert.deepEqual(retry.routes, ["loading", "main"]);
});

test("invalid server profiles and genuine listener errors reach recovery", async () => {
  for (const data of [{ uid: user.uid }, { ...profile, uid: "other" }]) {
    const h = await watch();
    h.next(snapshot(data));
    assert.deepEqual(h.routes, ["loading", "error"]);
  }
  const h = await watch();
  h.next(snapshot(profile));
  h.fail(new Error("permission-denied"));
  assert.deepEqual(h.routes, ["loading", "main", "error"]);
});
