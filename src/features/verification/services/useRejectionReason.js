import { useEffect, useState } from "react";
import { doc, onSnapshot } from "firebase/firestore";
import { db } from "../../../config/firebase";

export default function useRejectionReason({ uid, verificationStatus }) {
  const [result, setResult] = useState(null);
  useEffect(() => {
    if (!["rejected", "revoked"].includes(verificationStatus)) return;
    const unavailable = () => setResult({ uid, reason: "تعذّر عرض سبب الرفض. تواصل مع الدعم." });
    return onSnapshot(doc(db, "verificationRequests", uid), snapshot => {
      if (snapshot.metadata.hasPendingWrites) return;
      const request = snapshot.data();
      if (request?.ownerId !== uid || request.status !== verificationStatus ||
        typeof request.rejectionReason !== "string" || !request.rejectionReason.trim()) return unavailable();
      setResult({ uid, reason: request.rejectionReason });
    }, unavailable);
  }, [uid, verificationStatus]);
  if (!["rejected", "revoked"].includes(verificationStatus)) return "";
  return result?.uid === uid ? result.reason : "جارٍ تحميل سبب الرفض…";
}
