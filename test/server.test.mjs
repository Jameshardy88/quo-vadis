import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { makeApp } from '../server.mjs';

const dir = mkdtempSync(join(tmpdir(), 'qv-'));
const asked = [];
// Stands in for postcodes.io.
const fetcher = async (_u, o) => { const { postcodes } = JSON.parse(o.body); asked.push(...postcodes); return { ok: true, json: async () => ({ result: postcodes.map((q) => ({ query: q, result: q.startsWith('ZZ') ? null : { latitude: 51.5, longitude: -0.1, parish: 'Testham' } })) }) }; };
const app = makeApp({ dataDir: dir, fetcher });
await new Promise((r) => app.server.listen(0, r));
const base = `http://127.0.0.1:${app.server.address().port}`;
const call = async (m, p, b, h = { 'x-quo-vadis': '1' }) => { const r = await fetch(base + p, { method: m, headers: h, body: b && (Buffer.isBuffer(b) ? b : JSON.stringify(b)) }); return { status: r.status, body: await r.json().catch(() => null), head: r.headers }; };
test.after(() => { app.server.close(); app.server.closeAllConnections(); app.store.close(); rmSync(dir, { recursive: true }); });

test('serves the page, and nothing outside it', async () => {
  const r = await fetch(base + '/');
  assert.equal(r.status, 200);
  assert.match(r.headers.get('content-security-policy'), /default-src 'self'/);
  for (const p of ['/../server.mjs', '/%2e%2e/package.json', '/..%2fserver.mjs', '/photos/../quo-vadis.db', '/nope', '/%zz']) assert.ok((await fetch(base + p)).status >= 400, p);
});
test('other websites cannot change anything', async () => {
  assert.equal((await call('POST', '/api/ideas', { name: 'X' }, {})).status, 403);
  assert.equal((await call('PUT', '/api/family', {}, {})).status, 403);
});
test('saves the family and finds the postcode once', async () => {
  const f = { adults: 2, children: [{ name: 'Big', dob: '2019-06-10' }, { name: '', dob: 'x' }], postcode: 'ab1 2cd', holidays: [] };
  const a = await call('PUT', '/api/family', f);
  assert.equal(a.body.family.area, 'Testham');
  assert.equal(a.body.family.children.length, 1);
  await call('PUT', '/api/family', { ...f, adults: 3 });
  assert.equal(asked.filter((x) => x === 'AB1 2CD').length, 1);
  assert.match((await call('PUT', '/api/family', { ...f, postcode: 'ZZ9 9ZZ' })).body.note, /couldn't find/);
});
test('add, edit, choose, delete', async () => {
  const { body: { id } } = await call('POST', '/api/ideas', { name: ' Park ', postcode: 'ab1 2cd', url: 'javascript:alert(1)', source: 'search', junk: 1 });
  let s = (await call('GET', '/api/state')).body;
  assert.equal(s.ideas[id].name, 'Park'); assert.equal(s.ideas[id].url, ''); assert.equal(s.ideas[id].source, 'us'); assert.equal(s.ideas[id].lat, 51.5); assert.equal(s.choices[id].v, 'yes');
  assert.equal((await call('PATCH', '/api/ideas/' + id, { hours: '9 to 5', source: 'search' })).status, 200);
  assert.equal((await call('PATCH', '/api/ideas/' + id, { name: '' })).status, 400);
  assert.equal((await call('PUT', '/api/choices/' + id, { v: 'maybe' })).status, 400);
  assert.equal((await call('PUT', '/api/choices/nothing-here', { v: 'yes' })).status, 400);
  assert.equal((await call('PUT', '/api/choices/' + id, { v: 'been', rate: 'love', at: '2027-01-01' })).status, 200);
  s = (await call('GET', '/api/state')).body;
  assert.equal(s.ideas[id].source, 'us'); assert.ok(s.ideas[id].edited.includes('hours')); assert.equal(s.choices[id].rate, 'love');
  assert.equal((await call('DELETE', '/api/ideas/' + id)).status, 200);
  assert.deepEqual(Object.keys((await call('GET', '/api/state')).body.choices), []);
});
test('photos must be pictures', async () => {
  assert.equal((await call('POST', '/api/photos', Buffer.from('<script>'))).status, 400);
  const r = await call('POST', '/api/photos', Buffer.from([0xff, 0xd8, 0xff, 0xe0]));
  assert.equal((await fetch(`${base}/photos/${r.body.photo}`)).headers.get('content-type'), 'image/jpeg');
});
test('loads a file without replacing anything, and saves a copy', async () => {
  const pack = { app: 'quo-vadis', ideas: { zoo: { name: 'Zoo', photo: 'z.jpg', tickets: [{ from: 0, to: 120, price: 2 }] }, '../bad': { name: 'Bad' } }, choices: { zoo: { v: 'no' } }, photos: { 'z.jpg': Buffer.from([0xff, 0xd8, 1]).toString('base64') } };
  assert.deepEqual((await call('POST', '/api/import', pack)).body, { ideas: 1, choices: 1, skipped: 1 });
  pack.ideas.zoo.name = 'Other';
  await call('POST', '/api/import', pack);
  const out = (await call('GET', '/api/export')).body;
  assert.equal(out.ideas.zoo.name, 'Zoo'); assert.equal(Object.keys(out.photos).length, 1);
  assert.equal((await call('POST', '/api/import', { hello: 1 })).status, 400);
  assert.equal((await call('DELETE', '/api/ideas/zoo')).status, 400);
});
test('keeps the newest backups', () => {
  for (const d of ['2027-01-01', '2027-01-02', '2027-01-03']) app.store.backup(join(dir, 'b'), d, 2);
  assert.deepEqual(readdirSync(join(dir, 'b')), ['quo-vadis-2027-01-02.db', 'quo-vadis-2027-01-03.db']);
});
