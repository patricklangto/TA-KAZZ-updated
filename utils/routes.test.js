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
assert.deepEqual(r.nearestFirst([far, near], here).map((x) => x.route.id), ['near', 'far']);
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
// The same ride from the same place is listed once, another label or end separately.
const overlap = { ...saved, id: 'b', title: 'Mine', start: pin('BPI', 2), passing: [pin('BDO', 3)] };
assert.deepEqual(r.allSpots([saved, overlap]).map((s) => s.title), ['City Height Shell', 'Mine', 'BDO Libertad']);
assert.equal(r.allSpots([saved, { ...overlap, label: 'Other' }]).length, 5);
assert.equal(r.allSpots([saved, { ...overlap, end: pin('Elsewhere', 9) }]).length, 5);
// With no end, the last passing spot leads nowhere.
assert.equal(r.allSpots([{ ...saved, end: null }]).length, 2);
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
