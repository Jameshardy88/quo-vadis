// Quo Vadis: a small web server with no add-ons. The page is in public/, the data in DATA_DIR.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { openStore } from './lib/store.mjs';
import { lookUp, placeIdeas } from './lib/geo.mjs';
import { cleanChildren, okId, okKey } from './lib/clean.mjs';
import { addChildren, board, forBoard } from './lib/household.mjs';
import { publicFetch } from './lib/web.mjs';
import { makeSearch } from './lib/search.mjs';
import { clock } from './public/logic.js';

const PUBLIC = join(fileURLToPath(new URL('.', import.meta.url)), 'public');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json', '.txt': 'text/plain; charset=utf-8' };
const SAFE = {
  'content-security-policy': "default-src 'self'; img-src 'self' blob: data:; style-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'self'",
  'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer',
};
class Oops extends Error { constructor(status, msg) { super(msg); this.status = status; } }

export function makeApp({ dataDir, zone = 'Europe/London', fetcher = fetch, web = publicFetch, wait }) {
  const store = openStore(dataDir);
  const today = () => clock(zone).day;
  const place = () => placeIdeas(store, fetcher).catch((e) => console.warn('Could not look up postcodes yet:', e.message));

  const search = makeSearch({ store, fetcher, web, zone, place, wait });

  const body = async (req, max) => {
    const parts = []; let n = 0;
    for await (const c of req) { n += c.length; if (n > max) throw new Oops(413, 'That file is too big.'); parts.push(c); }
    return Buffer.concat(parts);
  };
  const json = async (req, max = 100_000) => { try { return JSON.parse((await body(req, max)).toString('utf8') || '{}'); } catch (e) { if (e instanceof Oops) throw e; throw new Oops(400, 'That did not make sense.'); } };
  const state = () => ({ zone, family: store.family(), ideas: store.ideas(), choices: store.choices(), corkboard: store.corkboard() });

  async function api(req, path) {
    const m = req.method, [, , what, id] = path.split('/');
    // Other websites can't send this header, so they can't change anything here.
    if (m !== 'GET' && req.headers['x-quo-vadis'] !== '1') throw new Oops(403, 'Open Quo Vadis to do that.');
    if (what === 'health' && m === 'GET') return { ok: true };
    if (what === 'state' && m === 'GET') return state();
    if (what === 'export' && m === 'GET') return store.exportAll();
    if (what === 'import' && m === 'POST') { const n = store.importAll(await json(req, 60_000_000)); if (!n) throw new Oops(400, "That isn't a Quo Vadis file."); await place(); return n; }
    if (what === 'photos' && m === 'POST') { const f = store.savePhoto(await body(req, 15_000_000)); if (!f) throw new Oops(400, 'Please choose a JPG, PNG or WebP picture.'); return { photo: f }; }
    if (what === 'family' && m === 'PUT') {
      const f = await json(req), was = store.family(); let note = '';
      const code = String(f.postcode || '').trim().toUpperCase();
      if (code && was?.postcode === code && typeof was.lat === 'number') Object.assign(f, { lat: was.lat, lon: was.lon, area: was.area });
      else {
        f.lat = f.lon = null; f.area = '';
        if (code) try { const p = (await lookUp([code], fetcher)).get(code); if (p) Object.assign(f, p); else note = "We couldn't find that postcode, so drive times won't show."; } catch { note = "Saved, but we couldn't look up the postcode. Drive times will appear once it works."; }
      }
      const family = store.saveFamily(f); place();
      return { family, note };
    }
    // Corkboard asks for these. It sends the same header as the page when it changes something.
    if (what === 'household') {
      if (!id && m === 'GET') return board(store, today());
      if (id === 'children' && m === 'POST') return { added: addChildren(store, cleanChildren((await json(req)).children), today()) };
      if (id === 'link' && m === 'POST') { store.saveCorkboard((await json(req)).corkboard); return { ok: true }; }
      const idea = m === 'GET' && okId(id) && forBoard(store, id, today());
      if (idea) return { app: 'quo-vadis', idea };
      throw new Oops(404, 'That idea has gone.');
    }
    if (what === 'search') {
      if (!id && m === 'GET') return search.view();
      if (!id && m === 'PUT') {
        const d = await json(req), was = store.search(), key = typeof d.key === 'string' ? d.key.trim() : d.key;
        if (key && !okKey(key)) throw new Oops(400, "That key doesn't look right. It should start with sk-or-");
        // No key sent means keep the one we have. null means forget it.
        store.saveSearch({ pages: d.pages, model: d.model, key: key === null ? '' : key || was.key });
        return search.view();
      }
      if (id === 'models' && m === 'GET') { try { return await search.models(); } catch { throw new Oops(502, "Couldn't get the list of free models. Automatic still works."); } }
      if (id === 'run' && m === 'POST') { if (!search.ready()) throw new Oops(400, 'Add a page and your OpenRouter key first.'); const d = await json(req); search.start(d.phone); return search.view(); }
    }
    if (what === 'ideas') {
      if (m === 'POST') { const d = await json(req), n = 'simple' in d ? store.addSimple(d.simple, today()) : store.addIdea(d, today()); if (!n) throw new Oops(400, 'It needs a name.'); if (!store.choices()[n]) store.choose(n, { v: d.fav || 'simple' in d ? 'fav' : 'yes', at: today() }); await place(); return { id: n }; }
      if (!okId(id)) throw new Oops(404, 'Not found.');
      if (m === 'PATCH') { const d = await json(req); if (!store.idea(id)) throw new Oops(404, 'That idea has gone.'); if (!store.editIdea(id, d)) throw new Oops(400, 'It needs a name.'); await place(); return { ok: true }; }
      if (m === 'DELETE') { if (store.idea(id)?.source !== 'us') throw new Oops(400, 'Only ideas you added can be deleted.'); store.removeIdea(id); return { ok: true }; }
    }
    if (what === 'choices' && okId(id)) {
      if (m === 'PUT') { if (!store.choose(id, await json(req))) throw new Oops(400, 'That did not save.'); return { ok: true }; }
      if (m === 'DELETE') { store.unchoose(id); return { ok: true }; }
    }
    throw new Oops(404, 'Not found.');
  }

  const server = createServer(async (req, res) => {
    const send = (status, head, data) => { res.writeHead(status, { ...SAFE, ...head }); res.end(req.method === 'HEAD' ? undefined : data); };
    try {
      const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
      if (path.startsWith('/api/')) {
        const out = await api(req, path);
        return send(200, { 'content-type': 'application/json', 'cache-control': 'no-store', ...(path === '/api/export' ? { 'content-disposition': `attachment; filename="quo-vadis-${today()}.json"` } : {}) }, JSON.stringify(out));
      }
      if (req.method !== 'GET' && req.method !== 'HEAD') throw new Oops(405, 'Not allowed.');
      const photo = /^\/photos\/([\w-]+\.(?:jpg|png|webp))$/.exec(path);
      const rel = normalize(path === '/' ? '/index.html' : path);
      if (rel.includes('..') || rel.includes('\0')) throw new Oops(404, 'Not found.');
      const file = photo ? join(dataDir, 'photos', photo[1]) : join(PUBLIC, rel);
      const data = await readFile(file).catch(() => { throw new Oops(404, 'Not found.'); });
      send(200, { 'content-type': TYPES[extname(file)] || 'application/octet-stream', 'cache-control': photo || rel.startsWith('/fonts/') ? 'public, max-age=31536000, immutable' : 'no-cache' }, data);
    } catch (e) {
      const status = e.status || (e instanceof URIError ? 400 : 500);
      if (status === 500) console.error(e);
      if (!res.headersSent) send(status, { 'content-type': 'application/json' }, JSON.stringify({ error: status === 500 ? 'Something went wrong. Please try again.' : e.message }));
      else res.end();
    }
  });
  return { server, store, place, today, search };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { DATA_DIR = './data', BACKUP_DIR = './backups', PORT = '3010', TZ_NAME = process.env.TZ || 'Europe/London', BACKUP_KEEP = '14' } = process.env;
  const app = makeApp({ dataDir: DATA_DIR, zone: TZ_NAME });
  let last = '';
  const chores = async () => {
    await app.place();
    // A saved postcode that couldn't be looked up earlier gets another go.
    const f = app.store.family();
    if (f?.postcode && typeof f.lat !== 'number') try { const p = (await lookUp([f.postcode])).get(f.postcode); if (p) app.store.saveFamily({ ...app.store.family(), ...p }); } catch { /* next hour */ }
    if (last !== app.today()) try { app.store.backup(BACKUP_DIR, app.today(), Number(BACKUP_KEEP) || 14); last = app.today(); } catch (e) { console.error('Backup failed:', e.message); }
    app.search.tick();
  };
  app.server.listen(Number(PORT), () => console.log(`Quo Vadis is ready on port ${PORT}`));
  chores(); setInterval(chores, 3_600_000).unref();
  for (const s of ['SIGTERM', 'SIGINT']) process.on(s, () => { app.search.stop(); app.server.close(() => { app.store.close(); process.exit(0); }); setTimeout(() => process.exit(0), 3000).unref(); });
}
