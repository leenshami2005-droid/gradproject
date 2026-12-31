import { day, shift, validDay, publicSummary } from "./metrics.js";

function unique(records) {
  const seen = new Map();
  for (const record of records) {
    if (typeof record.id !== "string" || !record.id.trim() || record.id !== record.id.trim())
      throw Error("Missing or invalid record ID");
    const prior = seen.get(record.id);
    if (prior && JSON.stringify(prior) !== JSON.stringify(record))
      throw Error("Conflicting demo records: " + record.id);
    seen.set(record.id, record);
  }
  return seen.values();
}

// Slide the whole calendar together. No reports are generated at runtime.
export function demoRows(data, today = day(Date.now())) {
  if (!validDay(data.referenceDate)) throw Error("Invalid referenceDate");
  const offset = (Date.parse(today) - Date.parse(data.referenceDate)) / 86400000;
  function date(value) {
    if (!validDay(value) || value > data.referenceDate) throw Error("Invalid demo date: " + value);
    return shift(value, offset);
  }
  const rows = [];
  for (const report of unique(data.sos)) {
    const { outcome, firstResponseMinutes: minutes, confirmedHelperIds, closedDate } = report;
    const created = date(report.createdDate);
    const open = outcome === "open";
    const saved = outcome === "rescued";
    if (!["open", "rescued", "unsuccessful"].includes(outcome) ||
        (minutes !== null && (!Number.isSafeInteger(minutes) || minutes < 0)) ||
        !Array.isArray(confirmedHelperIds) ||
        confirmedHelperIds.some(id => typeof id !== "string" || !id.trim() || id !== id.trim()) ||
        (confirmedHelperIds.length && (open || minutes === null)) ||
        (open && closedDate !== null)) throw Error("Invalid SOS: " + report.id);

    rows.push({ type: "sos", date: created, delay: minutes === null ? null : minutes * 60000, saved });
    if (open) continue;
    const closed = date(closedDate);
    if (closed < created || (minutes !== null && minutes * 60000 >= Date.parse(closed) - Date.parse(created) + 86400000))
      throw Error("Invalid SOS timeline: " + report.id);
    rows.push({ type: "closure", date: closed, helpers: [...new Set(confirmedHelperIds)],
      result: saved ? "successful" : "unsuccessful" });
    if (saved) rows.push({ type: "rescues", date: closed });
  }
  for (const [records, type, success, other] of [
    [data.adoptions, "adoptions", "adopted", ["pending", "cancelled"]],
    [data.lostPets, "reunions", "reunited", ["missing", "not_found"]],
    [data.appointments, "care", "completed", ["scheduled", "cancelled"]],
  ]) {
    for (const record of unique(records)) {
      const when = date(record.date);
      if (record.status === success) rows.push({ type, date: when });
      else if (!other.includes(record.status)) throw Error("Invalid status: " + record.id);
    }
  }
  return rows;
}

export function demoSnapshot(path, data, today) {
  if (path === "impact/admin") return demoRows(data, today);
  if (path === "impact/public") return publicSummary(demoRows(data, today));
  throw Error("No personal demo data");
}
