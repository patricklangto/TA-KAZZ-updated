// What is sent when the user shares something as text. It has to make sense without the app, so
// places come with a map link. Checked by `node utils/walks.test.js`.
import { commuteRoutes, destination, formatKm, hasPin, linePoints, totalFares, transportsOf } from './routes.js';
import { walkLength, walkName } from './walks.js';
import { tagsOf } from '../constants/walkTags.js';

const degrees = (n) => Number(n.toFixed(6)); // to 10 cm
const at = (stop) => (hasPin(stop) ? `\nhttps://www.google.com/maps/search/?api=1&query=${degrees(stop.latitude)},${degrees(stop.longitude)}` : '');
const names = (stops) => stops.map((s) => s.name?.trim()).filter(Boolean).join(', ');
const lines = (list) => list.filter(Boolean).join('\n');

const fareLine = (title, routes) => {
  const known = totalFares(routes).filter((t) => t.text !== '?');
  return `${title}: ${known.length ? known.map((t) => `${t.commuter} ${t.text}`).join(', ') : 'not known yet'}`;
};

// `spots` = those passed on the way
export function walkText(walk, spots = walk.passing) {
  const { set, unknown } = tagsOf(walk);
  const passes = names(spots);
  return lines([
    `Walk: ${walkName(walk)}`,
    `About ${formatKm(walkLength(walk))}`,
    set.length && set.map((o) => o.label).join(', '),
    unknown.length && `Not known: ${unknown.join(', ')}`,
    `Start: ${walk.start.name}${at(walk.start)}`,
    passes && `Pass: ${passes}`,
    `End: ${walk.end.name}${at(walk.end)}`,
  ]);
}

// `route` = a ride, up to its own drop-off
export function rideText(route) {
  if (!route) return 'This spot was deleted.';
  const drop = destination(route);
  if (route.walk) return `Walk to ${drop.name}${at(drop)}`;
  const passes = names(linePoints(route).slice(1, -1));
  return lines([
    `Take the ${transportsOf(route).join(' or ')} with the sign "${route.label}"`,
    `Wait at: ${route.title}${at(route.start)}`,
    passes && `Pass: ${passes}`,
    drop && `Get off at: ${drop.name}${at(drop)}`,
    fareLine('Fare', [route]),
  ]);
}

export function commuteText(commute, places) {
  const routes = commuteRoutes(commute.rides, places);
  const paid = routes.filter((r) => !r?.walk);
  return [
    commute.title,
    ...routes.map((r, i) => `${i + 1}. ${rideText(r)}`),
    ...(paid.length > 1 ? [fareLine('Total fare', paid)] : []),
  ].join('\n\n');
}
