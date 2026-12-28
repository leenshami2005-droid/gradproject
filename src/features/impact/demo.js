import { day, shift, publicSummary } from "./metrics";

export function demoSnapshot(path) {
  const today = day(Date.now()),
    rows = [];
  for (let i = 0; i < 120; i++) {
    const date = shift(today, -i);
    const saved = i % 3 !== 0;
    rows.push({ date, type: "sos", delay: i % 5 === 0 ? null : (3 + (i % 17)) * 60000, saved });
    rows.push({
      date,
      type: "closure",
      result: saved ? "successful" : i % 2 ? "unknown" : "unsuccessful",
      helpers: saved ? [i % 31, (i + 9) % 31] : [],
    });
    if (saved) rows.push({ date, type: "rescues" });
    if (i % 2 === 0) rows.push({ date, type: "adoptions" });
    if (i % 4 === 0) rows.push({ date, type: "reunions" });
    if (i % 7 !== 0) rows.push({ date, type: "care" });
  }
  return path === "impact/public"
    ? publicSummary(rows)
    : path === "impact/admin"
      ? rows
      : { cases: 9, rescues: 7, adoptions: 2, reunions: 3 };
}
