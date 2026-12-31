const cache = new Map();
let pending = false;
let last = 0;
export async function findPlaces(input, geocode, reverse) {
  const term = input.trim().replace(/\s+/g, " ");
  if (!term || !/\p{L}/u.test(term)) return [];
  const key = term.toLowerCase();
  if (cache.has(key)) return cache.get(key);
  if (pending || Date.now() - last < 1200) throw new Error("busy");
  pending = true;
  last = Date.now();
  try {
    const query = /الأردن|الاردن|jordan/i.test(term)
      ? term
      : term + (/[ء-ي]/.test(term) ? "، الأردن" : ", Jordan");
    const points = await geocode(query);
    if (!Array.isArray(points)) return [];
    const results = [];
    for (const { latitude, longitude } of points.slice(0, 3)) {
      if (
        !Number.isFinite(latitude) ||
        Math.abs(latitude) > 90 ||
        !Number.isFinite(longitude) ||
        Math.abs(longitude) > 180
      )
        continue;
      const point = { latitude, longitude };
      const [address] = await reverse(point).catch(() => []);
      const label =
        [
          ...new Set(
            [address?.name, address?.district, address?.city, address?.region, address?.country].filter(
              (v) => v && /\p{L}/u.test(v),
            ),
          ),
        ].join("، ") || query;
      results.push({ point, label });
    }
    if (cache.size >= 30) cache.delete(cache.keys().next().value);
    if (results.length) cache.set(key, results);
    return results;
  } finally {
    pending = false;
  }
}
