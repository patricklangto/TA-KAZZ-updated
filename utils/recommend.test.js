// Run: node utils/recommend.test.js
import assert from 'node:assert/strict';
import { buildNetwork } from './routes.js';
import { addStops, recommendStops, sequence } from './recommend.js';

// A road running north, about 1.1 km between stops. Handumanan is the other way from City Heights.
const at = (name, n, east = 0) => ({ id: `s${name}`, name, latitude: 10.6 + n / 100, longitude: 122.95 + east });
const main = [at('City Heights', 0), at('711 City High', 1), at('Back up 6', 2), at('BPI Libertad', 3), at('BDO Libertad', 4)];
const spot = (id, title, label, stops, createdAt = '1') => ({
  id, title, label, start: stops[0], end: stops.at(-1), passing: stops.slice(1, -1), dropId: null, createdAt,
  fares: { end: [{ transport: 'Jeep', commuter: 'Regular', amount: 13 }] },
});
const manCentral = spot('m', 'City Heights Shell', 'Mansilingan - Central Market', main);
const places = buildNetwork([manCentral]);
const show = (route, from = places) => recommendStops(route, from).map((g) => `${g.kind}: ${g.stops.map((s) => s.name).join(', ')}`);
let id = 0;
const newId = () => `n${id++}`;

// pat's example: the ride goes from City Heights to Handumanan, away from Back up 6. So it comes from there.
const handumanan = spot('h', 'City Heights Shell', 'Handumanan - Libertad',
  [at('City Heights', 0), at('Firestation City Heights', -1, 0.002), at('Fairmart', -2, 0.004), at('Handumanan Terminal', -4, 0.01)], '2');
const both = buildNetwork([manCentral, handumanan]);
const at6 = (net) => net.find((p) => p.name === 'Back up 6').rides.map((x) => `${x.label} until ${x.end.name}`);
assert.deepEqual(at6(both), ['Mansilingan - Central Market until BDO Libertad']);
assert.deepEqual(show(handumanan, both), ['before: BDO Libertad, BPI Libertad, Back up 6, 711 City High']);
const [{ stops }] = recommendStops(handumanan, both);
const fixed = addStops(handumanan, stops, newId);
assert.deepEqual(sequence(fixed).map((x) => x.stop.name),
  ['BDO Libertad', 'BPI Libertad', 'Back up 6', '711 City High', 'City Heights', 'Firestation City Heights', 'Fairmart', 'Handumanan Terminal']);
const joined = buildNetwork([manCentral, fixed]);
assert.deepEqual(at6(joined), ['Handumanan - Libertad until Handumanan Terminal', 'Mansilingan - Central Market until BDO Libertad']);
const ride = joined.find((p) => p.name === 'Back up 6').rides[0];
assert.deepEqual(ride.passing.map((p) => p.name), ['711 City High', 'City Heights Shell', 'Firestation City Heights', 'Fairmart'].map((n) => (n === 'City Heights Shell' ? 'City Heights' : n)));
assert.equal(ride.fares.end[0].amount, 13);
// At City Heights itself nothing changes
assert.deepEqual(joined.find((p) => p.name === 'City Heights Shell').rides[0].passing.map((p) => p.name), ['Firestation City Heights', 'Fairmart']);
assert.deepEqual(show(fixed, joined), []);
// Only one of them: the one in between is still offered, in its own place
const one = addStops(handumanan, [stops[2]], newId);
assert.deepEqual(show(one, both), ['way: 711 City High', 'before: BDO Libertad, BPI Libertad']);
assert.deepEqual(sequence(addStops(one, recommendStops(one, both)[0].stops, newId)).slice(0, 3).map((x) => x.stop.name), ['Back up 6', '711 City High', 'City Heights']);

// Start and end on the same road: what lies between, also on the way back
const plain = (...stops_) => ({ ...spot('new', 'X', 'L', stops_), id: undefined });
assert.deepEqual(show(plain(main[0], main[4])), ['way: 711 City High, Back up 6, BPI Libertad']);
assert.deepEqual(show(plain(main[3], main[0])), ['way: Back up 6, 711 City High', 'before: BDO Libertad']);
assert.deepEqual(sequence(addStops(plain(main[0], main[4]), recommendStops(plain(main[0], main[4]), places)[0].stops, newId)).map((x) => x.stop.name), main.map((s) => s.name));
// Neither end is a known stop, but the line runs along the road
assert.deepEqual(show(plain(at('A', 0.5, 0.0005), at('B', 3.5, 0.0005))), ['way: 711 City High, Back up 6, BPI Libertad']);
// Only crossing it, or far away
assert.deepEqual(show(plain(at('A', 2, -0.02), at('B', 2, 0.02))), []);
assert.deepEqual(show(plain(at('A', 0, 0.1), at('B', 4, 0.1))), []);
// Only the start so far: where the other route goes on
assert.deepEqual(show({ ...plain(main[1], main[1]), end: null }), ['onward: Back up 6, BPI Libertad, BDO Libertad']);
assert.deepEqual(show({ ...plain(main[0]), start: null, end: null, passing: [] }), []);
// Two labels on one road are one recommendation
const two = buildNetwork([manCentral, spot('b', 'City Heights Shell', 'Bata - Libertad', main.slice(0, 4), '2')]);
assert.deepEqual(recommendStops(plain(main[0], main[4]), two).map((g) => g.labels.length), [2]);
console.log('recommend: ok');
