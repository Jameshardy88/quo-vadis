import test from 'node:test';
import assert from 'node:assert/strict';
import { ageOn, atSchool, clock, costFor, couldGo, driveMins, openOn, schoolDay, suitsWho, ticketWords } from '../public/logic.js';

const kids = [{ name: 'Big', dob: '2019-06-10' }, { name: 'Small', dob: '2025-03-01' }];
const fam = { adults: 2, children: kids };
const hols = [{ from: '2027-02-15', to: '2027-02-19' }];
const zoo = { tickets: [{ from: 0, to: 2, price: 0 }, { from: 3, to: 15, price: 5.5 }, { from: 16, to: 120, price: 6.5 }] };

test('ages change on the birthday', () => {
  assert.equal(ageOn('2019-06-10', '2027-06-09'), 7);
  assert.equal(ageOn('2019-06-10', '2027-06-10'), 8);
});
test('adds up the real price, and it grows with the children', () => {
  assert.equal(costFor(zoo, fam, '2027-01-02'), 18.5);
  assert.equal(costFor(zoo, fam, '2028-03-01'), 24);
  assert.equal(costFor({ ...zoo, group: [{ adults: 2, children: 3, price: 17 }], extra: 3 }, fam, '2027-01-02'), 20);
  assert.equal(costFor({ ...zoo, priceUs: 0 }, fam, '2027-01-02'), 0);
  assert.equal(costFor({ tickets: [] }, fam, '2027-01-02'), null);
  assert.equal(costFor({ tickets: [{ from: 5, to: 120, price: 4 }] }, fam, '2027-01-02'), null);
});
test('puts ticket prices into words', () => assert.equal(ticketWords(zoo), 'Age 16 and over £6.50, Ages 3 to 15 £5.50, 2 and under free'));
test('knows who is at school and when', () => {
  assert.equal(atSchool(kids[0], '2027-01-06'), true);
  assert.equal(atSchool(kids[1], '2027-01-06'), false);
  assert.equal(schoolDay('2027-02-10', hols), true);
  assert.equal(schoolDay('2027-02-17', hols), false);
  assert.equal(schoolDay('2027-02-13', hols), false);
  assert.equal(schoolDay('2027-02-10', []), false);
});
test('hides things only on in school hours, unless a little one can go', () => {
  const tuesdays = { days: [2], start: '2027-01-12', end: '2027-02-09', ageMin: 5, ageMax: 12 };
  assert.equal(couldGo(tuesdays, kids, hols, '2027-01-01'), false);
  assert.equal(couldGo({ ...tuesdays, ageMin: 0 }, kids, hols, '2027-01-01'), true);
  assert.equal(couldGo({ ...tuesdays, end: '2027-02-16' }, kids, hols, '2027-01-01'), true);
  assert.equal(couldGo({ end: '2026-12-31' }, kids, hols, '2027-01-01'), false);
});
test('knows what is open', () => {
  const p = { days: [0, 6], closes: '16:00', closed: ['2027-01-03'] };
  assert.equal(openOn(p, '2027-01-02'), 'yes');
  assert.equal(openOn(p, '2027-01-03'), 'no');
  assert.equal(openOn(p, '2027-01-04'), 'no');
  assert.equal(openOn({}, '2027-01-04'), 'check');
  assert.equal(openOn(p, '2027-01-02', { day: '2027-01-02', time: '14:50' }, 20), 'no');
  assert.equal(openOn(p, '2027-01-02', { day: '2027-01-02', time: '13:00' }, 20), 'yes');
});
test('suits by age, drive time by distance, UK clock', () => {
  assert.deepEqual(suitsWho({ ageMin: 5, ageMax: 12 }, kids, '2027-01-01').map((k) => k.name), ['Big']);
  assert.equal(driveMins({ lat: 51.5, lon: 0 }, { lat: 51.5, lon: 0 }), 5);
  assert.equal(driveMins({ lat: 51.7, lon: 0 }, { lat: 51.5, lon: 0 }), 30);
  assert.equal(driveMins({}, { lat: 51.5, lon: 0 }), null);
  assert.equal(driveMins({ driveUs: 12 }, {}), 12);
  assert.deepEqual(clock('Europe/London', new Date('2026-12-31T23:30Z')), { day: '2026-12-31', time: '23:30' });
});
test('costs only the children who are coming', () => {
  assert.equal(costFor(zoo, fam, '2027-01-02', [kids[1]]), 13);
  assert.equal(costFor(zoo, fam, '2027-01-02', undefined), 18.5);
});
