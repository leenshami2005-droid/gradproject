export function verdict(v) {
  if (typeof v.ownerYes !== "boolean" || typeof v.peerYes !== "boolean") return "pending";
  return v.ownerYes && v.peerYes ? "success" : "failed";
}

// Inputs come from the same Firestore readTime. Never infer a missing vote.
export function evidence(source) {
  const review = { sos: Object.create(null), adoptions: [], reunions: [], exclude: [] };
  const requests = new Map(source.adoptionRequests.map(r => [r.id, r]));
  for (const listing of source.adoptionListings) {
    const r = requests.get(listing.acceptedRequestId);
    if (r && verdict(r) === "success" && r.votedAt === listing.updatedAt && r.votedAt >= r.updatedAt)
      review.adoptions.push(listing.id);
  }
  const reports = new Map(source.lostFoundReports.map(r => [r.id, r]));
  for (const v of source.reunionVotes) {
    const a = reports.get(v.lost), b = reports.get(v.found);
    if (verdict(v) === "success" && a?.kind === "lost" && b?.kind === "found" &&
        a.status === "closed" && b.status === "closed" && a.matchId === v.id && b.matchId === v.id &&
        a.closedAt === v.votedAt && b.closedAt === v.votedAt && a.ownerId === v.ownerId &&
        b.ownerId === v.peerId && a.ownerId !== b.ownerId)
      review.reunions.push([a.id, b.id]);
  }
  const votes = new Map(source.sosVotes.map(v => [v.id, v]));
  for (const r of source.sos) {
    const helpers = [];
    let failed = false, pending = false;
    for (const o of r.offers) {
      const v = votes.get(r.closureKey + "_" + o.id);
      if (!o.confirmed || !v || v.reportId !== r.id || v.key !== r.closureKey ||
          v.peerId !== o.helperId || v.ownerId !== r.ownerId || v.peerId === v.ownerId ||
          v.ownerYes !== (r.outcome === "rescued") || !(v.votedAt >= r.resolvedAt)) continue;
      const result = verdict(v);
      if (result === "success") helpers.push(o.id);
      if (result === "failed") failed = true;
      if (result === "pending") pending = true;
    }
    review.sos[r.id] = { helpers, rescued: helpers.length > 0, failed: failed && !pending };
  }
  return review;
}
