// Pure helpers for commute routes, no React or Firebase, so `node utils/routes.test.js` can check them.
//
// Route shape:
// { id, title, label, start, end, passing: [stop], dropId, fares: { end: [{ transport, commuter, amount }] } }
// start / end / stop = { name, latitude, longitude }, passing stops also have an id.
// dropId = the passing spot where a commute's ride gets off, null = the real end. A saved spot never
// has one. A spot has one set of fares, also for its passing spots. Spots saved by an earlier version may
// still hold others under a passing spot's id.
export const TRANSPORTS = ['Jeep', 'Bus'];
export const COMMUTERS = ['Regular', 'Student', 'PWD'];

export const hasPin = (p) => p?.latitude != null && p?.longitude != null;

const dropIndex = (route) => route.passing.findIndex((p) => p.id === route.dropId);

export const faresOf = (route) => (route.fares.end?.length
  ? route.fares.end
  : Object.values(route.fares).find((list) => list.length) ?? []);

export const destination = (route) => route.passing[dropIndex(route)] ?? route.end;

// Pins from the start to the chosen end, in riding order.
export function linePoints(route) {
  const i = dropIndex(route);
  const stops = i >= 0 ? route.passing.slice(0, i + 1) : [...route.passing, route.end];
  return [route.start, ...stops].filter(hasPin);
}

export function transportsOf(route) {
  const used = new Set(faresOf(route).map((f) => f.transport));
  return TRANSPORTS.filter((t) => used.has(t));
}

// Null = not known yet (shown as "?").
export const fareFor = (route, transport, commuter) =>
  faresOf(route).find((f) => f.transport === transport && f.commuter === commuter)?.amount ?? null;

export function priceRange(route) {
  const known = faresOf(route).map((f) => f.amount).filter((a) => a != null);
  if (!known.length) return '₱?';
  const min = Math.min(...known);
  const max = Math.max(...known);
  return min === max ? `₱${min}` : `₱${min} – ₱${max}`;
}

const norm = (s) => s.trim().replace(/\s+/g, ' ');

export const makeLabel = (a, b) => (norm(a) && norm(b) ? `${norm(a)} - ${norm(b)}` : '');

// Reuses an existing label's spelling so "mansilingan - central market" doesn't become a second label.
export const matchLabel = (label, existing) =>
  existing.find((l) => l.toLowerCase() === label.toLowerCase()) ?? label;

export const labelsOf = (routes) => [...new Set(routes.map((r) => r.label))].sort();

// "" -> null (unknown), "12.50" -> 12.5, anything else -> NaN
export function parseAmount(text) {
  const t = String(text ?? '').trim();
  if (!t) return null;
  return /^\d+(\.\d{1,2})?$/.test(t) ? Number(t) : NaN;
}

// Returns the first problem as a sentence for the user, or null.
export function validateRoute(route) {
  if (!route.title.trim()) return 'Give the spot a title.';
  if (!route.label) return 'Choose or create a Route Label.';
  if (!hasPin(route.start) && !hasPin(route.end)) return 'Pin a start or an end on the map.';
  for (const [key, name] of [['start', 'start'], ['end', 'end']]) {
    if (hasPin(route[key]) && !route[key].name.trim()) return `Name the ${name}.`;
    if (!hasPin(route[key]) && route[key]?.name.trim()) return `Pin the ${name} on the map.`;
  }
  for (const p of route.passing) {
    if (!p.name.trim()) return 'Name every passing spot.';
    if (!hasPin(p)) return `Pin "${p.name.trim()}" on the map.`;
  }
  const seen = new Set();
  for (const f of faresOf(route)) {
    if (Number.isNaN(f.amount)) return 'Fares must be numbers, like 14 or 14.50.';
    const k = `${f.transport} ${f.commuter}`;
    if (seen.has(k)) return `There are two ${k} fares. Remove one.`;
    seen.add(k);
  }
  if (!seen.size) return 'Add at least one fare. Leave the amount empty if you don\'t know it.';
  return null;
}

// What to tell the user when Firestore refuses or fails.
export const saveProblem = (error) => (error?.code === 'permission-denied'
  ? 'The database did not allow this. Its access rules may need updating.'
  : 'Check your connection and try again.');

// Where the user waits: the start, or the end when only that is pinned.
export const boardingPoint = (route) => (hasPin(route.start) ? route.start : route.end);

