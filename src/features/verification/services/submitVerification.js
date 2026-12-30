import { doc, runTransaction, serverTimestamp } from "firebase/firestore";
import { eligibleForSubmission, licenseFields } from "../utils/verification.js";

export async function submitVerification(db, uid, values) {
  const numbers = licenseFields(values);
  const profileRef = doc(db, "users", uid);
  const requestRef = doc(db, "verificationRequests", uid);
  await runTransaction(db, async transaction => {
    const profile = (await transaction.get(profileRef)).data();
    const previous = (await transaction.get(requestRef)).data();
    if (profile?.uid !== uid || profile.accountType !== "professional" || profile.specialty !== "veterinarian"
      || !eligibleForSubmission(profile.verificationStatus)
      || (previous && (previous.ownerId !== uid || previous.status !== "rejected" ||
        profile.verificationStatus !== "rejected"))) throw new Error("ineligible");
    if (previous && previous.practiceLicenseNumber === numbers.practiceLicenseNumber &&
      previous.clinicLicenseNumber === numbers.clinicLicenseNumber) throw new Error("unchanged");

    transaction.set(requestRef, {
      ownerId: uid, specialty: "veterinarian", ...numbers, status: "pending",
      rejectionReason: null, submittedAt: serverTimestamp(), updatedAt: serverTimestamp(),
    });
    transaction.update(profileRef, { verificationStatus: "pending", updatedAt: serverTimestamp() });
  });
}
