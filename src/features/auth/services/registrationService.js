import { completeProfile, isProfessionalSpecialty, normalizeRegistration, profileFields } from "../utils/registration.js";

export function logProfileFailure(operation, uid, error, profile) {
  console.error("[registration] profile operation failed", {
    operation, path: "users/" + uid,
    code: error?.code ?? "unknown", message: error?.message,
    ...(profile && {
      accountType: profile.accountType, specialty: profile.specialty ?? null,
      fields: Object.keys(profile),
    }),
  });
}

const PENDING_KEY_PREFIX = "rifq:pending-profile:";

export function createRegistrationService({
  auth,
  storage,
  createUser,
  updateAuthProfile,
  getProfile,
  writeProfile,
  serverTimestamp,
}) {
  const operations = new Map();
  const pendingByUid = new Map();

  async function persistPending(uid, registration) {
    pendingByUid.set(uid, registration);
    await storage.setItem(PENDING_KEY_PREFIX + uid, JSON.stringify(registration));
  }

  async function readPending(uid) {
    if (pendingByUid.has(uid)) return pendingByUid.get(uid);
    const stored = await storage.getItem(PENDING_KEY_PREFIX + uid);
    if (!stored) return null;
    try {
      const saved = JSON.parse(stored);
      // A retired specialty requires an explicit new choice on the same Auth account.
      if (saved?.accountType === "professional" && !isProfessionalSpecialty(saved.specialty)) {
        return { needsAccountType: true, name: typeof saved.name === "string" ? saved.name : "" };
      }
      const registration = normalizeRegistration(saved);
      pendingByUid.set(uid, registration);
      return registration;
    } catch {
      throw new Error("تعذّر استعادة التسجيل غير المكتمل. يرجى المحاولة مجددًا.");
    }
  }

  async function clearPending(uid) {
    pendingByUid.delete(uid);
    try {
      await storage.removeItem(PENDING_KEY_PREFIX + uid);
    } catch {
      // The persisted Firestore profile is authoritative; auth hydration retries cleanup.
    }
  }

  async function complete(user, registration) {
    const normalized = normalizeRegistration(registration);
    if (!normalized.name || normalized.name.length > 80) {
      throw new Error("يرجى إدخال اسم صحيح لا يتجاوز 80 حرفًا.");
    }
    await persistPending(user.uid, normalized);
    let existing;
    try {
      existing = await getProfile(user.uid);
    } catch (error) {
      logProfileFailure("getDocFromServer", user.uid, error, normalized);
      throw error;
    }
    if (auth.currentUser?.uid !== user.uid) throw new Error("انتهت جلسة التسجيل.");
    if (existing) {
      if (!completeProfile(existing, user.uid)) throw new Error("ملف الحساب الموجود غير صالح.");
      await clearPending(user.uid);
      return existing;
    }

    if (user.displayName !== normalized.name) {
      await updateAuthProfile(user, { displayName: normalized.name });
    }
    const profile = profileFields(user, normalized, serverTimestamp);
    if (auth.currentUser?.uid !== user.uid) throw new Error("انتهت جلسة التسجيل.");
    try {
      await writeProfile(user.uid, profile);
    } catch (error) {
      logProfileFailure("setDoc", user.uid, error, profile);
      throw error;
    }
    await clearPending(user.uid);
    return profile;
  }

  function run(key, task) {
    if (operations.has(key)) return operations.get(key);
    const operation = task().finally(() => operations.delete(key));
    operations.set(key, operation);
    return operation;
  }

  return {
    register(input) {
      return run("create", async () => {
        if (auth.currentUser) throw new Error("لديك حساب مسجّل بالفعل.");
        const registration = normalizeRegistration(input);
        if (!registration.name || registration.name.length > 80) {
          throw new Error("يرجى إدخال اسم صحيح لا يتجاوز 80 حرفًا.");
        }
        if (!input.email?.trim() || !input.password) throw new Error("يرجى إدخال البريد وكلمة المرور.");
        const credential = await createUser(input.email.trim(), input.password);
        return complete(credential.user, registration);
      });
    },
    retry(input) {
      return run("retry:" + auth.currentUser?.uid, async () => {
        const user = auth.currentUser;
        if (!user) throw new Error("يرجى تسجيل الدخول لاستكمال إنشاء الحساب.");
        let registration;
        try {
          registration = await readPending(user.uid);
        } catch {
          registration = null;
        }
        if (!registration || registration.needsAccountType) registration = normalizeRegistration(input);
        return complete(user, registration);
      });
    },
    clearPending,
    async loadPending(uid) {
      return readPending(uid);
    },
  };
}
