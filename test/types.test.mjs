import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { backedUp } from '../lib/check.mjs';
import { cleanIdea } from '../lib/clean.mjs';
import { openStore } from '../lib/store.mjs';
import { TYPES, typesOf } from '../public/logic.js';
import { SIMPLE, simpleIdea } from '../public/simple.js';

const guess = (name, blurb = '', place = '') => typesOf({ name, blurb, place });
test('sorts ideas by their words', () => {
  for (const [args, want] of [
    [['Snowdrop walk', 'A gentle stroll.', 'Testham Abbey Gardens'], ['nature', 'museum']],
    [['Testham Farm Park', 'Feed the lambs. There is a cafe.'], ['animals']],
    [['Viking Day', 'Meet a Viking.', 'Testham Museum'], ['museum']],
    [['Jump In', 'Bounce about.', 'Testham Trampoline Park'], ['active']],
    [['Skate park'], ['active']],
    [['Country park'], ['nature']],
    [['Cinderella', 'The family panto.', 'Testham Theatre'], ['show']],
    [['Little Explorers', 'Crafts and stories for under fives.'], ['make']],
    [['Café breakfast'], ['food']],
    [['Mystery'], []],
  ]) assert.deepEqual(guess(...args), want, args[0]);
});
test('a chosen type always wins, even none', () => {
  const zoo = { name: 'Zoo', place: '', blurb: '' };
  assert.deepEqual(typesOf({ ...zoo, types: ['food'] }), ['food']);
  assert.deepEqual(typesOf({ ...zoo, types: [], edited: ['types'] }), []);
  assert.deepEqual(typesOf({ ...zoo, types: [], edited: [] }), ['animals']);
  assert.deepEqual(typesOf(zoo, ['show']), ['show']);
});
test('only known types are kept', () => {
  assert.deepEqual(cleanIdea({ types: ['museum', 'nature', 'museum', 'x', 4] }).types, ['nature', 'museum']);
  assert.deepEqual(cleanIdea({ types: 'nature' }).types, []);
  assert.deepEqual(cleanIdea(backedUp({ types: ['animals', 'nope'] }, 'words', '2026-12-29'), ['types']).types, ['animals']);
  for (const s of SIMPLE.flatMap(([, l]) => l)) { const t = simpleIdea(s.key).types; assert.ok(t.every((x) => TYPES.some(([v]) => v === x)) && t.length <= 3, s.key); assert.equal(t.includes('home'), !!s.home); }
});
test('are saved, and older ideas still work', () => {
  const s = openStore(mkdtempSync(join(tmpdir(), 'qvt-')));
  const id = s.addIdea({ name: 'Zoo' }, '2026-12-29'); assert.deepEqual(typesOf(s.idea(id)), ['animals']);
  s.editIdea(id, { types: ['show'] }); assert.deepEqual(typesOf(s.idea(id)), ['show']);
  s.editIdea(id, { types: [] }); assert.deepEqual(typesOf(s.idea(id)), []);
  assert.deepEqual(typesOf(s.idea(s.addFound({ name: 'Zoo', types: ['make'] }, '2026-12-29'))), ['make']);
  s.close();
});
