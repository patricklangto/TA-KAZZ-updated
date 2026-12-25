// Run: node utils/walks.test.js
import assert from 'node:assert/strict';
import { alongLine, planWalk, spotsOnWalk, validateWalk, walkLength, walkPlaces } from './walks.js';
import { buildNetwork } from './routes.js';
import { commuteText, rideText, walkText } from './shareText.js';

const at = (name, n) => ({ name, latitude: 10 + n / 100, longitude: 122 });
const walk = { id: 'a', start: at('City Heights', 0), end: at('711 City High', 1), passing: [{ id: 'p', ...at('', 0.5) }], tags: { light: 'dark', flood: null } };
assert.equal(validateWalk(walk), null);
assert.match(validateWalk({ ...walk, end: null }), /Pin the end/);
assert.match(validateWalk({ ...walk, start: at(' ', 0) }), /Name the start/);
assert.match(validateWalk({ ...walk, passing: [{ id: 'p', name: 'x' }] }), /on the way/);
assert(Math.abs(walkLength(walk) - 1.11) < 0.01);
// Every start and end of a saved walk is a place, once
assert.deepEqual(walkPlaces([walk, { ...walk, id: 'b' }, { ...walk, id: 'c', start: at('Far', 3) }]).map((p) => [p.name, p.walks.length]), [['City Heights', 2], ['711 City High', 0], ['Far', 1]]);

// Commute spots are places to walk between, without their rides
const stop = (name, km, east = 0) => ({ id: name, name, latitude: 10 + km / 111.19, longitude: 122 + east / 109.5 });
const spot = { id: 's', title: 'City Height Shell', label: 'A - B', photoAt: 1, start: stop('City Heights', 0), passing: [stop('711 City High', 0.36), stop('Back up 6', 0.8, 0.1)], end: stop('Market', 2), dropId: null, fares: { end: [] } };
const other = { ...spot, id: 't', title: 'Gate', label: 'C - D', photoAt: null, start: stop('Gate', 0.6, 0.02), passing: [], end: stop('Far away', 0.6, 3) };
const network = buildNetwork([spot, other]);
const places = walkPlaces([{ ...walk, start: stop('city heights', 0.1), end: stop('School', -1) }], network);
const place = (name) => places.find((p) => p.name === name);
assert.deepEqual(places.map((p) => p.name).sort(), ['711 City High', 'Back up 6', 'City Height Shell', 'Far away', 'Gate', 'Market', 'School']);
assert.equal(place('City Height Shell').photo.id, 's');
assert.equal(place('City Height Shell').walks.length, 1); // same name, close by
const names = (list) => list.map((p) => p.name);
const plan = planWalk(place('City Height Shell'), place('Back up 6'), network);
assert.deepEqual(names(plan.passing), ['711 City High']);
assert.deepEqual(names(spotsOnWalk(plan, places)), ['711 City High', 'Gate']); // a spot of another route on the same road
assert.deepEqual(names(spotsOnWalk(planWalk(place('Market'), place('City Height Shell'), network), places)), ['Back up 6', 'Gate', '711 City High']);
assert.deepEqual(planWalk(place('Gate'), place('School'), network).passing, []); // no ride passes both
assert(Math.abs(alongLine([stop('', 0), stop('', 1), stop('', 1, 1)], stop('', 0.9, 0.5)).along - 1.5) < 0.01);
assert(Math.abs(alongLine([stop('', 0), stop('', 1)], stop('', 3)).off - 2) < 0.01);

const link = (n) => `https://www.google.com/maps/search/?api=1&query=${10 + n / 100},122`;
assert.equal(walkText(walk), `Walk: City Heights to 711 City High
About 1.1 km
Dark
Not known: sidewalk, road surface, flooding
Start: City Heights
${link(0)}
End: 711 City High
${link(1)}`);

const ride = {
  id: 's', refs: ['s'], stopRefs: [['s/p'], ['s/end']], title: 'Shell', label: 'A - B', start: at('City Heights', 0),
  end: { id: 's/end', ...at('Market', 2) }, passing: [{ id: 's/p', ...at('Back up 6', 1) }], dropId: null,
  fares: { end: [{ transport: 'Bus', commuter: 'Regular', amount: 14 }, { transport: 'Bus', commuter: 'Student', amount: null }] },
};
const text = `Take the Bus with the sign "A - B"
Wait at: Shell
${link(0)}
Pass: Back up 6
Get off at: Market
${link(2)}
Fare: Regular ₱14`;
assert.equal(rideText(ride), text);
const commute = { title: 'School', rides: [{ id: '1', routeId: 's', dropId: 's/end' }, { id: '2', walk: at('Gate', 3) }, { id: '3', routeId: 'gone' }] };
assert.equal(commuteText(commute, [{ rides: [ride] }]), `School

1. ${text}

2. Walk to Gate
${link(3)}

3. This spot was deleted.

Total fare: Regular ₱14 + ?`);
console.log('walks: ok');
