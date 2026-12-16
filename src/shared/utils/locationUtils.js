export function calculateDistance(location1, location2) {
  const R = 6371;

  const toRad = (degree) => degree * Math.PI / 180;

  const dLat = toRad(location2.latitude - location1.latitude);
  const dLon = toRad(location2.longitude - location1.longitude);

  const lat1 = toRad(location1.latitude);
  const lat2 = toRad(location2.latitude);

  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) *
    Math.cos(lat2) *
    Math.sin(dLon / 2) ** 2;

  const c = 2 * Math.asin(Math.sqrt(Math.min(1, a)));

  return R * c;
}
export function sortByDistance(items, userLocation) {
  if (!userLocation) return items;

  return items
    .map((item) => ({
      ...item,
      distance: item.location
        ? calculateDistance(userLocation, item.location)
        : Infinity,
    }))
    .sort((a, b) => a.distance - b.distance);
}