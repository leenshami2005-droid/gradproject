import { useCallback, useState } from "react";
import { useFocusEffect } from "@react-navigation/native";
import { db } from "../../../config/firebase";
import { watchHelperStats } from "../services/reliability";

export default function useHelperStats(uid) {
  const [result, setResult] = useState(null);
  useFocusEffect(useCallback(() => {
    if (!uid) return;
    setResult(null);
    return watchHelperStats(db, uid,
      summary => setResult({ uid, status: "ready", ...summary }),
      () => setResult({ uid, status: "error", label: "تعذّر تحميل التقييمات" }),
    );
  }, [uid]));
  return result && result.uid === uid ? result : { status: "loading", label: "جارٍ تحميل التقييمات…" };
}
