const calendar = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Amman",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});
export const day = (ms) => calendar.format(new Date(ms)).split("/").reverse().join("-");
export const shift = (date, n) => new Date(Date.parse(date) + n * 86400000).toISOString().slice(0, 10);
export const validDay = (date) =>
  /^\d{4}-\d\d-\d\d$/.test(date) && Number.isFinite(Date.parse(date)) && shift(date, 0) === date;
export const outcomes = ["rescues", "care", "adoptions", "reunions"];

export function measure(rows, from = "", to = "9999-12-31") {
  const totals = { rescues: 0, care: 0, adoptions: 0, reunions: 0, contributions: 0 };
  const helpers = new Set(),
    daily = new Map(),
    cohorts = new Map();
  let reports = 0,
    answered = 0,
    elapsed = 0,
    unsuccessful = 0,
    unknown = 0;
  for (const row of rows) {
    if (row.date < from || row.date > to) continue;
    if (row.type === "sos") {
      reports++;
      const bucket = cohorts.get(row.date) || [0, 0, 0];
      bucket[0]++;
      if (row.delay != null) {
        answered++;
        elapsed += row.delay;
        bucket[1]++;
      }
      if (row.saved) bucket[2]++;
      cohorts.set(row.date, bucket);
    } else if (row.type === "closure") {
      if (row.result === "unknown") unknown++;
      if (row.result === "unsuccessful") unsuccessful++;
      for (const helper of row.helpers) {
        helpers.add(helper);
        totals.contributions++;
      }
    } else if (outcomes.includes(row.type)) {
      totals[row.type]++;
      daily.set(row.date, (daily.get(row.date) || 0) + 1);
    }
  }
  let cumulative = 0;
  const trend = [...daily.keys()].sort().map((date) => [date, (cumulative += daily.get(date))]);
  return {
    ...totals,
    helpers: helpers.size,
    trend,
    reports,
    answered,
    unknown,
    unsuccessful,
    cohorts: [...cohorts.keys()].sort().map((date) => [date, ...cohorts.get(date)]),
    rate: reports ? (100 * answered) / reports : null,
    average: answered ? elapsed / answered : null,
  };
}

export function publicSummary(rows) {
  const { rescues, care, adoptions, reunions, rate, helpers, contributions, trend } = measure(rows);
  return { rescues, care, adoptions, reunions, rate, helpers, contributions, trend };
}

export function groups(cohorts) {
  if (!cohorts.length) return [];
  const start = Date.parse(cohorts[0][0]);
  const days = 1 + (Date.parse(cohorts.at(-1)[0]) - start) / 86400000;
  const width = Math.ceil(days / 5);
  const buckets = Array.from({ length: Math.ceil(days / width) }, (_, i) => [
    shift(cohorts[0][0], i * width),
    0,
    0,
    0,
  ]);
  for (const [date, ...counts] of cohorts) {
    const bucket = buckets[Math.floor((Date.parse(date) - start) / 86400000 / width)];
    counts.forEach((value, i) => (bucket[i + 1] += value));
  }
  return buckets;
}

// Reject malformed snapshots before rendering charts or displaying partial totals.
export function parseImpact(path, payload) {
  const data = JSON.parse(payload);
  const count = value => Number.isSafeInteger(value) && value >= 0;
  const validRow = row => {
    if (!validDay(row?.date)) return false;
    if (row.type === "closure") return Array.isArray(row.helpers) && row.helpers.every(count);
    if (row.type === "sos") return row.delay === null || count(row.delay);
    return outcomes.includes(row.type);
  };
  const valid = path === "impact/admin"
    ? Array.isArray(data) && data.every(validRow)
    : path === "impact/public"
      ? [...outcomes, "helpers", "contributions"].every(k => count(data?.[k])) &&
        (data.rate === null || (Number.isFinite(data.rate) && data.rate >= 0 && data.rate <= 100)) &&
        Array.isArray(data.trend) && data.trend.every(point =>
          Array.isArray(point) && validDay(point[0]) && count(point[1]) && point[1] > 0)
      : ["cases", "rescues", "adoptions", "reunions"].every(k => count(data?.[k]));
  if (!valid) throw new Error("Invalid impact snapshot");
  return data;
}

export function cohortRanges(cohorts) {
  const buckets = groups(cohorts);
  return buckets.map(([start, ...counts], i) => ({
    start,
    end: buckets[i + 1] ? shift(buckets[i + 1][0], -1) : cohorts.at(-1)[0],
    counts,
  }));
}
