// Pure helpers for walking routes, checked by `node utils/walks.test.js`.
// A walk: { id, start, end, passing: [stop], tags, createdAt }, with stops as in routes.js. The names of
// passing stops are optional, since they mostly give the walk its shape.
import { distanceKm, hasPin, linePoints } from './routes.js';

export const walkName = (walk) => `${walk.start.name} to ${walk.end.name}`;

// Along the pins, so real streets are a little longer.
export const walkLength = (walk) =>
  linePoints(walk).reduce((sum, p, i, all) => (i ? sum + distanceKm(all[i - 1], p) : 0), 0);

const SAME_START_KM = 0.03;

// One place per starting corner: [{ id, name, latitude, longitude, walks }]
export function walkPlaces(walks) {
  const places = [];
  for (const walk of walks) {
    const { name, latitude, longitude } = walk.start;
    const place = places.find((p) => distanceKm(p, walk.start) < SAME_START_KM);
    if (place) place.walks.push(walk);
    else places.push({ id: walk.id, name, latitude, longitude, walks: [walk] });
  }
  return places;
}

// Returns the first problem as a sentence for the user, or null.
export function validateWalk(walk) {
  for (const key of ['start', 'end']) {
    if (!hasPin(walk[key])) return `Pin the ${key} on the map.`;
    if (!walk[key].name.trim()) return `Name the ${key}.`;
  }
  return walk.passing.every(hasPin) ? null : 'Pin every point on the way, or remove it.';
}
