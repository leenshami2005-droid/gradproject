import { doc, onSnapshot } from "firebase/firestore";
import { day, parseImpact } from "./metrics.js";

export function impactSource(path, demo, uid) {
  if (path === "impact/admin" || path === "impact/public") return demo ? "demo" : "server";
  return uid && path === "impactMembers/" + uid ? "member" : "denied";
}

export function readImpact(path, snapshot) {
  if (!snapshot.exists()) return { empty: true };
  const { asOf, payload } = snapshot.data();
  return { data: parseImpact(path, payload), date: day(asOf.toMillis()) };
}

// Only server-confirmed publisher documents can award credit.
export function watchMember(db, uid, receive) {
  return watchPublished(db, "impactMembers/" + uid, receive);
}

export function watchPublished(db, path, receive) {
  const fail = () => receive({ error: true });
  const timeout = setTimeout(fail, 15000);
  const stop = onSnapshot(doc(db, path), { includeMetadataChanges: true }, snapshot => {
    if (snapshot.metadata.fromCache || snapshot.metadata.hasPendingWrites) return;
    clearTimeout(timeout);
    try {
      receive({ ...readImpact(path, snapshot), stats: snapshot.data()?.stats });
    } catch {
      fail();
    }
  }, () => {
    clearTimeout(timeout);
    fail();
  });
  return () => {
    clearTimeout(timeout);
    stop();
  };
}
