// Run: node utils/routes.test.js
import assert from 'node:assert/strict';
import * as r from './routes.js';

const pin = (name, n) => ({ id: name, name, latitude: n, longitude: n });
const route = {
  title: 'City Height Shell',
  label: 'Mansilingan - Central Market',
  start: pin('City Heights', 1),
  end: pin('Central Market', 5),
  passing: [pin('BPI Libertad', 2), pin('BDO Libertad', 3)],
  dropId: null,
  fares: {
    end: [
      { transport: 'Bus', commuter: 'Regular', amount: 14 },
      { transport: 'Jeep', commuter: 'Student', amount: 11 },
      { transport: 'Bus', commuter: 'PWD', amount: null },
    ],
  },
};
const names = (x) => r.linePoints(x).map((p) => p.name);

assert.equal(r.validateRoute(route), null);
assert.deepEqual(names(route), ['City Heights', 'BPI Libertad', 'BDO Libertad', 'Central Market']);
assert.deepEqual(r.transportsOf(route), ['Jeep', 'Bus']);
assert.equal(r.priceRange(route), '₱11 – ₱14');
assert.equal(r.fareFor(route, 'Bus', 'PWD'), null);

// Dropping at a passing spot ends the line there, for the same fare.
const drop = { ...route, dropId: 'BPI Libertad' };
assert.equal(r.destination(drop).name, 'BPI Libertad');
assert.deepEqual(names(drop), ['City Heights', 'BPI Libertad']);
assert.equal(r.priceRange(drop), '₱11 – ₱14');
// Fares an earlier version kept for a passing spot are only used when there are no others.
const old = [{ transport: 'Jeep', commuter: 'Regular', amount: 9 }];
assert.equal(r.priceRange({ ...drop, fares: { ...route.fares, 'BPI Libertad': old } }), '₱11 – ₱14');
assert.equal(r.priceRange({ ...route, fares: { 'BPI Libertad': old } }), '₱9');
assert.deepEqual(r.transportsOf(drop), ['Jeep', 'Bus']);
// A drop that no longer exists falls back to the real end.
assert.equal(r.destination({ ...route, dropId: 'gone' }).name, 'Central Market');

// Only a start, or only an end.
assert.deepEqual(names({ ...route, end: null, passing: [] }), ['City Heights']);
assert.deepEqual(names({ ...route, start: null, passing: [] }), ['Central Market']);
assert.match(r.validateRoute({ ...route, start: null, end: null }), /start or an end/);

assert.equal(r.parseAmount(''), null);
assert.equal(r.parseAmount('12.50'), 12.5);
assert.ok(Number.isNaN(r.parseAmount('12a')));
assert.ok(Number.isNaN(r.parseAmount('-3')));
assert.match(r.validateRoute({ ...route, fares: { end: [route.fares.end[0], route.fares.end[0]] } }), /two Bus Regular/);

assert.equal(r.makeLabel(' Mansilingan ', 'Central  Market'), 'Mansilingan - Central Market');
assert.equal(r.makeLabel('Mansilingan', ' '), '');
assert.equal(r.matchLabel('mansilingan - central market', [route.label]), route.label);
// Nearby spots and rides
const near = { ...route, id: 'near', start: { name: 'n', latitude: 10.67, longitude: 122.95 } };
const far = { ...route, id: 'far', start: { name: 'f', latitude: 10.77, longitude: 122.95 } };
const here = { latitude: 10.671, longitude: 122.95 };
assert.deepEqual(r.nearestFirst([far, near], here).map((x) => x.item.id), ['near', 'far']);
assert.equal(r.formatDistance(r.distanceKm(here, near.start)), '110 m away');
assert.equal(r.formatDistance(r.distanceKm(here, far.start)), '11.0 km away');
assert.equal(r.nearestFirst([far, near], null)[0].distance, null);
assert.equal(r.boardingPoint({ ...route, start: null }).name, 'Central Market');
assert.equal(r.destination(r.rideRoute({ id: 'x', routeId: 'near', dropId: 'BPI Libertad' }, [near])).name, 'BPI Libertad');
assert.equal(r.rideRoute({ id: 'x', routeId: 'gone', dropId: null }, [near]), null);
// Passing spots are spots too
const saved = { ...route, id: 'a' };
const spots = r.allSpots([saved]);
assert.deepEqual(spots.map((s) => s.title), ['City Height Shell', 'BPI Libertad', 'BDO Libertad']);
assert.deepEqual(names(spots[1]), ['BPI Libertad', 'BDO Libertad', 'Central Market']);
assert.equal(r.priceRange(spots[1]), '₱11 – ₱14');
const onRide = r.rideRoute({ id: 'x', routeId: spots[1].id, dropId: 'BDO Libertad' }, [saved]);
assert.deepEqual(names(onRide), ['BPI Libertad', 'BDO Libertad']);
assert.equal(r.rideRoute({ id: 'x', routeId: 'a/gone', dropId: null }, [saved]), null);
// With no end, the last passing spot leads nowhere.
assert.equal(r.allSpots([{ ...saved, end: null }]).length, 2);

