import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import {
  isProfileForCurrentUser, normalizeRegistration, profileFields, registrationRoute,
  accountTypes, professionalSpecialties, specialtyLabel,
} from "../src/features/auth/utils/registration.js";
import { createRegistrationService } from "../src/features/auth/services/registrationService.js";

const clinic = { name: "عيادة رفق", location: { latitude: 31.95, longitude: 35.91 } };

function fakeService(overrides = {}) {
  const entries = new Map();
  const auth = { currentUser: null };
  const calls = { createUser: 0, updateAuthProfile: 0, writeProfile: 0 };
  const service = createRegistrationService({
    auth,
    storage: {
      async setItem(key, value) { entries.set(key, value); },
      async getItem(key) { return entries.get(key) ?? null; },
      async removeItem(key) { entries.delete(key); },
    },
    async createUser(email) {
      calls.createUser += 1;
      const user = { uid: "user-1", email, displayName: null };
      auth.currentUser = user;
      return { user };
    },
    async updateAuthProfile(user, changes) {
      calls.updateAuthProfile += 1;
      Object.assign(user, changes);
    },
    async getProfile() { return null; },
    async writeProfile(uid, data) {
      calls.writeProfile += 1;
      entries.set("written:" + uid, data);
    },
    serverTimestamp: () => "server-time",
    ...overrides,
  });
  return { service, auth, calls, entries };
}

test("personal registration has null specialty and no professional data", () => {
  assert.deepEqual(normalizeRegistration({
    name: " ليلى ", accountType: "personal", specialty: null, clinic,
  }), { name: "ليلى", accountType: "personal", specialty: null });
  const profile = profileFields({ uid: "u", email: "u@example.com" }, {
    name: "ليلى", accountType: "personal", specialty: null,
  }, () => "time");
  assert.deepEqual(profile, {
    uid: "u", name: "ليلى", email: "u@example.com", accountType: "personal",
    specialty: null, verificationStatus: "not_required", createdAt: "time", updatedAt: "time",
  });
});

test("veterinarian profiles always start pending even when the caller requests verification", () => {
  const veterinarian = profileFields({ uid: "vet", email: "vet@example.com" }, {
    name: "ليلى", accountType: "professional", specialty: "veterinarian", clinic, verificationStatus: "verified",
  }, () => "time");
  assert.deepEqual(veterinarian, {
    uid: "vet", name: "ليلى", email: "vet@example.com", accountType: "professional",
    specialty: "veterinarian", verificationStatus: "pending", clinic,
    createdAt: "time", updatedAt: "time",
  });
});

test("only personal and the three supported professional specialties can register", async () => {
  assert.deepEqual(Object.keys(accountTypes), ["personal", "professional"]);
  const { service, calls } = fakeService();
  assert.deepEqual(professionalSpecialties.map(({ id }) => [id, specialtyLabel(id)]), [
    ["veterinarian", "طبيب بيطري"], ["rescuer", "منقذ حيوانات"], ["pet_shop", "صاحب متجر حيوانات"],
  ]);
  for (const specialty of ["dangerous_animal_specialist", null, undefined, ""]) {
    const input = {
      name: "ليلى", accountType: "professional", specialty, clinic,
      email: "user@example.com", password: "test-password",
    };
    assert.throws(() => normalizeRegistration(input));
    assert.throws(() => profileFields({ uid: "u", email: input.email }, input, () => "time"));
    await assert.rejects(service.register(input));
  }
  assert.equal(calls.createUser, 0);
  assert.equal(calls.writeProfile, 0);
  assert.throws(() => normalizeRegistration({ name: "ليلى", accountType: "professional", specialty: "clinic" }));
  assert.throws(() => normalizeRegistration({ name: "ليلى", accountType: "professional", specialty: "admin" }));
  assert.throws(() => normalizeRegistration({ name: "ليلى", accountType: "admin", specialty: null }));
  assert.throws(() => normalizeRegistration({ name: "ليلى", accountType: "rescuer", specialty: null }));
  assert.throws(() => normalizeRegistration({ name: "ليلى", accountType: "shelter", specialty: null }));
});

