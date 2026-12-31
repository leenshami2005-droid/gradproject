import { requiredClinic } from "../../veterinarian/utils/clinic.js";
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
      || (!eligibleForSubmission(profile.verificationStatus) && !(profile.verificationStatus==="verified" && values.clinic))
      || (previous && (previous.ownerId !== uid || previous.status !== profile.verificationStatus))) throw new Error("ineligible");
    const clinic=requiredClinic(values.clinic || profile.clinic);
    if (previous && JSON.stringify(previous.clinic)===JSON.stringify(clinic) && previous.practiceLicenseNumber === numbers.practiceLicenseNumber &&
      previous.clinicLicenseNumber === numbers.clinicLicenseNumber) throw new Error("unchanged");

    transaction.set(requestRef, {
      ownerId: uid, specialty: "veterinarian", ...numbers, clinic, status: "pending",
      rejectionReason: null, submittedAt: serverTimestamp(), updatedAt: serverTimestamp(),
    });
    if(profile.verificationStatus==="verified"){
      transaction.delete(doc(db,"publicClinics",uid));
      transaction.set(doc(db,"badgeBlocks",uid),{blocked:true});
    }
    transaction.update(profileRef, { verificationStatus: "pending", updatedAt: serverTimestamp() });
  });
}
