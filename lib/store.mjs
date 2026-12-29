// Everything the family saves, in one small database file on the NAS.
import { DatabaseSync } from 'node:sqlite';
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import { newKeys } from './push.mjs';
import { simpleIdea } from '../public/simple.js';
import { ART, EDITABLE, FOUND, blank, cleanBoard, cleanChoice, cleanFamily, cleanIdea, cleanLast, cleanSearch, okId } from './clean.mjs';

export function openStore(dir) {
  mkdirSync(join(dir, 'photos'), { recursive: true });
  const db = new DatabaseSync(join(dir, 'quo-vadis.db'));
  db.exec(`PRAGMA journal_mode=WAL; PRAGMA busy_timeout=4000;
    CREATE TABLE IF NOT EXISTS ideas(id TEXT PRIMARY KEY, data TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS choices(id TEXT PRIMARY KEY, data TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS settings(id TEXT PRIMARY KEY, data TEXT NOT NULL);`);
  const all = (t) => Object.fromEntries(db.prepare(`SELECT id, data FROM ${t}`).all().map((r) => [r.id, JSON.parse(r.data)]));
  const get = (t, id) => { const r = db.prepare(`SELECT data FROM ${t} WHERE id=?`).get(id); return r ? JSON.parse(r.data) : null; };
  const put = (t, id, d) => { db.prepare(`INSERT INTO ${t}(id,data) VALUES(?,?) ON CONFLICT(id) DO UPDATE SET data=excluded.data`).run(id, JSON.stringify(d)); return d; };
  const del = (t, id) => db.prepare(`DELETE FROM ${t} WHERE id=?`).run(id).changes > 0;
  const whole = (fn) => { db.exec('BEGIN IMMEDIATE'); try { const r = fn(); db.exec('COMMIT'); return r; } catch (e) { db.exec('ROLLBACK'); throw e; } };

  const s = {
    dir,
    family: () => get('settings', 'family'),
    saveFamily: (f) => put('settings', 'family', cleanFamily(f)),
    corkboard: () => get('settings', 'corkboard') || '',
    saveCorkboard: (v) => put('settings', 'corkboard', cleanBoard(v)),
    ideas: () => all('ideas'), idea: (id) => get('ideas', id),
    choices: () => all('choices'),
    /** Adds an idea someone typed in. Everything they filled in counts as theirs. */
    addIdea(raw, today) {
      const d = cleanIdea(raw, EDITABLE);
      if (!d.name) return null;
      const id = 'ours-' + randomUUID().slice(0, 8);
      put('ideas', id, { ...blank(), art: 'hills', ...d, source: 'us', added: today, checked: today, edited: Object.keys(d) });
      return id;
    },
    /** Adds one of the ready-made everyday activities. Adding it twice does nothing. */
    addSimple(key, today) {
      const d = simpleIdea(key), id = 'simple-' + key;
      if (!d) return null;
      if (!get('ideas', id)) put('ideas', id, { ...blank(), ...cleanIdea(d), source: 'us', added: today, checked: today, edited: [] });
      return id;
    },
    /** Adds an idea from the weekly search. It only ever adds: saved ideas are left alone. */
    addFound(raw, today) {
      const d = cleanIdea(raw, FOUND);
      if (!d.name) return null;
      if (!ART.includes(d.art)) d.art = 'hills';
      const id = 'web-' + randomUUID().slice(0, 8);
      put('ideas', id, { ...blank(), ...d, source: 'search', added: today, checked: today, edited: [] });
      return id;
    },
    search: () => ({ ...cleanSearch(get('settings', 'search')), last: get('settings', 'last') }),
    saveSearch: (x) => put('settings', 'search', cleanSearch(x)),
    saveLast: (x) => put('settings', 'last', cleanLast(x)),
    /** Used to sign notifications. Made the first time it's needed, and never leaves the NAS. */
    pushKeys: () => get('settings', 'push') || put('settings', 'push', newKeys()),
    /** How many free requests have been used today. The allowance starts again at midnight UTC. */
    asks: () => { const a = get('settings', 'asks'); return a?.day === new Date().toISOString().slice(0, 10) ? a.n : 0; },
    countAsk: () => put('settings', 'asks', { n: s.asks() + 1, day: new Date().toISOString().slice(0, 10) }),
    /** Someone changing details. Their fields are remembered so a search never overwrites them. */
    editIdea(id, raw) {
      const was = get('ideas', id);
      if (!was) return null;
      const d = cleanIdea(raw, EDITABLE);
      if ('name' in d && !d.name) return null;
      if ('postcode' in d && d.postcode !== was.postcode) { d.lat = null; d.lon = null; }
      if ('photo' in d) { d.credit = ''; d.creditUrl = ''; }
      return put('ideas', id, { ...was, ...d, edited: [...new Set([...(was.edited || []), ...Object.keys(d).filter((k) => EDITABLE.includes(k))])] });
    },
    place: (id, lat, lon) => { const was = get('ideas', id); if (was) put('ideas', id, { ...was, lat, lon }); },
    removeIdea: (id) => whole(() => { del('choices', id); return del('ideas', id); }),
    choose(id, c) { const d = cleanChoice(c); return d && get('ideas', id) ? put('choices', id, d) : null; },
    unchoose: (id) => del('choices', id),
    savePhoto(buf) {
      const kind = buf[0] === 0xff && buf[1] === 0xd8 ? 'jpg' : buf.subarray(0, 4).toString('latin1') === '\x89PNG' ? 'png' : buf.subarray(0, 4).toString('latin1') === 'RIFF' && buf.subarray(8, 12).toString('latin1') === 'WEBP' ? 'webp' : null;
      if (!kind) return null;
      const name = `${randomUUID()}.${kind}`;
      writeFileSync(join(dir, 'photos', name), buf);
      return name;
    },
    exportAll() {
      const ideas = all('ideas'), photos = {};
      for (const i of Object.values(ideas)) { const f = i.photo && join(dir, 'photos', i.photo); if (f && existsSync(f)) photos[i.photo] = readFileSync(f).toString('base64'); }
      // The key stays on the NAS. Only the list of pages goes in the file.
      const { pages, model } = s.search();
      return { app: 'quo-vadis', version: 1, family: s.family(), ideas, choices: all('choices'), photos, search: { pages, model } };
    },
    /** Loads a saved file. Never replaces anything already here. */
    importAll(raw) {
      if (raw?.app !== 'quo-vadis' || typeof raw.ideas !== 'object' || !raw.ideas) return null;
      const n = { ideas: 0, choices: 0, skipped: 0 }, names = {};
      const wanted = new Set(Object.values(raw.ideas).map((i) => i?.photo));
      for (const [name, b] of Object.entries(raw.photos || {})) if (wanted.has(name) && typeof b === 'string') { const f = s.savePhoto(Buffer.from(b, 'base64')); if (f) names[name] = f; }
      whole(() => {
        for (const [id, i] of Object.entries(raw.ideas)) {
          const d = cleanIdea(i);
          if (!okId(id) || !d.name || get('ideas', id)) { n.skipped++; continue; }
          put('ideas', id, { ...blank(), ...d, photo: names[i.photo] || '', source: i.source === 'us' ? 'us' : 'search', added: d.checked, edited: Array.isArray(i.edited) ? i.edited.filter((k) => EDITABLE.includes(k)) : [] });
          n.ideas++;
        }
        for (const [id, c] of Object.entries(raw.choices || {})) { const d = cleanChoice(c); if (d && get('ideas', id) && !get('choices', id)) { put('choices', id, d); n.choices++; } }
        const mine = s.search(), theirs = cleanSearch(raw.search);
        if (!mine.pages.length && theirs.pages.length) s.saveSearch({ ...theirs, key: mine.key });
        const f = s.family(), g = raw.family && cleanFamily(raw.family);
        if (g && !f) put('settings', 'family', g);
        else if (g && f && !f.holidays.length && g.holidays.length) put('settings', 'family', { ...f, holidays: g.holidays });
      });
      return n;
    },
    /** A nightly copy, keeping the newest few. */
    backup(to, day, keep = 14) {
      mkdirSync(to, { recursive: true });
      const f = join(to, `quo-vadis-${day}.db`);
      rmSync(f, { force: true });
      db.prepare('VACUUM INTO ?').run(f);
      for (const x of readdirSync(to).filter((x) => /^quo-vadis-\d{4}-\d{2}-\d{2}\.db$/.test(x)).sort().slice(0, -keep)) rmSync(join(to, x));
      return f;
    },
    close: () => db.close(),
  };
  return s;
}