// pat's example: places on the way from City Heights, 0.01 degrees (about 1 km) apart
const at = (name, n, off = 0) => ({ id: name, name, latitude: 10.6 + n / 100, longitude: 122.95 + off });
const fares = { end: [{ transport: 'Bus', commuter: 'Regular', amount: 14 }, { transport: 'Bus', commuter: 'Student', amount: 13 }] };
const trip = (id, label, stops, createdAt, extra) => ({
  id, title: stops[0].name, label, start: stops[0], end: stops.at(-1), passing: stops.slice(1, -1), dropId: null, fares, createdAt, ...extra,
});
const main = 'Mansilingan - Central Market';
const toBdo = trip('bdo', main, [at('City Heights', 0), at('711 City High', 1), at('Back up 6', 2), at('BPI Libertad', 3), at('BDO Libertad', 4)], '2026-01-01');
const toGaisano = trip('gaisano', main, [at('City Heights', 0), at('711 City High', 1), at('BACK UP 6', 2, 0.0004), at('BPI Libertad', 3), at('BDO Libertad', 4), at('Libertad', 5), at('CyberCenter', 6), at('Gaisano Downtown', 7)], '2026-01-02');
const goingBack = trip('back', main, [at('Gaisano Downtown', 7), at('Back-up 6', 2, 0.001), at('City Heights', 0)], '2026-01-03');
const taculing = trip('tac', 'Taculing - Central Market', [at('Taculing', 2, 0.03), at('Backup 6', 2), at('BPI Libertad', 3), at('Central Market', 8)], '2025-12-01',
  { fares: { end: [...fares.end, { transport: 'Jeep', commuter: 'Regular', amount: 13 }] } });
const places = r.placesOf(r.allSpots([toBdo, toGaisano, goingBack, taculing]));
const rideList = (name) => places.filter((p) => p.name === name).flatMap((p) => p.rides).map((x) => `${x.label} to ${x.end.name}`);
assert.deepEqual(rideList('Back up 6'), [
  `${main} to City Heights`, `${main} to Gaisano Downtown`, 'Taculing - Central Market to Central Market',
]);
const backUp = places.find((p) => p.name === 'Back up 6');
assert.deepEqual(names(backUp.rides[1]).slice(1), ['BPI Libertad', 'BDO Libertad', 'Libertad', 'CyberCenter', 'Gaisano Downtown']);
assert.equal(r.fareFor({ ...backUp.rides[1], dropId: 'BPI Libertad' }, 'Bus', 'Student'), 13);
assert.deepEqual(backUp.older, []);
// At City Heights the older saved spot stays reachable
assert.deepEqual(places[0].rides.map((x) => x.id), ['gaisano']);
assert.deepEqual(places[0].older.map((x) => x.id), ['bdo']);
// An older ride with another vehicle is not replaced
const jeep = { ...toBdo, fares: { end: [{ transport: 'Jeep', commuter: 'Regular', amount: 13 }] } };
assert.deepEqual(r.placesOf([jeep, toGaisano])[0].rides.map((x) => x.id), ['gaisano', 'bdo']);
assert.equal(r.placesOf([]).length, 0);
// Totals
const ride = (fares) => ({ ...route, fares: { end: fares.map(([transport, commuter, amount]) => ({ transport, commuter, amount })) } });
const a = ride([['Bus', 'Regular', 14], ['Jeep', 'Regular', 12], ['Jeep', 'Student', 11]]);
const b = ride([['Jeep', 'Regular', 12.1], ['Jeep', 'Student', null]]);
const totals = (rides) => r.totalFares(rides).map((t) => t.text);
assert.deepEqual(totals([a, b]), ['₱24.1 – ₱26.1', '₱11 + ?', '?']);
assert.equal(r.totalFares([a, b])[1].partly, true);
assert.deepEqual(totals([b, b]), ['₱24.2', '?', '?']);
assert.deepEqual(totals([b, null]), ['₱12.1 + ?', '?', '?']); // deleted spot
console.log('routes: ok');