test("profile rules require clinic data only for vets and protect identity and verification", () => {
  const rules = readFileSync(new URL("../docs/registration-profile.rules", import.meta.url), "utf8");
  assert.match(rules, /data\.specialty == 'veterinarian' && validClinic\(data\)/);
  assert.match(rules, /data\.specialty in \['rescuer', 'pet_shop'\] && !\('clinic' in data\)/);
  assert.match(rules, /request\.resource\.data\.verificationStatus == resource\.data\.verificationStatus/);
  for (const removed of ["dangerous_animal_specialist", "'admin'", "'shelter'", "'association'"]) {
    assert.equal(rules.includes(removed), false);
  }
  assert.match(rules, /request\.auth\.uid == uid/);
  assert.match(rules, /data\.email == request\.auth\.token\.email/);
  assert.match(rules, /data\.verificationStatus == 'pending'/);
  assert.match(rules, /data\.verificationStatus == 'not_required'/);
  assert.match(rules, /data\.clinic\.location\.latitude >= -90/);
  assert.match(rules, /data\.clinic\.location\.longitude <= 180/);
  assert.match(rules, /allow delete: if false/);
  assert.match(rules, /affectedKeys\(\)\.hasOnly\(\['name', 'updatedAt'\]\)/);
});

test("veterinarian registration requires a named clinic and valid map coordinates", () => {
  assert.deepEqual(normalizeRegistration({
    name: "ليلى", accountType: "professional", specialty: "veterinarian", clinic,
  }), {
    name: "ليلى", accountType: "professional", specialty: "veterinarian", clinic,
  });
  for (const invalidClinic of [
    null, { name: 123, location: clinic.location }, { name: " ", location: clinic.location }, { name: "عيادة", location: null },
    { name: "عيادة", location: { latitude: 91, longitude: 0 } },
    { name: "عيادة", location: { latitude: 0, longitude: -181 } },
    { name: "عيادة", location: { latitude: NaN, longitude: 0 } },
  ]) {
    assert.throws(() => normalizeRegistration({
      name: "ليلى", accountType: "professional", specialty: "veterinarian", clinic: invalidClinic,
    }));
  }
  assert.throws(() => normalizeRegistration({
    name: "ليلى", accountType: "professional", specialty: "veterinarian",
    clinic: { name: "ع".repeat(101), location: clinic.location },
  }));
});

test("changing to personal drops stale clinic data", () => {
  const oldVetSelection = {
    name: "ليلى", accountType: "professional", specialty: "veterinarian", clinic,
  };
  assert.deepEqual(normalizeRegistration({
    ...oldVetSelection, accountType: "personal", specialty: null,
  }), { name: "ليلى", accountType: "personal", specialty: null });
});

test("only a complete current-user profile opens the application", () => {
  const user = { uid: "user-1", email: "owner@example.com" };
  const state = { user, profileStatus: "ready" };
  assert.equal(registrationRoute({ user: null }), "login");
  assert.equal(registrationRoute(state), "accountType");
  assert.equal(registrationRoute({ ...state, signupDraft: { name: "ليلى" } }), "signup");
  assert.equal(registrationRoute({ ...state, profileError: true, profileStatus: "error" }), "signup");
  const profile = profileFields(user, { name: "ليلى", accountType: "personal" }, () => "time");
  assert.equal(registrationRoute({ ...state, profile }), "main");
  for (const invalid of [{ uid: user.uid }, { ...profile, uid: "other" }, { ...profile, name: "" }]) {
    assert.notEqual(registrationRoute({ ...state, profile: invalid }), "main");
  }
  assert.equal(isProfileForCurrentUser("old-user", "new-user"), false);
  assert.equal(isProfileForCurrentUser("new-user", "new-user"), true);
});

