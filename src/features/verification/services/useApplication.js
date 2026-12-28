import { useMemo } from "react";
import { doc } from "firebase/firestore";
import { db } from "../../../config/firebase";
import { useRecords } from "../../rescuer/Controls";

export default function useApplication(uid) {
  return useRecords(useMemo(() => uid ? doc(db, "verificationRequests", uid) : null, [uid]));
}
