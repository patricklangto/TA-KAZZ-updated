// Pure helpers for commute routes, no React or Firebase, so `node utils/routes.test.js` can check them.
//
// Route shape:
// { id, title, label, start, end, passing: [stop], dropId, fares: { [stopId]: [{ transport, commuter, amount }] } }
// start / end / stop = { name, latitude, longitude }, passing stops also have an id.
// dropId = the passing spot picked as the end, null = the real end. Fares are kept per end.
export const TRANSPORTS = ['Jeep', 'Bus'];
export const COMMUTERS = ['Regular', 'Student', 'PWD'];
export const END = 'end';

export const hasPin = (p) => p?.latitude != null && p?.longitude != null;

const dropIndex = (route) => route.passing.findIndex((p) => p.id === route.dropId);

export const fareKey = (route) => (dropIndex(route) >= 0 ? route.dropId : END);

export const destination = (route) => route.passing[dropIndex(route)] ?? route.end;

// Pins from the start to the chosen end, in riding order.
export function linePoints(route) {
  const i = dropIndex(route);
  const stops = i >= 0 ? route.passing.slice(0, i + 1) : [...route.passing, route.end];
  return [route.start, ...stops].filter(hasPin);
}

export function transportsOf(route) {
  const used = new Set(Object.values(route.fares).flat().map((f) => f.transport));
  return TRANSPORTS.filter((t) => used.has(t));
}

// Fare to the chosen end, null = not known yet (shown as "?").
export const fareFor = (route, transport, commuter) =>
  route.fares[fareKey(route)]?.find((f) => f.transport === transport && f.commuter === commuter)?.amount ?? null;

export function priceRange(route) {
  const known = (route.fares[fareKey(route)] ?? []).map((f) => f.amount).filter((a) => a != null);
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
  for (const f of route.fares[fareKey(route)] ?? []) {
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
