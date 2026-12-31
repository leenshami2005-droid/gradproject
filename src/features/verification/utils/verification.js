export const statusLabels = {
  unverified: "غير موثّق",
  pending: "قيد المراجعة",
  verified: "موثّق",
  revoked: "مسحوب التوثيق",
  rejected: "مرفوض",
};

export function eligibleForSubmission(status) {
  return status === "unverified" || status === "rejected";
}

export function canEditVerification(status) {
  return status === "pending" || eligibleForSubmission(status);
}

export function licenseError(value) {
  if (typeof value !== "string" || !value.trim()) return "هذا الرقم مطلوب.";
  if (value.trim().length > 80 || !/[0-9٠-٩۰-۹]/.test(value) || !/^[\p{L}\p{M}\p{N} ./_-]+$/u.test(value.trim())) {
    return "أدخل رقماً صالحاً يحتوي على خانة رقمية واحدة على الأقل.";
  }
  return "";
}

export function licenseFields(values) {
  const { practiceLicenseNumber, clinicLicenseNumber } = values;
  if (licenseError(practiceLicenseNumber) || licenseError(clinicLicenseNumber)) {
    throw new Error("invalid-license");
  }
  return { practiceLicenseNumber: practiceLicenseNumber.trim(), clinicLicenseNumber: clinicLicenseNumber.trim() };
}
