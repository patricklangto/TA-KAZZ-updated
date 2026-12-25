// Pure helpers for commute routes, no React or Firebase, so `node utils/routes.test.js` can check them.
//
// Route shape:
// { id, title, label, before: [stop], start, end, passing: [stop], dropId, fares: { end: [{ transport, commuter, amount }] } }
// start / end / stop = { name, latitude, longitude }, passing stops also have an id.
// before = stops the vehicle passes before it reaches the start, in riding order. Missing on older spots.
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

export const cleanLabel = norm;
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
  for (const p of [...(route.before ?? []), ...route.passing]) {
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

export const formatKm = (km) => (km < 0.995 ? `${Math.round(km * 100) * 10} m` : `${km.toFixed(1)} km`);
export const formatDistance = (km) => `${formatKm(km)} away`;

// [{ item, distance }], nearest to `from` first. Without `from` the distance is null.
export function nearestFirst(items, from, pointOf = boardingPoint) {
  return items
    .map((item) => ({ item, distance: hasPin(from) ? distanceKm(from, pointOf(item)) : null }))
    .sort((a, b) => (a.distance ?? 0) - (b.distance ?? 0));
}

// Which distance the list of spots starts with: the shortest of `ranges` (km, ending with Infinity)
// that has a spot. All of them when the position is too rough to tell.
export const walkingRange = (nearest, accuracy, ranges) =>
  (accuracy > 500 ? Infinity : ranges.find((km) => nearest <= km) ?? Infinity);

export const nameKey = (name) => (name ?? '').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');

// Pins on the same corner are one place whatever they are called. The two sides of a road, or a
// pin that is a little off, are one place when they have the same name.
const SAME_CORNER_KM = 0.03;
const SAME_NAME_KM = 0.3;
export const samePlace = (place, stop) => {
  const km = distanceKm(place, stop);
  return km < SAME_CORNER_KM || (km < SAME_NAME_KM && stop.names.some((n) => nameKey(n) && place.names.includes(nameKey(n))));
};

// A saved spot's pinned stops in riding order. `refs` name a stop: "<spot id>" is where the user
// boards, "<spot id>/<passing spot id>" and "<spot id>/end" the others. Commutes store these.
function stopsOf(route) {
  const stop = (p, refs, boards) => ({
    name: p.name, latitude: p.latitude, longitude: p.longitude, refs, names: boards ? [route.title, p.name] : [p.name],
  });
  const hasStart = hasPin(route.start);
  return [
    ...(route.before ?? []).filter(hasPin).map((p) => stop(p, [`${route.id}/${p.id}`])),
    ...(hasStart ? [stop(route.start, [route.id], true)] : []),
    ...route.passing.filter(hasPin).map((p) => stop(p, [`${route.id}/${p.id}`])),
    ...(hasPin(route.end) ? [stop(route.end, [...(hasStart ? [] : [route.id]), `${route.id}/end`], !hasStart)] : []),
  ];
}

// The cosine of the angle between two directions: 1 = the same way, -1 = opposite.
export function heading(fromA, toA, fromB, toB) {
  const v = (p, q) => [q.latitude - p.latitude, q.longitude - p.longitude];
  const [a, b] = [v(fromA, toA), v(fromB, toB)];
  return (a[0] * b[0] + a[1] * b[1]) / (Math.hypot(...a) * Math.hypot(...b) || 1);
}

// Joins two lists of stops with the same label into one, or returns null when they don't share a
// place or go opposite ways. Stops that only one list has are placed by their distance.
// ponytail: two variants of a label through different streets, meeting again later, become one mixed list
function joinStops(a, b) {
  const placesB = b.map((s) => s.place);
  const shared = a.filter((s) => placesB.includes(s.place)).map((s) => [a.indexOf(s), placesB.indexOf(s.place)]);
  if (!shared.length || shared.some(([, j], n) => n && j <= shared[n - 1][1])) return null;

  if (shared.length === 1 && a.length > 1 && b.length > 1) {
    const [[i, j]] = shared;
    const [first, second] = i === a.length - 1 && j === 0 ? [a, b] : [b, a];
    const chained = (i === a.length - 1 && j === 0) || (i === 0 && j === b.length - 1);
    // One starts where the other ends: it goes on, unless it turns back towards the beginning.
    const sameWay = chained
      ? distanceKm(first[0], second.at(-1)) > distanceKm(first[0], second[0])
      : heading(a[0], a.at(-1), b[0], b.at(-1)) > 0;
    if (!sameWay) return null;
  }

  const between = (listA, listB, from) => {
    const [x, y] = [[...listA], [...listB]];
    const merged = [];
    while (x.length && y.length) merged.push((distanceKm(from, x[0]) <= distanceKm(from, y[0]) ? x : y).shift());
    return [...merged, ...x, ...y];
  };
  // Beyond the shared part both may go on, but only roughly the same way.
  const split = (x, y, from) => x && y && heading(from, x, from, y) < 0.5;
  const [i0, j0] = shared[0];
  const [iN, jN] = shared.at(-1);
  if (split(i0 && a[0], j0 && b[0], a[i0]) || split(a[iN + 1] && a.at(-1), b[jN + 1] && b.at(-1), a[iN])) return null;

  const stops = between(a.slice(0, i0).reverse(), b.slice(0, j0).reverse(), a[i0]).reverse();
  shared.forEach(([i, j], n) => {
    const [nextI, nextJ] = shared[n + 1] ?? [];
    stops.push({ ...a[i], refs: [...a[i].refs, ...b[j].refs] }, ...between(a.slice(i + 1, nextI), b.slice(j + 1, nextJ), a[i]));
  });
  return stops;
}

// Fares from where the user boards, the same at every later stop. `spots` come best first, and the
// others fill in what it doesn't have, such as another vehicle.
function joinFares(spots) {
  const rows = new Map();
  for (const f of spots.flatMap(faresOf)) {
    const key = `${f.transport} ${f.commuter}`;
    if (rows.get(key)?.amount == null) rows.set(key, f);
  }
  return [...rows.values()];
}

// Works out the user's whole network from the saved spots. Nothing of it is stored, so it follows
// every edit, and a new spot makes the routes it links up with longer.
// places: [{ id, name, latitude, longitude, spots, photoId, rides }]
// A ride has the shape of a route, from that place to the last stop known for its label, plus
// `spots` (the saved spots it is made of) and `spotId` (the one its fares come from).
export function buildNetwork(routes) {
  const saved = [...routes].sort((a, b) => (b.createdAt ?? '').localeCompare(a.createdAt ?? '')); // latest first
  const lists = saved.map((spot) => ({ spot, stops: stopsOf(spot) }));

  // 1. Places. Where the user boards goes first, so a place is named after its spot. The oldest go
  // first too, so a place keeps its name and id when spots are added.
  const places = [];
  const all = [...lists].reverse().flatMap((l) => l.stops);
  const boards = (stop) => stop.names.length > 1;
  for (const stop of [...all.filter(boards), ...all.filter((s) => !boards(s))]) {
    const matches = places.filter((p) => samePlace(p, stop));
    let place = matches.sort((a, b) => distanceKm(a, stop) - distanceKm(b, stop))[0];
    if (!place) {
      place = {
        id: stop.refs[0], name: stop.names[0], latitude: stop.latitude, longitude: stop.longitude,
        names: stop.names.map(nameKey), spots: [], rides: [],
      };
      places.push(place);
    }
    stop.place = place;
    if (boards(stop)) place.spots.unshift(saved.find((s) => s.id === stop.refs[0]));
  }

  // 2. Lines: one per label and direction
  const lines = lists.map(({ spot, stops }) => ({
    label: spot.label,
    spots: [spot],
    stops: stops.filter((s, i) => {
      const twice = s.place === stops[i - 1]?.place;
      if (twice) stops[i - 1].refs.push(...s.refs);
      return !twice;
    }),
  }));
  const loops = ({ stops }) => new Set(stops.map((s) => s.place)).size < stops.length;
  for (let i = 0; i < lines.length; i++) {
    for (let j = i + 1; j < lines.length; j++) {
      const [a, b] = [lines[i], lines[j]];
      const stops = a.label === b.label && !loops(a) && !loops(b) ? joinStops(a.stops, b.stops) : null;
      if (stops) {
        lines[i] = { ...a, stops, spots: [...a.spots, ...b.spots] };
        lines.splice(j, 1);
        j = i; // the longer line may now reach others
      }
    }
  }

  // 3. The rides at each place
  for (const line of lines) {
    line.stops.forEach((stop, i) => {
      const { place, refs } = stop;
      const later = line.stops.slice(i + 1);
      const boarded = line.spots.filter((s) => refs.includes(s.id));
      if (!later.length && !boarded.length) return;
      if (place.rides.some((r) => r.line === line)) return; // a loop comes by twice
      const passing = line.spots.filter((s) => !boarded.includes(s) && refs.some((ref) => ref.startsWith(`${s.id}/`)));
      const [best] = [...boarded, ...passing];
      const own = (list) => list.find((ref) => ref.split('/')[0] === best.id) ?? list[0];
      const point = ({ name, latitude, longitude, refs: r }) => ({ id: own(r), name, latitude, longitude });
      const stops = later.map(point);
      place.rides.push({
        id: own(refs),
        spotId: best.id,
        title: place.name,
        label: line.label,
        start: point(stop),
        end: stops.at(-1) ?? null,
        passing: stops.slice(0, -1),
        dropId: null,
        fares: { end: joinFares([...boarded, ...passing]) },
        spots: line.spots,
        stopRefs: later.map((s) => s.refs),
        refs,
        line,
      });
    });
  }
  return places
    .filter((p) => p.rides.length)
    .map(({ names, ...p }) => ({
      ...p,
      photoId: p.spots.find((s) => s.photoAt)?.id ?? null,
      rides: p.rides.sort((a, b) => a.label.localeCompare(b.label)),
    }));
}

// What a commute stores for a ride. The drop-off is always named, so it stays when the route grows.
export const toRide = (route) => ({ routeId: route.id, dropId: route.end?.id ?? null });

// The route of a commute's ride, ending at that ride's own drop-off. Null when the spot was deleted.
export function rideRoute(ride, places) {
  const route = places.flatMap((p) => p.rides).find((r) => r.refs.includes(ride.routeId));
  if (!route) return null;
  // Earlier versions stored a passing spot's id alone, or null for the spot's own end.
  const spotId = ride.routeId.split('/')[0];
  const drop = ride.dropId?.includes('/') ? ride.dropId : `${spotId}/${ride.dropId ?? 'end'}`;
  const i = route.stopRefs.findIndex((refs) => refs.includes(drop));
  return { ...route, dropId: route.passing[i]?.id ?? null, rideId: ride.id };
}

// The routes of all rides of a commute, in order. Some commutes of 2026-12-25 have walks among them,
// which can no longer be added. A walk is stored as { id, walk: { name, latitude,
// longitude } }, the place it goes to, and begins where the ride before it ends. The first one has
// no start, since that is wherever the user is.
export function commuteRoutes(rides, places) {
  const routes = [];
  for (const ride of rides) {
    const before = routes.at(-1);
    const start = (before && destination(before)) ?? null;
    routes.push(ride.walk
      ? { walk: true, rideId: ride.id, title: start?.name ?? '', label: 'Walk', start, end: ride.walk, passing: [], dropId: null, fares: { end: [] } }
      : rideRoute(ride, places));
  }
  return routes;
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

// Following a commute. Every ride has two steps, so step `n` is ride `n >> 1`, and odd when it is
// time to get off. The user can also change `n` by hand.
const WALK_NEAR_KM = 0.08;
const NEAR_KM = 0.3; // about 40 seconds before the stop in city traffic
export const ROUGH_M = 200; // a position less exact than this is not used

// The step after a new position: at most one further, and never back. `armed` means the user was seen
// on the other side of the line first. So being near the drop-off already, or having changed the
// step by hand, doesn't move it.
// ponytail: a ride that ends where it began has no "near", so only the buttons move it on
export function followStep({ n, armed }, routes, here) {
  const route = routes[n >> 1];
  const drop = route && destination(route);
  if (!hasPin(drop) || !hasPin(here) || here.accuracy > ROUGH_M) return { n, armed };
  const near = Math.min(route.walk ? WALK_NEAR_KM : NEAR_KM, route.start ? distanceKm(route.start, drop) / 2 : Infinity);
  const km = distanceKm(here, drop);
  const off = n % 2 === 1;
  if (!armed) return { n, armed: off ? km < near : km > near };
  // A walk begins at the stop itself, not after leaving it
  const passed = off ? km > near * 1.5 || (routes[(n >> 1) + 1]?.walk && km < WALK_NEAR_KM) : km < near;
  return passed && n + 1 < routes.length * 2 ? { n: n + 1, armed: !off } : { n, armed };
}
