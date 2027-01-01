import {
  collection, doc, serverTimestamp, setDoc, writeBatch,
} from "firebase/firestore";
import { watchData } from "./watchData.js";
import { flagReasons, helperSummary, validSelections } from "../utils/reliability.js";

export async function resolveReport(db, uid, reportId, helpers = [], outcome = "other") {
  if (!uid || !validSelections(helpers, uid, ["rescued", "resolved"].includes(outcome))) throw new Error("Invalid assistance selection");
  const report = doc(db, "sos", reportId);
  // The rules check the owner, open status and offers at commit time.
  const batch = writeBatch(db);
  batch.update(report, { status: "resolved", outcome, resolvedAt: serverTimestamp() });
  if (helpers.length) {
    const source = doc(collection(db, "sosClosures"));
    // Only the private binding knows which report this random result key belongs to.
    batch.set(doc(report, "closure", "receipt"), { key: source.id });
    batch.set(source, { reportId, ownerId: uid });
    for (const { helperId, stars = null, comment = "" } of helpers) {
      batch.set(doc(db, "helperStats", helperId, "results", source.id), {
        stars, rated: stars === null ? 0 : 1,
      });
      if (!["rescued", "resolved"].includes(outcome)) {
        batch.set(doc(db,"users",helperId,"assistanceReceipts",source.id),{reportId});
      } else {
        batch.set(doc(db, "sosVotes", source.id + "_" + helperId), {
          ownerId: uid, peerId: helperId, reportId, key: source.id,
          ownerYes: outcome === "rescued", votedAt: serverTimestamp(),
        });
      }
      if (comment.trim()) batch.set(doc(source, "comments", helperId), { comment: comment.trim() });
    }
  }
  await batch.commit();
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
