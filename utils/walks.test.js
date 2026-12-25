// Run: node utils/walks.test.js
import assert from 'node:assert/strict';
import { validateWalk, walkLength, walkPlaces } from './walks.js';
import { commuteText, rideText, walkText } from './shareText.js';

const at = (name, n) => ({ name, latitude: 10 + n / 100, longitude: 122 });
const walk = { id: 'a', start: at('City Heights', 0), end: at('711 City High', 1), passing: [{ id: 'p', ...at('', 0.5) }], tags: { light: 'dark', flood: null } };
assert.equal(validateWalk(walk), null);
assert.match(validateWalk({ ...walk, end: null }), /Pin the end/);
assert.match(validateWalk({ ...walk, start: at(' ', 0) }), /Name the start/);
assert.match(validateWalk({ ...walk, passing: [{ id: 'p', name: 'x' }] }), /on the way/);
assert(Math.abs(walkLength(walk) - 1.11) < 0.01);
assert.deepEqual(walkPlaces([walk, { ...walk, id: 'b' }, { ...walk, id: 'c', start: at('Far', 3) }]).map((p) => p.walks.length), [2, 1]);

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
