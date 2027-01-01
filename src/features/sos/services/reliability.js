import { canOffer } from "../utils/rescueOffers.js";
import {
  collection, doc, serverTimestamp, setDoc, runTransaction,
} from "firebase/firestore";
import { watchData } from "./watchData.js";
import { flagReasons, helperSummary, validSelections } from "../utils/reliability.js";

export async function resolveReport(db, uid, reportId, helpers = [], outcome = "other") {
  if (!uid || !validSelections(helpers, uid, ["rescued", "resolved"].includes(outcome))) throw new Error("Invalid assistance selection");
  const report = doc(db, "sos", reportId);
  const source = doc(collection(db, "sosClosures"));
  const offers = helpers.map(({ helperId }) => doc(report, "offers", helperId));
  // Withdrawal writes the offer and reads the parent. Put both in the
  // transaction read set before closing so contention is version-checked
  // by Firestore instead of first being discovered inside opposing rule gets.
  let firstOffers;
  await runTransaction(db, async tx => {
    await tx.get(report);
    const selected = await Promise.all(offers.map(ref => tx.get(ref)));
    // A retry must never transfer the original rating to a replacement offer.
    if (firstOffers && selected.some((snap, i) => snap.exists() &&
        !snap.data().createdAt?.isEqual(firstOffers[i].data()?.createdAt))) {
      throw new Error("Offer changed during closure");
    }
    firstOffers ??= selected;
    // Rules remain authoritative for ownership, lifecycle and missing offers.
    tx.update(report, { status: "resolved", outcome, resolvedAt: serverTimestamp() });
    if (helpers.length) {
      // Only the private binding knows which report this random result key belongs to.
      tx.set(doc(report, "closure", "receipt"), { key: source.id });
      tx.set(source, { reportId, ownerId: uid });
      for (const { helperId, stars = null, comment = "" } of helpers) {
        tx.set(doc(db, "helperStats", helperId, "results", source.id), {
          stars, rated: stars === null ? 0 : 1,
        });
        if (!["rescued", "resolved"].includes(outcome)) {
          tx.set(doc(db,"users",helperId,"assistanceReceipts",source.id),{reportId});
        } else {
          tx.set(doc(db, "sosVotes", source.id + "_" + helperId), {
            ownerId: uid, peerId: helperId, reportId, key: source.id,
            ownerYes: outcome === "rescued", votedAt: serverTimestamp(),
          });
        }
        if (comment.trim()) tx.set(doc(source, "comments", helperId), { comment: comment.trim() });
      }
    }
  });
}

export async function withdrawAssistance(db, uid, id) {
  if (!uid) throw new Error("Sign in required");
  const parent = doc(db, "sos", id);
  const ref = doc(parent, "offers", uid);
  await runTransaction(db, async transaction => {
    const report = await transaction.get(parent);
    if (!canOffer(report.data(), uid)) throw new Error("Withdrawal unavailable");
    const own = await transaction.get(ref);
    if (own.exists() && own.data().helperId === uid) {
      transaction.delete(ref);
      if (own.data().identityVersion===2) transaction.delete(doc(db,"users",uid,"assistance",id));
    }
  });
}

export async function submitFlag(db, uid, reportId, reason, explanation = "") {
  if (!uid || !Object.hasOwn(flagReasons, reason) || typeof explanation !== "string" || explanation.length > 500) {
    throw new Error("Invalid flag");
  }
  const ref = doc(db, "sos", reportId, "flags", uid);
  // One create-only document per helper. A second submit cannot overwrite the first.
  await setDoc(ref, { reason, explanation: explanation.trim(), status: "pending", createdAt: serverTimestamp() });
}

export function watchHelperStats(db, uid, ready, failed) {
  const baseline = doc(db, "helperStats", uid);
  let previous;
  let totals;
  function publish() {
    if (previous && totals) ready(helperSummary(totals, previous.data()));
  }
  const stopBaseline = watchData(baseline, "get " + baseline.path, snapshot => {
    previous = snapshot;
    publish();
  }, failed);
  const results = collection(baseline, "results");
  const stopResults = watchData(results, "list " + results.path, snapshot => {
    totals = { completedCount: snapshot.size, ratingCount: 0, ratingSum: 0 };
    snapshot.forEach(item => {
      const { stars } = item.data();
      if (stars != null) {
        totals.ratingCount++;
        totals.ratingSum += stars;
      }
    });
    publish();
  }, failed);
  return () => {
    stopBaseline();
    stopResults();
  };
}
