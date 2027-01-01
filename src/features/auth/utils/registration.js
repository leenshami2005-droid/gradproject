export const professionalSpecialties = [
  { id: "veterinarian", label: "طبيب بيطري", subtitle: "يشترط وجود عيادة بيطرية", icon: "🩺" },
  { id: "rescuer", label: "منقذ حيوانات", subtitle: "للعاملين في إنقاذ الحيوانات", icon: "🐾" },
];

export function isProfessionalSpecialty(value) {
  return professionalSpecialties.some(item => item.id === value);
}

export const accountTypes = {
  personal: "حساب شخصي",
  professional: "حساب مهني",
};

export function normalizeRegistration(input) {
  if (!input || !Object.hasOwn(accountTypes, input.accountType)) {
    throw new Error("يرجى اختيار نوع الحساب.");
  }

  if (input.accountType === "personal") {
    return {
      name: String(input.name ?? "").trim(),
      accountType: "personal",
      specialty: null,
    };
  }

  if (!isProfessionalSpecialty(input.specialty)) {
    throw new Error("يرجى اختيار نوع الحساب المهني.");
  }
  const registration = {
    name: String(input.name ?? "").trim(),
    accountType: "professional",
    specialty: input.specialty,
  };
  if (input.specialty !== "veterinarian") return registration;

  const clinicName = typeof input.clinic?.name === "string" ? input.clinic.name.trim() : "";
  const latitude = input.clinic?.location?.latitude;
  const longitude = input.clinic?.location?.longitude;
  if (!clinicName) throw new Error("يرجى إدخال اسم العيادة البيطرية.");
  if (clinicName.length > 100) throw new Error("اسم العيادة يجب ألا يتجاوز 100 حرف.");
  if (!validCoordinates(latitude, longitude)) {
    throw new Error("يرجى تحديد موقع العيادة على الخريطة.");
  }
  return {
    ...registration,
    clinic: { name: clinicName, location: { latitude, longitude }, ...(input.clinic.address?.trim() ? {address:input.clinic.address.trim().slice(0,250)} : {}) },
  };
}

export function validCoordinates(latitude, longitude) {
  return Number.isFinite(latitude) && latitude >= -90 && latitude <= 90
    && Number.isFinite(longitude) && longitude >= -180 && longitude <= 180;
}

export function specialtyLabel(specialty) {
  if (specialty === "pet_shop") return "صاحب متجر حيوانات (حساب سابق)";
  return professionalSpecialties.find(item => item.id === specialty)?.label ?? "";
}

export function profileFields(user, input, serverTimestamp) {
  const registration = normalizeRegistration(input);
  if (!user?.uid || !user.email) throw new Error("تعذّر التحقق من الحساب.");
  return {
    uid: user.uid,
    name: registration.name,
    email: user.email,
    accountType: registration.accountType,
    specialty: registration.specialty,
    verificationStatus: registration.accountType === "personal" ? "not_required" : "unverified",
    ...(registration.clinic ? { clinic: registration.clinic } : {}),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
}

export function completeProfile(profile, uid) {
  if (!uid || profile?.uid !== uid || !profile.email || !profile.createdAt || !profile.updatedAt) return false;
  try {
    // Only existing persisted profiles can use the retired specialty.
    const legacy = profile.accountType === "professional" && profile.specialty === "pet_shop";
    const normalized = legacy ? { name: String(profile.name ?? "").trim() } : normalizeRegistration(profile);
    if (!normalized.name || normalized.name.length > 80) return false;
    if (normalized.accountType === "personal") {
      return profile.specialty === null && profile.verificationStatus === "not_required";
    }
    return ["unverified", "pending", "verified", "rejected", "revoked"].includes(profile.verificationStatus);
  } catch {
    return false;
  }
}

export function registrationRoute(state) {
  if (!state.user) return "login";
  if (state.profileStatus === "ready" && completeProfile(state.profile, state.user.uid)) return "main";
  if (state.signupDraft?.needsAccountType && !state.profileError) return "accountType";
  return state.signupDraft || state.profileError ? "signup" : "accountType";
}

export function isProfileForCurrentUser(profileUid, currentUid) {
  return Boolean(currentUid && profileUid === currentUid);
}

export function isVeterinarian(profile) {
  return profile?.accountType === "professional" && profile.specialty === "veterinarian";
}