test("profile write failure retries on the same Auth UID without overwriting data", async () => {
  const saved = new Map();
  const state = fakeService({
    async getProfile(uid) { return saved.get(uid) ?? null; },
    async writeProfile(uid, data) {
      state.calls.writeProfile += 1;
      if (state.calls.writeProfile === 1) throw new Error("offline");
      saved.set(uid, data);
    },
  });
  const input = {
    email: "vet@example.com", password: "secret123", name: "ليلى",
    accountType: "professional", specialty: "veterinarian", clinic,
  };
  await assert.rejects(state.service.register(input), /offline/);
  assert.equal(state.auth.currentUser.uid, "user-1");
  const pending = JSON.parse(state.entries.get("rifq:pending-profile:user-1"));
  assert.equal("password" in pending, false);
  const profile = await state.service.retry({ ...input, name: "اسم آخر" });
  assert.equal(profile.uid, "user-1");
  assert.equal(profile.name, "ليلى");
  assert.equal(state.calls.createUser, 1);
  assert.equal(state.calls.writeProfile, 2);
  assert.equal(state.entries.has("rifq:pending-profile:user-1"), false);
});

test("duplicate registration calls share one in-flight Auth creation", async () => {
  let releaseCreate;
  const state = fakeService({
    createUser: async (email) => {
      state.calls.createUser += 1;
      await new Promise(resolve => { releaseCreate = resolve; });
      const user = { uid: "user-1", email, displayName: null };
      state.auth.currentUser = user;
      return { user };
    },
  });
  const input = { email: "person@example.com", password: "secret123", name: "ليلى", accountType: "personal", specialty: null };
  const first = state.service.register(input);
  const second = state.service.register(input);
  assert.equal(first, second);
  releaseCreate();
  await Promise.all([first, second]);
  assert.equal(state.calls.createUser, 1);
  assert.equal(state.calls.writeProfile, 1);
});

test("existing profile is preserved instead of being replaced on retry", async () => {
  const existing = { ...profileFields({ uid: "user-1", email: "person@example.com" },
    { name: "الاسم الحالي", accountType: "personal" }, () => "time"), unrelatedField: "preserve" };
  const state = fakeService({ async getProfile() { return existing; } });
  state.auth.currentUser = { uid: "user-1", email: "person@example.com" };
  const result = await state.service.retry({
    name: "اسم جديد", accountType: "personal", specialty: null,
  });
  assert.equal(result, existing);
  assert.equal(state.calls.writeProfile, 0);
});

for (const specialty of [null, "veterinarian", "rescuer", "pet_shop"]) {
  test("successful registration redirects to main for " + (specialty || "personal"), async () => {
    const { service, auth, calls, entries } = fakeService();
    const profile = await service.register({
      name: "ليلى", email: "person@example.com", password: "test-password",
      accountType: specialty ? "professional" : "personal", specialty,
      ...(specialty === "veterinarian" ? { clinic } : {}),
    });
    assert.equal(profile.specialty, specialty);
    assert.equal("clinic" in profile, specialty === "veterinarian");
    assert.equal(profile.verificationStatus, specialty ? "pending" : "not_required");
    assert.equal(registrationRoute({ user: auth.currentUser, profileStatus: "ready", profile }), "main");
    assert.equal(calls.createUser, 1);
    assert.equal(calls.writeProfile, 1);
    assert.equal(entries.has("rifq:pending-profile:user-1"), false);
  });
}

