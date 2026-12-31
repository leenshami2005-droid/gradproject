import { doc, runTransaction, serverTimestamp } from "firebase/firestore";
import { qualifications } from "../../rescuer/cases.js";
import { requiredClinic } from "../../veterinarian/utils/clinic.js";
import { licenseFields } from "../utils/verification.js";

// Read both documents again inside the transaction. A concurrent submission or
// decision invalidates recovery. Existing applications use the versioned edit path.
export async function recoverPending(db, uid, specialty, draft) {
  const owner = doc(db, "users", uid);
  const request = doc(db, "verificationRequests", uid);
  const fields =
    specialty === "veterinarian"
      ? { ...licenseFields(draft), clinic: requiredClinic(draft.clinic) }
      : { ...qualifications(draft), approved: [] };
  await runTransaction(db, async (tx) => {
    const p = (await tx.get(owner)).data();
    if (
      p?.uid !== uid ||
      p.accountType !== "professional" ||
      p.specialty !== specialty ||
      !["veterinarian", "rescuer"].includes(specialty) ||
      p.verificationStatus !== "pending" ||
      (await tx.get(request)).exists()
    ) {
      throw new Error("تغيّرت حالة الطلب. افتح الملف المهني مجدداً.");
    }
    const at = serverTimestamp();
    tx.set(request, {
      ownerId: uid,
      specialty,
      ...fields,
      status: "pending",
      rejectionReason: null,
      submittedAt: at,
      updatedAt: at,
    });
    tx.set(doc(db, "badgeBlocks", uid), { blocked: true });
  });
}
