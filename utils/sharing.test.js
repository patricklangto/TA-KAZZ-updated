// Run: node utils/sharing.test.js
import assert from 'node:assert/strict';
import { cellsAround, publicPlaces, publicReview, publicSpot, soundReviews, walkCells } from './sharing.js';
import { tagsAlong } from './walks.js';

const stop = (name, km, east = 0) => ({ id: name || `turn${km}`, name, latitude: 10.6 + km / 111.19, longitude: 122.95 + east / 109.3 });
const spot = {
  id: 'r1', title: 'Shell', label: 'A - B', before: [], start: stop('Shell', 0), end: stop('Market', 2), passing: [stop('Back up 6', 1)],
  dropId: null, fares: { end: [{ transport: 'Jeep', commuter: 'Regular', amount: 14 }] }, photoAt: 'x', createdAt: '1', updatedAt: '2', public: true,
};
const shared = { ...publicSpot(spot, 'ana'), id: 'ana_r1' };
assert(!('photoAt' in shared));
assert(cellsAround(stop('', 3)).includes(shared.cell));
assert(!cellsAround(stop('', 30)).includes(shared.cell));
const broken = [{ id: 'x' }, { ...shared, id: 'y', title: 5 }, { ...shared, id: 'z', passing: [{ name: {}, latitude: 'a', longitude: 1 }] }];
const places = publicPlaces([shared, { ...shared, id: 'ben_q', label: 'C - D' }, ...broken]);
assert.deepEqual(places.map((p) => [p.name, p.rides.map((r) => [r.label, r.publicId, r.end.name])]), [['Shell', [['A - B', 'ana_r1', 'Market'], ['C - D', 'ben_q', 'Market']]]]);

// Reviews: the majority of the people who rated each part of the road, one vote each
const walk = (from, to, tags, by, updatedAt = '1') => ({ start: stop('a', from), end: stop('b', to), passing: [], tags, by, updatedAt });
const mine = walk(0, 2, {});
const found = (reviews) => Object.fromEntries(tagsAlong(mine, reviews).map((t) => [t.key, t.options.map((o) => [o.value, Math.round(o.share * 10) / 10, `${o.agree} of ${t.people}`])]));
assert.deepEqual(found([walk(0, 2, { light: 'dark' }, 'ana'), walk(2, 0, { light: 'dark' }, 'ben'), walk(0, 2, { light: 'bright', flood: 'no' }, 'cy')]),
  { light: [['dark', 1, '2 of 3']], flood: [['no', 1, '1 of 1']] });
// only a part of it, and the other part is different
assert.deepEqual(found([walk(-1, 1, { light: 'dark' }, 'ana'), walk(1, 5, { light: 'bright' }, 'ben')]).light.map(([v, s]) => [v, s]), [['dark', 0.5], ['bright', 0.5]]);
// someone's later review replaces their earlier one, a tie shows the worse, a crossing road doesn't count
assert.deepEqual(found([walk(0, 2, { light: 'dark' }, 'ana', '1'), walk(0, 2, { light: 'bright' }, 'ana', '2')]).light, [['bright', 1, '1 of 1']]);
assert.deepEqual(found([walk(0, 2, { light: 'bright' }, 'ana'), walk(0, 2, { light: 'dark' }, 'ben')]).light, [['dark', 1, '1 of 2']]);
assert.deepEqual(found([{ start: stop('a', 1, -1), end: stop('b', 1, 1), passing: [], tags: { light: 'dark' }, by: 'ana', updatedAt: '1' }]), {});

const review = publicReview({ ...walk(0, 2, { light: 'dark' }), note: 'ok' }, 'ana');
assert(review.cells.length >= 2 && review.cells.length <= 4);
assert(walkCells(mine).some((c) => review.cells.includes(c)));
assert.equal(soundReviews([review, { ...review, start: null }, { ...review, note: {} }, { ...review, passing: [{ latitude: 1 }] }]).length, 1);
console.log('sharing: ok');
