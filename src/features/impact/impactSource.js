import { doc, onSnapshot } from "firebase/firestore";
import { day, parseImpact } from "./metrics.js";

export function impactSource(path, demo, uid) {
  if (path === "impact/admin" || path === "impact/public") return demo ? "demo" : "server";
  return uid && path === "impactMembers/" + uid ? "member" : "denied";
}

export function readImpact(path, snapshot) {
  if (!snapshot.exists()) return { missing: true };
  const { asOf, payload } = snapshot.data();
  const instant = asOf.toMillis();
  const time = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Amman", hour: "2-digit", minute: "2-digit",
  }).format(instant);
  return { data: parseImpact(path, payload), date: day(instant), time };
}

// Only server-confirmed publisher documents can award credit.
export function watchMember(db, uid, receive) {
  return watchPublished(db, "impactMembers/" + uid, receive);
}

export function watchPublished(db, path, receive) {
  const timeout = setTimeout(() => receive({ error: "network" }), 15000);
  const stop = onSnapshot(doc(db, path), { includeMetadataChanges: true }, snapshot => {
    if (snapshot.metadata.fromCache || snapshot.metadata.hasPendingWrites) return;
    clearTimeout(timeout);
    try {
      receive({ ...readImpact(path, snapshot), stats: snapshot.data()?.stats });
    } catch {
      receive({ error: "invalid" });
    }
  }, error => {
    clearTimeout(timeout);
    receive({ error: impactError(error) });
  });
  return () => {
    clearTimeout(timeout);
    stop();
  };
}

export function impactError(error) {
  switch (error?.code) {
    case "permission-denied": return "permission";
    case "unauthenticated": return "auth";
    case "unavailable":
    case "deadline-exceeded": return "network";
    case "failed-precondition": return "configuration";
    default: return "unknown";
  }
}

export const impactMessages = {
  permission: "لا تملك صلاحية قراءة هذه الإحصائيات.",
  auth: "سجّل الدخول مجددًا لعرض الإحصائيات.",
  network: "تعذّر الاتصال بالخادم. تحقّق من اتصالك وحاول مجددًا.",
  configuration: "إعدادات قاعدة البيانات غير مكتملة.",
  invalid: "بيانات الإحصائيات المنشورة غير صالحة.",
  unknown: "تعذّر تحميل الإحصائيات. حاول مرة أخرى.",
};
