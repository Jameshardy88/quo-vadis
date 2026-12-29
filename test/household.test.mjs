import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { makeApp } from '../server.mjs';
import { newChildren } from '../lib/household.mjs';
import { plus } from '../public/logic.js';

const app = makeApp({ dataDir: mkdtempSync(join(tmpdir(), 'qv-')), fetcher: async () => ({ ok: true, json: async () => ({ result: [] }) }) });
await new Promise((r) => app.server.listen(0, r));
test.after(() => { app.server.close(); app.store.close(); });
const call = async (m, path, data, head = { 'x-quo-vadis': '1' }) => {
  const r = await fetch(`http://127.0.0.1:${app.server.address().port}/api/${path}`, { method: m, headers: head, body: data && JSON.stringify(data) });
  return { status: r.status, body: await r.json() };
};
const t = app.today();

test('Corkboard sees the shortlist and favourites, and nothing else', async () => {
  app.store.saveFamily({ adults: 2, children: [{ name: 'Ash', dob: '2019-06-10' }] });
  const add = (name, v, more = {}) => { const id = app.store.addIdea({ name, ...more }, t); app.store.choose(id, { v }); return id; };
  add('Park', 'fav'); const farm = add('Farm', 'yes', { end: plus(t, 5), priceUs: 20, driveUs: 15 });
  add('Old fair', 'yes', { end: plus(t, -1) }); const no = add('Opera', 'no'); add('Later', 'later');
  const { body } = await call('GET', 'household');
  assert.equal(body.app, 'quo-vadis'); assert.deepEqual(body.ideas.map((i) => i.name), ['Farm', 'Park']);
  assert.deepEqual([body.ideas[0].cost, body.ideas[0].drive, body.ideas[0].fav, body.ideas[1].fav, body.ideas[0].path], [20, 15, false, true, `/?idea=${farm}`]);
  assert.equal((await call('GET', `household/${no}`)).body.idea.name, 'Opera', 'any one idea can be asked for');
  assert.equal((await call('GET', 'household/gone')).status, 404);
  assert.ok(!('notes' in body.ideas[0]));
});
test('adds birthdays without changing or doubling anyone', async () => {
  const kids = [{ name: 'ash', dob: '2018-01-01' }, { name: 'Robin', dob: '2025-02-03' }, { name: 'Bad', dob: 'x' }, { name: 'Grown', dob: '1990-01-01' }];
  assert.equal((await call('POST', 'household/children', { children: kids }, {})).status, 403);
  assert.deepEqual((await call('POST', 'household/children', { children: kids })).body.added, ['Robin']);
  assert.deepEqual((await call('POST', 'household/children', { children: kids })).body.added, []);
  assert.deepEqual(app.store.family().children, [{ name: 'Ash', dob: '2019-06-10' }, { name: 'Robin', dob: '2025-02-03' }]);
  const d = '2020-01-01';
  assert.deepEqual(newChildren([{ name: 'Sam', dob: d }], [{ name: 'Samuel', dob: d }]), [], 'a short name');
  assert.equal(newChildren([{ name: 'Sam', dob: d }], [{ name: 'Sam', dob: d }, { name: 'Alex', dob: d }]).length, 1, 'twins');
});
test('remembers where Corkboard is, if it is a real address', async () => {
  await call('POST', 'household/link', { corkboard: 'https://board.example/' });
  assert.equal((await call('GET', 'state')).body.corkboard, 'https://board.example');
  await call('POST', 'household/link', { corkboard: 'javascript:alert(1)' });
  assert.equal((await call('GET', 'state')).body.corkboard, '');
});
