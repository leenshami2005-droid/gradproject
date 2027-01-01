import { doc, runTransaction, serverTimestamp } from "firebase/firestore";

export function status(v) {
  if (typeof v.ownerYes !== "boolean" || typeof v.peerYes !== "boolean") return "pending";
  return v.ownerYes && v.peerYes ? "success" : "failed";
}

export function answer(db, uid, group, item, yes, first = false) {
  const ref = doc(db, group, item.id);
  return runTransaction(db, async tx => {
    const v = first ? item : (await tx.get(ref)).data();
    const field = uid === v.ownerId ? "ownerYes" : "peerYes";
    if (![v.ownerId, v.peerId ?? v.applicantId].includes(uid) || field in v)
      throw Error("Invalid participant or repeated vote");
    const update = { [field]: yes, votedAt: serverTimestamp() };
    if (first) {
      const { lost, found, ownerId, peerId } = v;
      tx.set(ref, { lost, found, ownerId, peerId, ...update });
    } else tx.update(ref, update);
    if (status({ ...v, ...update }) !== "success") return;
    if (group === "adoptionRequests") {
      tx.update(doc(db, "adoptionListings", v.listingId), { status: "adopted", updatedAt: serverTimestamp() });
    } else if (group === "reunionVotes") {
      for (const id of [v.lost, v.found]) tx.update(doc(db, "lostFoundReports", id), {
        status: "closed", outcome: "reunited", closedAt: serverTimestamp(), matchId: ref.id,
      });
    }
  });
}
