import assert from "node:assert/strict";
import test from "node:test";
import { initializeApp, deleteApp } from "firebase/app";
import {
  serverTimestamp,
  updateDoc,
  connectFirestoreEmulator,
  getFirestore,
  getDocFromServer,
  setDoc,
  doc,
  getDocsFromServer,
  collection,
  setLogLevel,
} from "firebase/firestore";

const host = process.env.FIRESTORE_EMULATOR_HOST;
assert.match(host ?? "", /^127\.0\.0\.1:\d+$/);
setLogLevel("silent");
for (const uid of [null, "member"])
  test("impact isolation for " + (uid || "guest"), async () => {
    const app = initializeApp({ projectId: "demo-rifq" }, uid || "guest");
    const db = getFirestore(app);
    connectFirestoreEmulator(
      db,
      "127.0.0.1",
      Number(host.split(":")[1]),
      uid ? { mockUserToken: { sub: uid } } : {},
    );
    const denied = (p) => assert.rejects(p, { code: "permission-denied" });
    try {
      for (const path of ["impact/public", "impact/admin", "impactMembers/member", "impactMembers/other"]) {
        await denied(setDoc(doc(db, path), { payload: "forged" }));
        const get = getDocFromServer(doc(db, path));
        if (uid && ["impact/public", "impactMembers/member"].includes(path)) await get;
        else await denied(get);
      }
      for (const path of ["impact", "impactMembers"]) await denied(getDocsFromServer(collection(db, path)));
    } finally {
      await deleteApp(app);
    }
  });

test("only owners can record supported closure reasons once", async () => {
  const uid = "owner" + Date.now();
  function connect(id) {
    const app = initializeApp({ projectId: "demo-rifq" }, id);
    const db = getFirestore(app);
    connectFirestoreEmulator(db, "127.0.0.1", Number(host.split(":")[1]), {
      mockUserToken: { sub: id, email: id + "@example.com" },
    });
    return db;
  }
  const db = connect(uid),
    other = connect(uid + "x");
  try {
    await setDoc(doc(db, "users", uid), {
      uid,
      email: uid + "@example.com",
      name: "Owner",
      accountType: "personal",
      specialty: null,
      verificationStatus: "not_required",
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    for (const sos of [true, false]) {
      const path = (sos ? "sos/" : "lostFoundReports/") + uid;
      const ref = doc(db, path);
      await setDoc(ref, {
        ownerId: uid,
        status: "active",
        createdAt: serverTimestamp(),
        description: "Example",
        ...(sos
          ? { caseType: "sick", location: { latitude: 1, longitude: 2 }, whatsappNumber: "+962791234567" }
          : {
              kind: "lost",
              type: "cat",
              name: "Example",
              area: "area",
              eventDate: "2026-01-01",
              phone: "+962791234567",
            }),
      });
      const fields = sos
        ? { status: "resolved", outcome: "rescued", resolvedAt: serverTimestamp() }
        : { status: "closed", outcome: "reunited", closedAt: serverTimestamp() };
      await assert.rejects(updateDoc(doc(other, path), fields), { code: "permission-denied" });
      await assert.rejects(updateDoc(ref, { ...fields, outcome: "invalid" }), { code: "permission-denied" });
      if (!sos) {
        // Reunion requires the paired vote transaction. An owner may close unmatched.
        await assert.rejects(updateDoc(ref, fields), { code: "permission-denied" });
        fields.outcome = "unmatched";
      }
      await updateDoc(ref, fields);
      await assert.rejects(updateDoc(ref, { ...fields, outcome: "other" }), { code: "permission-denied" });
    }
  } finally {
    await Promise.all([db, other].map((client) => deleteApp(client.app)));
  }
});
