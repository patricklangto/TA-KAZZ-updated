// Recommends stops for a route being added or edited, from the user's other routes on the same road.
// No React or Firebase, checked by `node utils/recommend.test.js`.
import { distanceKm, hasPin, heading, nameKey, samePlace } from './routes.js';

const NEAR_LINE_KM = 0.25; // a stop this close to the straight line between two stops may be on the way

// A route's pinned stops in riding order. `slot` is where a stop added right after it goes:
// before[i] or passing[i].
export function sequence(route) {
  const before = route.before ?? [];
  return [
    ...before.map((stop, i) => ({ stop, list: 'before', slot: i + 1 })),
    { stop: route.start, list: 'passing', slot: 0 },
    ...route.passing.map((stop, i) => ({ stop, list: 'passing', slot: i + 1 })),
    { stop: route.end, list: 'passing', slot: route.passing.length, last: true },
  ].filter((x) => hasPin(x.stop));
}

// Where `p` lies along the line from `a` to `b` (0 to 1), and how far from it in km.
function alongLine(p, a, b) {
  const k = Math.cos((a.latitude * Math.PI) / 180);
  const xy = (q) => [(q.longitude - a.longitude) * k, q.latitude - a.latitude];
  const [[px, py], [bx, by]] = [xy(p), xy(b)];
  const t = Math.min(1, Math.max(0, (px * bx + py * by) / (bx * bx + by * by || 1)));
  return { t, km: Math.hypot(px - t * bx, py - t * by) * 111.2 };
}

// [{ labels, kind, stops: [{ name, latitude, longitude, after }] }], in riding order.
// `after` = the place in `sequence(route)` the stop comes after, -1 = before all of them.
// kind: 'way' = on the way, 'before' = the vehicle comes from there, 'onward' = it may go on there.
export function recommendStops(route, places) {
  const own = sequence(route);
  if (!own.length) return [];
  const asStop = ({ stop }, i) => ({ ...stop, names: [stop.name, ...(stop === route.start ? [route.title] : [])], i });
  const mine = own.map(asStop);
  // A route that already has this spot in it is joined with it anyway
  const lines = [...new Set(places.flatMap((p) => p.rides.map((r) => r.line)))]
    .filter((l) => !l.spots.some((s) => s.id === route.id));

  const groups = [];
  for (const line of lines) {
    const theirs = line.stops.map(({ place, latitude, longitude }) => ({ place, name: place.name, latitude, longitude }));
    const mineAt = (stop) => mine.findIndex((m) => samePlace(stop.place, m));
    const add = (kind, stops) => {
      const fresh = stops.filter((s) => mineAt(s) < 0);
      if (fresh.length) {
        groups.push({
          label: line.label, kind, stops: fresh.map(({ name, latitude, longitude, after }) => ({ name, latitude, longitude, after })),
        });
      }
    };
    const shared = mine.map((m) => ({ i: m.i, j: theirs.findIndex((s) => samePlace(s.place, m)) })).filter((x) => x.j >= 0);
    // Which way the new route runs along this one. With one stop in common that isn't known yet.
    const way = shared.length > 1 ? Math.sign(shared.at(-1).j - shared[0].j) : 0;

    const onWay = [];
    for (let i = 0; i + 1 < mine.length; i++) {
      const [a, b] = [i, i + 1].map((n) => shared.find((x) => x.i === n));
      if (a && b) {
        const part = theirs.slice(Math.min(a.j, b.j) + 1, Math.max(a.j, b.j));
        onWay.push(...(a.j < b.j ? part : part.reverse()).map((s) => ({ ...s, after: i })));
      } else {
        onWay.push(...theirs
          .map((s) => ({ ...s, ...alongLine(s, mine[i], mine[i + 1]), after: i }))
          .filter((s) => s.km < NEAR_LINE_KM && s.t > 0 && s.t < 1)
          .sort((x, y) => x.t - y.t));
      }
    }
    // Only near the line at a crossing: not the same road
    if (shared.length || onWay.length > 1) add('way', onWay);

    // The stops of this line on one side of stop j, nearest first
    const side = (j, step) => (step > 0 ? theirs.slice(j + 1) : theirs.slice(0, j).reverse());
    const first = shared.find((x) => x.i === 0);
    if (first && mine.length > 1) {
      for (const step of way ? [-way] : [1, -1]) {
        const stops = side(first.j, step);
        // Not when that is where the new route itself is going
        const comesFrom = way || (stops.length && heading(mine[0], mine.at(-1), mine[0], stops.at(-1)) < 0.5);
        if (comesFrom) add('before', stops.reverse().map((s) => ({ ...s, after: -1 })));
      }
    }
    const last = shared.find((x) => x.i === mine.length - 1);
    if (last && !hasPin(route.end)) add('onward', side(last.j, way || 1).map((s) => ({ ...s, after: last.i })));
  }

  // Several labels often share a road: name them all once, with the longest list
  const key = (s) => nameKey(s.name);
  const kept = [];
  for (const g of groups.sort((a, b) => b.stops.length - a.stops.length)) {
    const same = kept.find((k) => k.kind === g.kind && g.stops.every((s) => k.stops.some((t) => key(t) === key(s))));
    if (!same) kept.push({ ...g, labels: [g.label] });
    else if (!same.labels.includes(g.label)) same.labels.push(g.label);
  }
  const order = ['way', 'onward', 'before'];
  return kept.map(({ label, ...g }) => g).sort((a, b) => order.indexOf(a.kind) - order.indexOf(b.kind));
}

// The route with recommended `stops` added, in one go. `newId` makes an id for each.
export function addStops(route, stops, newId) {
  const own = sequence(route);
  const lists = { before: [...(route.before ?? [])], passing: [...route.passing] };
  // From the back, so the places of the others don't shift
  [...stops].reverse().forEach(({ after, name, latitude, longitude }) => {
    const { list, slot } = after < 0 ? { list: 'before', slot: 0 } : own[after];
    lists[list].splice(slot, 0, { id: newId(), name, latitude, longitude });
  });
  return { ...route, ...lists };
}
