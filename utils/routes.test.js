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
const rangeFor = (km, accuracy = 20) => r.walkingRange(km, accuracy, [0.5, 1, Infinity]);
assert.deepEqual([rangeFor(0.3), rangeFor(0.5), rangeFor(0.8), rangeFor(4), rangeFor(undefined), rangeFor(0.3, 2300)], [0.5, 0.5, 1, Infinity, Infinity, Infinity]);
assert.equal(r.boardingPoint({ ...route, start: null }).name, 'Central Market');
// The network. Places on the way from City Heights, 0.01 degrees (about 1 km) apart
const at = (name, n, off = 0) => ({ id: name, name, latitude: 10.6 + n / 100, longitude: 122.95 + off });
const fare = (transport, commuter, amount) => ({ transport, commuter, amount });
const bus = [fare('Bus', 'Regular', 14), fare('Bus', 'Student', 13)];
const trip = (id, label, stops, createdAt, fares = bus) => ({
  id, title: id, label, start: stops[0], end: stops.at(-1), passing: stops.slice(1, -1), dropId: null, fares: { end: fares }, createdAt,
});
const main = 'Mansilingan - Central Market';
const road = (from, to) => [at('City Heights', 0), at('711 City High', 1), at('Back up 6', 2), at('BPI Libertad', 3),
  at('BDO Libertad', 4), at('Libertad', 5), at('CyberCenter', 6), at('Gaisano Downtown', 7)].slice(from, to + 1);
const shell = trip('Shell', main, road(0, 7), '2026-01-01');
const handumanan = trip('Shell 2', 'Handumanan - Libertad', road(0, 4), '2026-01-02', [fare('Jeep', 'Regular', 13)]);
const show = (places, name) => places.find((p) => p.name === name)?.rides.map((x) => `${x.label} until ${x.end?.name}`);

// One spot lists every label, each until its own last stop. So does a passing spot.
let net = r.buildNetwork([shell, handumanan]);
assert.deepEqual(show(net, 'Shell'), ['Handumanan - Libertad until BDO Libertad', `${main} until Gaisano Downtown`]);
assert.deepEqual(show(net, 'Back up 6'), show(net, 'Shell'));
assert.deepEqual(show(net, 'BDO Libertad'), [`${main} until Gaisano Downtown`]);
assert.equal(show(net, 'Gaisano Downtown'), undefined);
assert.equal(r.fareFor(net[0].rides[0], 'Jeep', 'Regular'), 13);

// A new spot that links up makes the route longer. The fare stays the one from where you board.
const short = trip('Shell', main, road(0, 4), '2026-01-01');
const onward = trip('BDO', main, road(4, 7), '2026-01-05', [fare('Bus', 'Regular', 12)]);
net = r.buildNetwork([short, onward]);
assert.deepEqual(show(net, 'Shell'), [`${main} until Gaisano Downtown`]);
assert.deepEqual(net.find((p) => p.name === 'Shell').rides[0].passing.map((p) => p.name),
  ['711 City High', 'Back up 6', 'BPI Libertad', 'BDO Libertad', 'Libertad', 'CyberCenter']);
assert.equal(r.fareFor(net.find((p) => p.name === 'Shell').rides[0], 'Bus', 'Regular'), 14);
assert.equal(r.fareFor(net.find((p) => p.name === 'BDO').rides[0], 'Bus', 'Regular'), 12);
assert.equal(net.find((p) => p.name === 'BDO').id, 'BDO');
// A later, shorter one doesn't cut it, and only adds what is new: a stop and a vehicle.
const later = trip('Again', main, [at('City Heights', 0), at('Corner', 1.5), at('Back up 6', 2)], '2026-02-01', [fare('Jeep', 'Regular', 11)]);
net = r.buildNetwork([shell, later]);
assert.equal(net[0].rides.length, 1);
assert.deepEqual(net[0].rides[0].passing.slice(0, 3).map((p) => p.name), ['711 City High', 'Corner', 'Back up 6']);
assert.deepEqual(r.transportsOf(net[0].rides[0]), ['Jeep', 'Bus']);
assert.deepEqual(net[0].rides[0].spots.map((x) => x.id), ['Again', 'Shell']);
// Only linked in through a third spot
assert.equal(r.buildNetwork([trip('a', main, road(0, 2), '1'), trip('c', main, road(5, 7), '3'), trip('b', main, road(2, 5), '2')])
  .find((p) => p.name === 'a').rides[0].end.name, 'Gaisano Downtown');

// The way back is a ride of its own, with or without passing spots in common
const back = trip('Back', main, [at('Gaisano Downtown', 7), at('Back-up 6', 2, 0.001), at('City Heights', 0)], '2026-01-03');
assert.deepEqual(show(r.buildNetwork([shell, back]), 'Back up 6').sort(), [`${main} until City Heights`, `${main} until Gaisano Downtown`]);
const backShort = trip('Back', main, [at('BDO Libertad', 4), at('Side street', 2.5, 0.01), at('Home', 0.5, 0.01)], '2026-01-03');
assert.equal(r.buildNetwork([short, backShort]).flatMap((p) => p.rides).some((x) => x.passing.some((p) => p.name === 'BDO Libertad') && x.end.name === 'Home'), false);
// Same label, but splitting up after a shared stop: two rides
const branch = trip('Branch', main, [at('City Heights', 0), at('Back up 6', 2), at('Far side', 1, 0.05)], '2026-01-04');
assert.equal(r.buildNetwork([shell, branch])[0].rides.length, 2);
// A loop, a spot with only a start, one with only an end, and none at all
const loop = trip('Loop', 'L', [at('City Heights', 0), at('Back up 6', 2), at('City Heights', 0)], '1');
assert.deepEqual(show(r.buildNetwork([loop]), 'Loop'), ['L until City Heights']);
assert.deepEqual(show(r.buildNetwork([{ ...shell, end: null, passing: [] }]), 'Shell'), [`${main} until undefined`]);
assert.deepEqual(show(r.buildNetwork([{ ...shell, start: null, passing: [] }]), 'Shell'), [`${main} until undefined`]);
assert.deepEqual(r.buildNetwork([]), []);