test("denied preflight survives restart, sign-out and same-user sign-in without another Auth account", async t => {
  const log = t.mock.method(console, "error", () => {});
  const state = fakeService({
    async getProfile() { throw Object.assign(new Error("denied"), { code: "permission-denied" }); },
  });
  const input = {
    name: "ليلى", accountType: "professional", specialty: "veterinarian", clinic,
    password: "never-persist", confirmPassword: "never-persist", email: "person@example.com",
  };
  await assert.rejects(state.service.register(input), /denied/);
  assert.equal(state.calls.writeProfile, 0);
  const detail = log.mock.calls[0].arguments[1];
  assert.equal(detail.operation, "getDocFromServer");
  assert.equal(detail.path, "users/user-1");
  assert.equal(detail.code, "permission-denied");
  assert.ok(!JSON.stringify(detail).includes(input.password));
  const storage = {
    async getItem(key) { return state.entries.get(key); },
    async setItem(key, value) { state.entries.set(key, value); },
    async removeItem(key) { state.entries.delete(key); },
  };
  assert.deepEqual(JSON.parse(await storage.getItem("rifq:pending-profile:user-1")), normalizeRegistration(input));
  const restarted = fakeService({ storage });
  const user = state.auth.currentUser;
  assert.equal(await restarted.service.loadPending("other"), null);
  await assert.rejects(restarted.service.retry(), /تسجيل الدخول/);
  restarted.auth.currentUser = user;
  const signupDraft = await restarted.service.loadPending(user.uid);
  assert.deepEqual(signupDraft, normalizeRegistration(input));
  assert.equal(registrationRoute({ user, signupDraft }), "signup");
  const profile = await restarted.service.retry();
  assert.equal(profile.uid, user.uid);
  assert.deepEqual(profile.clinic, clinic);
  assert.equal(restarted.calls.createUser, 0);
  assert.equal(restarted.calls.writeProfile, 1);
  assert.equal(await restarted.service.loadPending(user.uid), null);
});

test("sign-out during preflight cancels the write and preserves the draft", async () => {
  const state = fakeService({ async getProfile() { state.auth.currentUser = null; return null; } });
  await assert.rejects(state.service.register({
    name: "ليلى", accountType: "personal", email: "a@example.com", password: "test123",
  }), /جلسة/);
  assert.equal(state.calls.writeProfile, 0);
  assert.ok(await state.service.loadPending("user-1"));
  assert.equal(registrationRoute({ user: state.auth.currentUser }), "login");
});

test("retired drafts keep the name and require an explicit new choice on the existing UID", async () => {
  for (const specialty of ["dangerous_animal_specialist", "unsupported"]) {
    const { service, auth, calls, entries } = fakeService();
    const user = { uid: "user-1", email: "person@example.com" };
    auth.currentUser = user;
    entries.set("rifq:pending-profile:user-1", JSON.stringify({
      name: "ليلى", accountType: "professional", specialty,
    }));
    const signupDraft = await service.loadPending(user.uid);
    assert.deepEqual(signupDraft, { needsAccountType: true, name: "ليلى" });
    assert.equal(registrationRoute({ user, signupDraft }), "accountType");
    await assert.rejects(service.retry());
    assert.equal(calls.writeProfile, 0);
    const profile = await service.retry({ name: signupDraft.name, accountType: "personal" });
    assert.equal(profile.uid, user.uid);
    assert.equal(profile.specialty, null);
    assert.equal(calls.createUser, 0);
    assert.equal(calls.writeProfile, 1);
    assert.equal(await service.loadPending(user.uid), null);
  }
});

for (const specialty of ["rescuer", "pet_shop"]) {
  test(specialty + " drafts restore and retry without clinic or client-supplied privileges", async () => {
    const { service, auth, calls, entries } = fakeService();
    auth.currentUser = { uid: "user-1", email: "person@example.com" };
    const draft = { name: "ليلى", accountType: "professional", specialty };
    const key = "rifq:pending-profile:user-1";
    entries.set(key, JSON.stringify({ ...draft, clinic, verificationStatus: "verified", role: "admin" }));
    assert.deepEqual(await service.loadPending("user-1"), draft);
    const profile = await service.retry();
    assert.equal(profile.specialty, specialty);
    assert.equal(profile.verificationStatus, "pending");
    assert.equal("clinic" in profile, false);
    assert.equal("role" in profile, false);
    assert.equal(calls.createUser, 0);
    assert.equal(calls.writeProfile, 1);
    assert.equal(entries.has(key), false);
  });
}
