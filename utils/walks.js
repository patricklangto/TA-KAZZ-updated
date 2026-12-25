// Pure helpers for walking routes, checked by `node utils/walks.test.js`.
// A walk: { id, start, end, passing: [stop], tags, note, public, createdAt, updatedAt }, with stops as in routes.js. The names of
// passing stops are optional, since they mostly give the walk its shape.
import { distanceKm, hasPin, linePoints, nameKey, samePlace } from './routes.js';
import { WALK_TAGS } from '../constants/walkTags.js';

export const walkName = (walk) => `${walk.start.name} to ${walk.end.name}`;

// Along the pins, so real streets are a little longer.
export const walkLength = (walk) =>
  linePoints(walk).reduce((sum, p, i, all) => (i ? sum + distanceKm(all[i - 1], p) : 0), 0);

// How far along a line of pins (km) the point nearest to `p` is, and how far off the line `p` is.
export function alongLine(points, p) {
  const flat = (q) => [
    (q.longitude - p.longitude) * 111.19 * Math.cos((p.latitude * Math.PI) / 180), (q.latitude - p.latitude) * 111.19,
  ];
  let best = { off: Infinity, along: 0 };
  let done = 0;
  for (let i = 1; i < points.length; i++) {
    const [[ax, ay], [bx, by]] = [flat(points[i - 1]), flat(points[i])];
    const [dx, dy] = [bx - ax, by - ay];
    const length = Math.hypot(dx, dy);
    const t = length ? Math.min(1, Math.max(0, -(ax * dx + ay * dy) / length ** 2)) : 0;
    const off = Math.hypot(ax + t * dx, ay + t * dy);
    if (off < best.off) best = { off, along: done + t * length };
    done += length;
  }
  return best;
}

const stopOf = ({ name, latitude, longitude }) => ({ name, latitude, longitude });
const isAt = (place, stop) => samePlace(place, { ...stop, names: [stop.name] });
const linesOf = (network) => [...new Set(network.flatMap((p) => p.rides.map((r) => r.line)))];

// The place a pin of a walk belongs to.
export const placeAt = (places, stop) => places
  .filter((p) => isAt(p, stop))
  .sort((a, b) => distanceKm(a, stop) - distanceKm(b, stop))[0];

// Everywhere the user can walk from or to: the places of their commute spots (`network`, from
// buildNetwork) and where their saved walks begin and end.
// [{ id, name, latitude, longitude, names, photo: the spot with its photo, walks: those that begin here }]
export function walkPlaces(walks, network = []) {
  const places = [...new Set(linesOf(network).flatMap((l) => l.stops.map((s) => s.place)))].map((p) => ({
    id: p.id, ...stopOf(p), names: p.names, photo: p.spots.find((s) => s.photoAt) ?? null, walks: [],
  }));
  const find = (stop, id) => {
    let place = placeAt(places, stop);
    if (!place) places.push(place = { id, ...stopOf(stop), names: [nameKey(stop.name)], photo: null, walks: [] });
    return place;
  };
  for (const walk of walks) {
    find(walk.start, walk.id).walks.push(walk);
    find(walk.end, `${walk.id}/end`);
  }
  return places;
}

// A walk between two places, not saved yet. It follows the stops of a ride that passes both, in
// either direction, and is a straight line when there is none or when that ride takes a long detour.
export function planWalk(from, to, network) {
  const walk = (between) => ({ start: stopOf(from), end: stopOf(to), passing: between.map((p) => ({ id: p.id, ...stopOf(p) })), tags: {} });
  const direct = walk([]);
  const roads = linesOf(network).map(({ stops }) => {
    const places = stops.map((s) => s.place);
    const [i, j] = [from, to].map((end) => places.findIndex((p) => p.id === end.id));
    if (i < 0 || j < 0) return null;
    const between = places.slice(Math.min(i, j) + 1, Math.max(i, j));
    return walk(i < j ? between : between.reverse());
  }).filter((w) => w && walkLength(w) <= 2 * walkLength(direct));
  return roads.sort((a, b) => walkLength(a) - walkLength(b))[0] ?? direct;
}

