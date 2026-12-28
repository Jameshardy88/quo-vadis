import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { makeApp } from '../server.mjs';
import { ART, cleanChoice, okId } from '../lib/clean.mjs';
import { costFor, driveMins, justDone, lastWent, openOn } from '../public/logic.js';
import { SIMPLE, simpleIdea } from '../public/simple.js';

const T = '2026-12-28', all = SIMPLE.flatMap(([, l]) => l);
test('says how long since we last went', () => {
  const says = { [T]: 'Done today', '2026-12-27': 'Done yesterday', '2026-12-20': 'Last done 8 days ago', '2026-12-07': 'Last done 3 weeks ago', '2026-09-28': 'Last done 3 months ago', '2025-12-01': 'Last done 1 year ago', '2027-01-01': '', '': '' };
  for (const [d, s] of Object.entries(says)) assert.equal(lastWent(d, T), s, d);
  assert.equal(justDone('2026-12-10', T), true); assert.equal(justDone('2026-12-07', T), false); assert.equal(justDone('', T), false);
});
test('the ready-made list is sound', () => {
  assert.equal(new Set(all.map((s) => s.key)).size, all.length); assert.equal(new Set(all.map((s) => s.name)).size, all.length);
  for (const s of all) { assert.ok(okId('simple-' + s.key)); assert.ok(ART.includes(s.art), s.art); assert.ok(['indoor', 'outdoor', 'both'].includes(s.setting)); assert.ok(s.blurb); }
  const f = { adults: 2, children: [{ dob: '2020-01-01' }] };
  assert.equal(costFor(simpleIdea('playground'), f, T), 0); assert.equal(costFor(simpleIdea('swimming'), f, T), null);
  assert.equal(openOn(simpleIdea('playground'), T), 'yes'); assert.equal(driveMins(simpleIdea('film'), {}), 0); assert.equal(simpleIdea('nope'), null);
});
test('favourites keep their date and rating', () => {
  assert.deepEqual(cleanChoice({ v: 'fav', at: T, rate: 'love', last: T }), { v: 'fav', at: T, rate: 'love', last: T });
  assert.deepEqual(cleanChoice({ v: 'fav', at: T, rate: 'never', last: 'soon' }), { v: 'fav', at: T });
  assert.deepEqual(cleanChoice({ v: 'been', at: T, rate: 'never' }), { v: 'been', at: T, rate: 'never' });
});
test('adds simple ideas once, and your own', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'qvf-')), app = makeApp({ dataDir: dir, fetcher: async () => { throw new Error('offline'); } });
  await new Promise((r) => app.server.listen(0, r));
  const call = async (m, p, b) => { const r = await fetch(`http://127.0.0.1:${app.server.address().port}/api/${p}`, { method: m, headers: { 'x-quo-vadis': '1' }, body: b && JSON.stringify(b) }); return { status: r.status, body: await r.json() }; };
  try {
    await call('POST', 'ideas', { simple: 'swimming' }); await call('PUT', 'choices/simple-swimming', { v: 'fav', at: T, last: T }); await call('POST', 'ideas', { simple: 'swimming' });
    const { body: { id } } = await call('POST', 'ideas', { name: 'Our park', setting: 'outdoor', fav: true });
    assert.equal((await call('POST', 'ideas', { simple: 'nope' })).status, 400);
    const s = (await call('GET', 'state')).body;
    assert.equal(Object.keys(s.ideas).length, 2); assert.equal(s.choices['simple-swimming'].last, T); assert.equal(s.choices[id].v, 'fav'); assert.equal(s.ideas['simple-swimming'].art, 'swim');
    assert.equal((await call('DELETE', 'ideas/simple-swimming')).status, 200);
  } finally { app.server.close(); app.server.closeAllConnections(); app.store.close(); rmSync(dir, { recursive: true }); }
});
