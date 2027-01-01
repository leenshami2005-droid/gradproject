import { requiredClinic } from "../../veterinarian/utils/clinic.js";
import { doc, runTransaction, serverTimestamp } from "firebase/firestore";
import { licenseFields } from "../utils/verification.js";
import { qualifications } from "../../rescuer/cases.js";

export async function editPending(db, uid, original, draft) {
  const fields = original.specialty === "veterinarian" ? {...licenseFields(draft),clinic:requiredClinic(draft.clinic || original.clinic)} : qualifications(draft);
  const ref = doc(db, "verificationRequests", uid);
  await runTransaction(db, async tx => {
    const current = (await tx.get(ref)).data();
    if (current?.ownerId !== uid || current.status !== "pending" ||
        current.specialty !== original.specialty || !current.updatedAt.isEqual(original.updatedAt)) {
      throw new Error("تغيّر الطلب. أعد فتحه لمراجعة أحدث البيانات.");
    }
    if (Object.keys(fields).every(key => JSON.stringify(fields[key]) === JSON.stringify(current[key]))) {
      throw new Error("عدّل بيانات الطلب قبل الحفظ.");
    }
    tx.update(ref, { ...fields, updatedAt: serverTimestamp() });
  });
}