const BESIDE_KM = 0.06; // a stop on the other side of a wide road, or a pin that is a little off

// The spots the user passes during a walk, in order: its own named points, and other places beside its line.
export function spotsOnWalk(walk, places) {
  const line = linePoints(walk);
  const named = walk.passing.filter((p) => p.name);
  const beside = places.filter((p) => ![walk.start, walk.end, ...named].some((stop) => isAt(p, stop)));
  return [...named, ...beside]
    .map((p) => ({ id: p.id, ...stopOf(p), ...alongLine(line, p) }))
    .filter((p) => p.off < BESIDE_KM)
    .sort((a, b) => a.along - b.along);
}

// Points spread evenly along a line of pins, at most 200.
export function pointsAlong(line) {
  const length = line.reduce((sum, p, i) => (i ? sum + distanceKm(line[i - 1], p) : 0), 0);
  const step = Math.max(0.025, length / 200);
  const between = (a, b, t) => a + (b - a) * t;
  return line.flatMap((p, i) => {
    if (!i) return [p];
    const from = line[i - 1];
    const n = Math.ceil(distanceKm(from, p) / step) || 1;
    return Array.from({ length: n }, (_, k) => ({
      latitude: between(from.latitude, p.latitude, (k + 1) / n), longitude: between(from.longitude, p.longitude, (k + 1) / n),
    }));
  });
}

const SHORT_SHARE = 0.1; // less than this is a road that only crosses the walk

// What reviews of walks on the same road say about this walk. A review is a walk with tags, and `by` = who
// wrote it. Every part of the walk goes by the majority of the people who rated that part, one vote each,
// and by the worse tag when it is a tie.
// [{ key, people, options: [{ value, label, icon, share: of the walk (0 to 1), agree: how many people }] }]
export function tagsAlong(walk, reviews) {
  const points = pointsAlong(linePoints(walk));
  const near = reviews.map((review) => {
    const line = linePoints(review);
    return { review, at: points.map((p) => alongLine(line, p).off < BESIDE_KM) };
  }).filter(({ at }) => at.filter(Boolean).length >= SHORT_SHARE * points.length)
    .sort((a, b) => a.review.updatedAt.localeCompare(b.review.updatedAt));

  return WALK_TAGS.map(({ key, options }) => {
    const rated = near.filter(({ review }) => options.some((o) => o.value === review.tags?.[key]));
    const winners = points.map((_, i) => {
      const votes = new Map(rated.filter(({ at }) => at[i]).map(({ review }) => [review.by, review.tags[key]])); // the latest of each person
      const count = (o) => [...votes.values()].filter((v) => v === o.value).length;
      return votes.size ? options.reduce((best, o) => (count(o) > count(best) ? o : best)).value : null;
    });
    const latest = new Map(rated.map(({ review }) => [review.by, review.tags[key]]));
    return {
      key,
      people: latest.size,
      options: options.map((o) => ({
        ...o, share: winners.filter((w) => w === o.value).length / points.length, agree: [...latest.values()].filter((v) => v === o.value).length,
      })).filter((o) => o.share >= SHORT_SHARE),
    };
  }).filter((t) => t.options.length);
}

// Returns the first problem as a sentence for the user, or null.
export function validateWalk(walk) {
  for (const key of ['start', 'end']) {
    if (!hasPin(walk[key])) return `Pin the ${key} on the map.`;
    if (!walk[key].name.trim()) return `Name the ${key}.`;
  }
  if (!walk.passing.every(hasPin)) return 'Pin every point on the way, or remove it.';
  return walk.public && !walk.note?.trim() && !Object.values(walk.tags).some(Boolean) ? 'Set at least one tag to share this walk.' : null;
}
