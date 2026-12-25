// What users share with each other: spots (publicSpots) and walk reviews (walkReviews). Both are copies
// of the owner's own data, with the id "<user id>_<spot or walk id>". Checked by `node utils/sharing.test.js`.
import { buildNetwork, distanceKm, faresOf, boardingPoint, hasPin, linePoints, nameKey, samePlace, validateRoute } from './routes.js';
import { pointsAlong, validateWalk } from './walks.js';

export const publicId = (uid, id) => `${uid}_${id}`;

// The map in squares, so only what is nearby is read. Walks use 1 km squares and spots 5 km ones.
const cell = (p, perDegree) => `${Math.floor(p.latitude * perDegree)},${Math.floor(p.longitude * perDegree)}`;
const MAX_CELLS = 30; // the most Firestore compares with in one query
export const walkCells = (walk) => [...new Set(pointsAlong(linePoints(walk)).map((p) => cell(p, 100)))].slice(0, MAX_CELLS);
const spotCell = (p) => cell(p, 20);
// The square of a point and the eight around it
export const cellsAround = ({ latitude, longitude }) => [-1, 0, 1].flatMap((y) => [-1, 0, 1].map((x) => spotCell({
  latitude: latitude + y / 20, longitude: longitude + x / 20,
})));

const stop = (p) => (hasPin(p) ? { ...(p.id ? { id: p.id } : {}), name: p.name, latitude: p.latitude, longitude: p.longitude } : null);

const MAX_TEXT = 100; // as in firestore.rules

// The photo stays private.
export const publicSpot = (route, uid) => ({
  by: uid,
  title: route.title.slice(0, MAX_TEXT),
  label: route.label.slice(0, MAX_TEXT),
  before: (route.before ?? []).map(stop),
  start: stop(route.start),
  end: stop(route.end),
  passing: route.passing.map(stop),
  fares: { end: faresOf(route) },
  cell: spotCell(boardingPoint(route)),
  updatedAt: route.updatedAt,
});

export const publicReview = (walk, uid) => ({
  by: uid,
  start: stop(walk.start),
  end: stop(walk.end),
  passing: walk.passing.map(stop),
  tags: walk.tags,
  note: walk.note ?? '',
  cells: walkCells(walk),
  updatedAt: walk.updatedAt,
});

// Other people's data can be anything, so what the app couldn't show is left out.
const sound = (check) => (item) => { try { return check(item); } catch { return false; } };
const realPin = (p) => Number.isFinite(p.latitude) && Number.isFinite(p.longitude) && typeof p.name === 'string';
export const soundReviews = (list) => list.filter(sound((r) => (
  [r.start, r.end, ...r.passing].every(realPin) && !validateWalk(r) && typeof (r.note ?? '') === 'string' && typeof r.updatedAt === 'string'
)));
const soundSpot = sound((s) => [...s.before, ...s.passing, s.start, s.end].every((p) => !p || realPin(p)) && !validateRoute(s)
  && faresOf(s).every((f) => f.amount == null || Number.isFinite(f.amount)));

// Other users' spots as places with rides, like the user's own. Each stays as its owner saved it and is
// not joined with others, so a vote is about one person's information.
export function publicPlaces(spots) {
  const places = [];
  for (const spot of spots.filter(soundSpot)) {
    const at = boardingPoint(spot);
    const ride = buildNetwork([spot]).flatMap((p) => p.rides).find((r) => r.refs.includes(spot.id));
    const found = { id: `public ${spot.id}`, name: spot.title, latitude: at.latitude, longitude: at.longitude, names: [nameKey(spot.title)] };
    const place = places.filter((p) => samePlace(p, { ...at, names: [spot.title] })).sort((a, b) => distanceKm(a, at) - distanceKm(b, at))[0];
    const shared = { ...ride, id: found.id, publicId: spot.id };
    if (place) place.rides.push(shared);
    else places.push({ ...found, isPublic: true, spots: [], photoId: null, rides: [shared] });
  }
  return places;
}
