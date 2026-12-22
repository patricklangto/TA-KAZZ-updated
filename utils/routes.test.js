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

// Dropping at a passing spot ends the line there, and the fare is unknown until entered.
const drop = { ...route, dropId: 'BPI Libertad' };
assert.equal(r.destination(drop).name, 'BPI Libertad');
assert.deepEqual(names(drop), ['City Heights', 'BPI Libertad']);
assert.equal(r.priceRange(drop), '₱?');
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
console.log('routes: ok');
