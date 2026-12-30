import { day } from "./metrics.mjs";

const stamp = (value) => Number.isFinite(value) && value > 0;
const unique = (docs) => new Map(docs.map((d) => [d.id, d]));
const kinds = new Set(["transport", "rescue", "veterinary", "supplies", "shelter", "other"]);

// Only bound, independently recorded answers qualify.
export function compile(source, review) {
  const rows = [],
    members = new Map(),
    tokens = new Map();
  const exclude = new Set(review.exclude);
  function credit(uid, key) {
    if (!members.has(uid)) members.set(uid, { cases: 0, rescues: 0, adoptions: 0, reunions: 0 });
    members.get(uid)[key]++;
  }
  function event(type, time) {
    rows.push({ type, date: day(time) });
  }
  for (const [id, r] of unique(source.sos)) {
    if (
      !stamp(r.createdAt) ||
      !r.ownerId ||
      r.hidden ||
      exclude.has("sos/" + id) ||
      !["active", "in_progress", "resolved"].includes(r.status) ||
      r.outcome === "unnecessary"
    )
      continue;
    const closed = r.status === "resolved" && stamp(r.resolvedAt) && r.resolvedAt >= r.createdAt;
    const decision = Object.hasOwn(review.sos, id) ? review.sos[id] : null;
    const approved = closed && r.outcome === "rescued" && decision?.rescued === true;
    const valid = [...unique(r.offers).values()].filter(
      (o) =>
        o.helperId &&
        o.id === o.helperId &&
        o.id !== r.ownerId &&
        kinds.has(o.assistanceType) &&
        stamp(o.createdAt) &&
        o.createdAt >= r.createdAt &&
        (!closed || o.createdAt <= r.resolvedAt) &&
        !exclude.has("sos/" + id + "/offers/" + o.id),
    );
    const saved = approved && valid.some(o => o.confirmed && decision.helpers.includes(o.id));
    const first = valid.reduce((t, o) => Math.min(t, o.createdAt), Infinity);
    rows.push({
      type: "sos",
      date: day(r.createdAt),
      delay: valid.length ? first - r.createdAt : null,
      saved,
    });
    if (!closed) continue;
    const helpers = [];
    for (const { id: uid, confirmed } of valid) {
      if (!saved || !confirmed || !decision?.helpers?.includes(uid)) continue;
      if (!tokens.has(uid)) tokens.set(uid, tokens.size + 1);
      helpers.push(tokens.get(uid));
      credit(uid, "cases");
      if (saved) credit(uid, "rescues");
    }
    if (saved) event("rescues", r.resolvedAt);
    rows.push({
      type: "closure",
      date: day(r.resolvedAt),
      helpers,
      result: saved ? "successful" : decision?.failed ? "unsuccessful" : "unknown",
    });
  }
  const requests = unique(source.adoptionRequests);
  for (const [id, l] of unique(source.adoptionListings)) {
    const a = requests.get(l.acceptedRequestId);
    if (
      l.status !== "adopted" ||
      !review.adoptions.includes(id) ||
      !l.ownerId ||
      !a?.applicantId ||
      a.status !== "accepted" ||
      a.listingId !== id ||
      a.ownerId !== l.ownerId ||
      a.applicantId === l.ownerId ||
      !stamp(l.updatedAt) ||
      !stamp(a.updatedAt) ||
      a.updatedAt > l.updatedAt
    )
      continue;
    event("adoptions", l.updatedAt);
    credit(a.applicantId, "adoptions");
    credit(l.ownerId, "adoptions");
  }
  for (const [id, v] of unique(source.veterinaryAppointments)) {
    if (
      v.status === "completed" &&
      v.ownerId &&
      v.veterinarianId &&
      v.ownerId !== v.veterinarianId &&
      stamp(v.acceptedAt) &&
      stamp(v.appointmentDateTime) &&
      stamp(v.completedAt) &&
      v.acceptedAt <= v.appointmentDateTime &&
      v.appointmentDateTime <= v.completedAt &&
      !exclude.has("veterinaryAppointments/" + id)
    )
      event("care", v.completedAt);
  }
  const lost = unique(source.lostFoundReports),
    used = new Set();
  for (const ids of review.reunions) {
    if (!Array.isArray(ids) || !ids.length) throw Error("Invalid reunion group");
    const reports = ids.map((id) => lost.get(id));
    for (const r of reports) {
      if (
        !r?.ownerId ||
        used.has(r.id) ||
        r.status !== "closed" ||
        r.outcome !== "reunited" ||
        !stamp(r.closedAt) ||
        !stamp(r.createdAt) ||
        r.closedAt < r.createdAt
      )
        throw Error("Unverified or repeated reunion");
      used.add(r.id);
    }
    event("reunions", Math.min(...reports.map((r) => r.closedAt)));
    for (const uid of new Set(reports.map((r) => r.ownerId))) credit(uid, "reunions");
  }
  return { rows, members };
}