// Straight-line distance in km (haversine).
export function distanceKm(a, b) {
  const rad = (d) => (d * Math.PI) / 180;
  const h = Math.sin(rad(b.latitude - a.latitude) / 2) ** 2
    + Math.cos(rad(a.latitude)) * Math.cos(rad(b.latitude)) * Math.sin(rad(b.longitude - a.longitude) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

export const formatDistance = (km) => (km < 1 ? `${Math.round(km * 100) * 10} m away` : `${km.toFixed(1)} km away`);

// [{ item, distance }], nearest to `from` first. Without `from` the distance is null.
export function nearestFirst(items, from, pointOf = boardingPoint) {
  return items
    .map((item) => ({ item, distance: hasPin(from) ? distanceKm(from, pointOf(item)) : null }))
    .sort((a, b) => (a.distance ?? 0) - (b.distance ?? 0));
}

// The same route boarded at one of its passing spots. It is worked out from the saved spot and never
// stored, so it always follows that spot's edits. Its id is "<spot id>/<passing spot id>".
function boardAt(route, stopId) {
  const i = route.passing.findIndex((p) => p.id === stopId);
  return i < 0 ? null : {
    ...route,
    id: `${route.id}/${stopId}`,
    parentId: route.id,
    parentTitle: route.title,
    title: route.passing[i].name,
    start: route.passing[i],
    passing: route.passing.slice(i + 1),
    photoAt: null, // the photo shows the saved spot's landmark
  };
}

// Every ride the user can board: the saved spots, and each of their passing spots.
export const allSpots = (routes) => [
  ...routes,
  ...routes.flatMap((route) => route.passing
    .filter(hasPin)
    .map((stop) => boardAt(route, stop.id))
    .filter((spot) => hasPin(spot.end) || spot.passing.length > 0)),
];

const nameKey = (name) => (name ?? '').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');

// Pins on the same corner are one place whatever they are called. The two sides of a road, or a
// pin that is a little off, are one place when they have the same name.
const SAME_CORNER_KM = 0.03;
const SAME_NAME_KM = 0.3;
function samePlace(a, b, namesOf = (p) => [p.name]) {
  const km = distanceKm(a, b);
  if (km < SAME_CORNER_KM) return true;
  const names = namesOf(b).map(nameKey);
  return km < SAME_NAME_KM && namesOf(a).map(nameKey).some((n) => n && names.includes(n));
}

// Whether two rides from one place, with the same label, go the same way: they share a later stop,
// or else their last stops lie on the same side of the place.
function sameDirection(a, b) {
  const [from, ...restA] = linePoints(a);
  const [, ...restB] = linePoints(b);
  if (!restA.length || !restB.length) return true;
  if (restA.some((p) => restB.some((q) => samePlace(p, q)))) return true;
  const [endA, endB] = [restA.at(-1), restB.at(-1)];
  return (endA.latitude - from.latitude) * (endB.latitude - from.latitude)
    + (endA.longitude - from.longitude) * (endB.longitude - from.longitude) > 0;
}

// Groups the spots into places: [{ id, name, latitude, longitude, rides, older }]. When the user added
// the same label more than once in the same direction, `rides` has the latest one. A saved spot that
// was replaced that way is in `older`, so it can still be opened.
export function placesOf(spots) {
  const places = [];
  for (const spot of spots) {
    const { latitude, longitude, name } = boardingPoint(spot);
    const at = { latitude, longitude, names: [spot.title, name] };
    const place = places.find((p) => samePlace(p, at, (x) => x.names));
    if (place) place.all.push(spot);
    else places.push({ ...at, id: spot.id, name: spot.title, all: [spot] });
  }
  return places.map(({ all, names, ...place }) => {
    const rides = [];
    const older = [];
    for (const spot of [...all].sort((a, b) => (b.createdAt ?? '').localeCompare(a.createdAt ?? ''))) {
      const replaced = rides.some((r) => r.label === spot.label && sameDirection(r, spot)
        && transportsOf(spot).every((t) => transportsOf(r).includes(t)));
      if (!replaced) rides.push(spot);
      else if (!spot.parentId) older.push(spot);
    }
    return { ...place, rides, older };
  });
}

// The spot of a commute's ride, ending at that ride's own drop-off. Null when the spot was deleted.
export function rideRoute(ride, routes) {
  const [routeId, stopId] = ride.routeId.split('/');
  const saved = routes.find((r) => r.id === routeId);
  const route = saved && stopId ? boardAt(saved, stopId) : saved;
  return route ? { ...route, dropId: ride.dropId, rideId: ride.id } : null;
}

// Adds up a commute's fares per commuter type. `routes` are its rides, null for a deleted spot.
// `missing` counts rides with no known fare, so a total is never shown as complete without them.
// A ride with different fares by vehicle gives a range.
export function totalFares(routes) {
  return COMMUTERS.map((commuter) => {
    let min = 0;
    let max = 0;
    let missing = 0;
    let partly = false; // a fare is known for one vehicle of a ride but not the other
    for (const route of routes) {
      const fares = route ? transportsOf(route).map((t) => fareFor(route, t, commuter)) : [];
      const known = fares.filter((f) => f != null);
      if (known.length) {
        min += Math.min(...known);
        max += Math.max(...known);
        if (known.length < fares.length) partly = true;
      } else missing += 1;
    }
    const money = (n) => `₱${Math.round(n * 100) / 100}`;
    const sum = min === max ? money(min) : `${money(min)} – ${money(max)}`;
    const text = missing === routes.length ? '?' : `${sum}${missing ? ' + ?' : ''}`;
    return { commuter, text, missing, partly };
  });
}
