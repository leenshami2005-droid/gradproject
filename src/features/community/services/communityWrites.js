import { doc, getDocFromServer, runTransaction, serverTimestamp, writeBatch } from "firebase/firestore";

// No contact information is copied into a post or a visibility document.
export function saveContact(db, uid, { whatsappNumber, allowWhatsApp }) {
  const batch = writeBatch(db);
  batch.set(doc(db, "communityContacts", uid), {
    uid, whatsappNumber, allowWhatsApp, updatedAt: serverTimestamp(),
  });
  batch.set(doc(db, "communityVisibility", uid), { enabled: allowWhatsApp });
  return batch.commit();
}

export function removePost(db, id) {
  const batch = writeBatch(db);
  batch.delete(doc(db, "communityPosts", id));
  batch.set(doc(db, "communityDeleted", id), { deletedAt: serverTimestamp() });
  return batch.commit();
}

// Both devices may request "like" concurrently. Set the desired state on retry.
export async function setLike(db, uid, postId, liked) {
  const parentRef = doc(db, "communityPosts", postId);
  const likeRef = doc(parentRef, "likes", uid);
  await runTransaction(db, async transaction => {
    const [postSnapshot, likeSnapshot] = await Promise.all([
      transaction.get(parentRef),
      transaction.get(likeRef),
    ]);
    if (!postSnapshot.exists()) throw new Error("لم يعد هذا المنشور متاحًا.");
    if (liked === likeSnapshot.exists()) return;
    if (!liked) {
      transaction.delete(likeRef);
    } else {
      transaction.set(likeRef, { userId: uid, createdAt: serverTimestamp() });
    }
  }).catch(async error => {
    // A competing write may satisfy the request before rules evaluate our commit.
    if (!["permission-denied", "aborted"].includes(error.code)) throw error;
    const actual = await getDocFromServer(likeRef);
    if (actual.exists() !== liked) throw error;
  });
}

export async function submitReport(db, uid, postId, report) {
  const parentRef = doc(db, "communityPosts", postId);
  const ref = doc(parentRef, "reports", uid);
  await runTransaction(db, async transaction => {
    const [postSnapshot, reportSnapshot] = await Promise.all([
      transaction.get(parentRef),
      transaction.get(ref),
    ]);
    if (!postSnapshot.exists()) throw new Error("لم يعد هذا المنشور متاحًا.");
    if (reportSnapshot.exists()) throw new Error("سبق أن أبلغت عن هذا المنشور.");
    // Keep a private, immutable copy of exactly what was reported.
    transaction.set(doc(db, "communityEvidence", postId, "items", uid), postSnapshot.data());
    transaction.set(ref, {
      reporterId: uid,
      reason: report.reason,
      explanation: report.explanation,
      status: "pending",
      createdAt: serverTimestamp(),
    });
  });
}