// Rides of a commute
net = r.buildNetwork([short, onward]);
const dropOf = (routeId, dropId, places = net) => r.destination(r.rideRoute({ id: 'x', routeId, dropId }, places)).name;
assert.equal(dropOf('Shell', null), 'BDO Libertad'); // stored before: the spot's own end, although the route now goes on
assert.equal(dropOf('Shell', 'Back up 6'), 'Back up 6');
assert.equal(dropOf('Shell/BPI Libertad', null), 'BDO Libertad');
const stored = r.toRide(r.buildNetwork([short]).find((p) => p.name === 'Back up 6').rides[0]);
assert.deepEqual(stored, { routeId: 'Shell/Back up 6', dropId: 'Shell/end' });
assert.equal(dropOf(stored.routeId, stored.dropId), 'BDO Libertad');
assert.equal(dropOf('Shell', 'Shell/gone'), 'Gaisano Downtown');
assert.equal(r.rideRoute({ id: 'x', routeId: 'gone', dropId: null }, net), null);
// Totals
const ride = (fares) => ({ ...route, fares: { end: fares.map(([transport, commuter, amount]) => ({ transport, commuter, amount })) } });
const a = ride([['Bus', 'Regular', 14], ['Jeep', 'Regular', 12], ['Jeep', 'Student', 11]]);
const b = ride([['Jeep', 'Regular', 12.1], ['Jeep', 'Student', null]]);
const totals = (rides) => r.totalFares(rides).map((t) => t.text);
assert.deepEqual(totals([a, b]), ['₱24.1 – ₱26.1', '₱11 + ?', '?']);
assert.equal(r.totalFares([a, b])[1].partly, true);
assert.deepEqual(totals([b, b]), ['₱24.2', '?', '?']);
assert.deepEqual(totals([b, null]), ['₱12.1 + ?', '?', '?']); // deleted spot

// Following a commute: ride 1 City Heights to Back up 6 (stops are about 1.1 km apart), then ride 2 on to BPI Libertad
const leg = (a, b) => ({ start: a, end: b, passing: [], dropId: null });
const legs = [leg(at('City Heights', 0), at('Back up 6', 2)), leg(at('Back up 6', 2), at('BPI Libertad', 3))];
const travel = (from, ...positions) => positions.reduce((s, p) => r.followStep(s, legs, typeof p === 'number' ? at('', p) : p), from);
const begin = { n: 0, armed: false };
assert.equal(travel(begin, 0, 1).n, 0);
assert.equal(travel(begin, 0, 1, 1.9).n, 1); // near the drop-off
assert.equal(travel(begin, 0, 1.9, 2, 2.1).n, 1); // still there
assert.equal(travel(begin, 0, 1.9, 2.5).n, 2); // left it: the next ride
assert.equal(travel(begin, 0, 1.9, 2.5, 2.6, 2.9, 3, 4).n, 3); // the last stop stays
assert.equal(travel(begin, 2, 2).n, 0); // never seen on the way
assert.equal(travel({ n: 1, armed: false }, 0, 1).n, 1); // changed by hand, far from the drop-off
assert.equal(travel(begin, 0, 3).n, 0); // a jump past it
assert.equal(travel(begin, 0, { ...at('', 2), accuracy: 2300 }, null).n, 0); // too rough, or none
assert.equal(r.followStep(begin, [], at('', 0)).n, 0);
assert.equal(r.followStep(begin, [leg(at('a', 0), null)], at('', 0)).n, 0);
// Walking: to the first stop, and 330 m from Back up 6 to the next one
const school = at('School', 2, 0.003);
const mixed = r.commuteRoutes([{ id: 'w1', walk: at('City Heights', 0) }, { id: 'x', routeId: 'Shell', dropId: 'Shell/Back up 6' }, { id: 'w2', walk: school }], net);
assert.deepEqual(mixed.map((x) => [x.start?.name, r.destination(x).name]), [[undefined, 'City Heights'], ['City Heights', 'Back up 6'], ['Back up 6', 'School']]);
assert.equal(r.commuteRoutes([{ id: 'x', routeId: 'gone' }, { id: 'w', walk: school }], net)[1].start, null);
const stroll = (...positions) => positions.reduce((s, p) => r.followStep(s, mixed, p), begin).n;
const [home, stop, middle, corner] = [at('', -0.3), at('', 0), at('', 1), at('', 2)];
assert.equal(stroll(home, stop), 1); // at the first stop
assert.equal(stroll(home, stop, middle, middle), 2); // riding
assert.equal(stroll(home, stop, middle, middle, at('', 1.8), at('', 1.85)), 3); // near the corner-off, not walking yet
assert.equal(stroll(home, stop, middle, middle, at('', 1.8), corner, corner), 4); // at it: walk
assert.equal(stroll(home, stop, middle, middle, at('', 1.8), corner, corner, school, school), 5);
console.log('routes: ok');
