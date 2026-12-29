import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { makeApp } from '../server.mjs';
import { backedUp, dateOn, factOn, findName, same, seasonal, ticketsOn, tidy } from '../lib/check.mjs';
import { isPublic, mainPart, publicFetch, readPage } from '../lib/web.mjs';
import { freeModels, searchDue } from '../lib/search.mjs';
import { plus } from '../public/logic.js';

const T = '2026-12-28';

test('reads a page as words and links, never as code', () => {
  const p = readPage('<meta property="og:image" content="/a.jpg"><script>evil()</script><nav><a href="/x">Menu</a></nav><h2><a href="/trail?utm_source=z#top">Pirate &amp; Parrot Trail</a></h2><p>Adults &pound;9</p><a href="javascript:bad()">No</a><script>unclosed', 'https://example.org/on');
  assert.equal(p.image, 'https://example.org/a.jpg');
  assert.deepEqual(p.links, ['https://example.org/trail']);
  assert.match(p.text, /Pirate & Parrot Trail \[L1\]/);
  assert.match(p.text, /Adults £9/);
  assert.doesNotMatch(p.text, /evil|unclosed|Menu/);
});
test('copes with a nasty page quickly', () => {
  const t = Date.now();
  for (const bad of ['<a ', '<script', '<!--', '<a href="', '&', '<svg>']) readPage(bad.repeat(200_000), 'https://example.org/');
  assert.ok(Date.now() - t < 8000);
});
test('never opens anything on the home network', async () => {
  for (const ip of ['127.0.0.1', '192.168.1.10', '10.1.1.1', '172.20.0.1', '100.100.1.1', '169.254.169.254', '::1', 'fd00::1', 'fe80::1', '::ffff:192.168.1.1', '2002:c0a8:0101::1', 'x']) assert.equal(isPublic(ip), false, ip);
  for (const ip of ['93.184.216.34', '2606:4700::1']) assert.equal(isPublic(ip), true, ip);
  for (const u of ['http://127.0.0.1/', 'http://[::1]/', 'http://localhost/', 'http://2130706433/', 'https://example.org:8443/', 'file:///etc/passwd']) await assert.rejects(publicFetch(u), undefined, u);
});
test('only believes dates that are on the page', () => {
  const on = (d, t) => dateOn(d, t, T);
  assert.ok(on('2027-02-14', 'Sunday 14th February 2027')); assert.ok(on('2027-02-14', 'Feb 14')); assert.ok(on('2027-02-14', '14/02/27'));
  assert.ok(on('2027-02-13', '13 - 21 February 2027')); assert.ok(on('2027-02-13', 'Sat 13 to Sun 21 Feb')); assert.ok(on('2027-02-15', '14, 15 and 16 February'));
  assert.ok(!on('2027-02-14', '14 February 2026')); assert.ok(!on('2027-02-14', '14 March 2027')); assert.ok(!on('2027-02-04', '14 February 2027')); assert.ok(!on('2028-02-14', '14 February')); assert.ok(!on('2027-02-14', '£14 February'));
});
test('only believes prices that are on the page', () => {
  const page = 'Adults £9, children aged 3 to 15 £6.50, under 3s free. Open 10am to 4pm.';
  const good = [{ from: 0, to: 2, price: 0 }, { from: 3, to: 15, price: 6.5 }, { from: 16, to: 120, price: 9 }];
  assert.deepEqual(ticketsOn(good, page), good);
  assert.deepEqual(ticketsOn(good.map((t) => ({ ...t, price: t.price && t.price + 1 })), page), []);
  assert.deepEqual(ticketsOn([{ from: 0, to: 17, price: 6 }, { from: 18, to: 120, price: 9 }], 'Adult £9, child £6'), [], 'ages not given');
  assert.deepEqual(ticketsOn([{ from: 0, to: 120, price: 9 }], page), []);
  assert.deepEqual(ticketsOn([{ from: 0, to: 120, price: 5 }], 'Tickets £5 each'), [{ from: 0, to: 120, price: 5 }]);
  assert.deepEqual(ticketsOn([{ from: 0, to: 120, price: 5 }], 'Tickets from £5'), []);
  const free = [{ from: 0, to: 120, price: 0 }];
  assert.deepEqual(ticketsOn(free, 'A free event for all the family'), free);
  for (const t of ['Free parking', 'Free with normal admission', 'Free entry for under 5s, others £4', 'Feel free to join']) assert.deepEqual(ticketsOn(free, t), [], t);
});
test('drops facts with numbers that are not there, and tidies dashes', () => {
  assert.equal(factOn('Open 10am\u20134pm', 'Open 10am\u20134pm daily'), 'Open 10am to 4pm');
  assert.equal(factOn('Family ticket £25', 'Family ticket £30, 25 places'), '');
  assert.equal(tidy('Fun \u2014 for all'), 'Fun, for all');
  const d = backedUp({ postcode: 'zz1 1zz', toilets: 'Yes', place: 'Mars', parking: 'Car park on site', ageMin: 5, start: '2027-02-13', end: '2027-03-01' }, 'Ages 5+. Car park. 13 February', T);
  assert.equal(d.postcode, undefined); assert.equal(d.toilets, undefined); assert.equal(d.place, undefined); assert.equal(d.parking, 'Car park on site'); assert.equal(d.ageMin, 5); assert.equal(d.badDate, true);
});
test('spots the same idea twice', () => {
  assert.ok(findName("The Pirate's Trail!", 'pirate\u2019s trail').length); assert.equal(findName('Pirates', 'Pirate').length, 0);
  assert.ok(same({ name: 'The Egg Hunt' }, { name: 'Egg Hunt!', place: 'Testham Hall' }));
  assert.ok(!same({ name: 'Egg Hunt', place: 'Testham Hall' }, { name: 'Egg Hunt', place: 'Otherby Farm' }));
});
test('runs once a week at night, and retries for three nights', () => {
  const s = (last) => ({ key: 'k', pages: ['x'], last }), at = (n, time = '03:00') => ({ day: plus(T, n), time });
  assert.equal(searchDue({ ...s(null), key: '' }, at(0)), false); assert.equal(searchDue(s(null), at(0)), true); assert.equal(searchDue(s(null), at(0, '12:00')), false);
  const ok = s({ day: T, ok: true, tries: 0 }); assert.equal(searchDue(ok, at(6)), false); assert.equal(searchDue(ok, at(7)), true); assert.equal(searchDue(ok, at(7, '12:00')), false); assert.equal(searchDue(ok, at(8, '12:00')), true);
  assert.equal(searchDue(s({ day: T, ok: false, tries: 1 }), at(1)), true); assert.equal(searchDue(s({ day: T, ok: false, tries: 3 }), at(1)), false);
});

// ---------- a whole search, with made-up pages and a pretend model
const year = new Date().getUTCFullYear() + 1, KEY = 'sk-or-v1-madeupkey12345';
const site = {
  'https://example.org/on': `<h1>What's on</h1><p>${'Lots to do in Testham this year. '.repeat(12)}</p>
    <div><h2><a href="/trail">Pirate Trail</a></h2><p>13 to 21 February ${year}</p></div>
    <div><h2><a href="/zoo">Testham Zoo</a></h2><p>Open all year</p></div>
    <div><h2><a href="/no">Bug Day</a></h2><p>1 March ${year}</p></div>
    <div><h2><a href="http://192.168.1.1/">Old Fair</a></h2><p>2 March ${year}</p></div>`,
  'https://example.org/trail': `<meta property="og:image" content="/pirate.jpg"><h1>Pirate Trail</h1><p>13 to 21 February ${year}, 10am to 4pm at Testham Castle, AB1 2CD.</p><p>Adults £9, children aged 3 to 15 £6.50, under 3s free. Café on site.</p>`,
};
const pic = Buffer.from([0xff, 0xd8, 0xff, 0xe0]);
const web = async (u) => { const b = u.endsWith('.jpg') ? pic : site[u]; return { ok: !!b, status: b ? 200 : 404, url: u, headers: new Headers({ 'content-type': u.endsWith('.jpg') ? 'image/jpeg' : 'text/html' }), body: (async function* () { yield Buffer.from(b || ''); })() }; };
const sent = [], pushed = []; let mood = 'good';
const model = (id, more = {}) => ({ id, context_length: 200000, pricing: { prompt: '0', completion: '0' }, supported_parameters: ['response_format'], architecture: { output_modalities: ['text'] }, ...more });
const answer = (items) => ({ ok: true, status: 200, json: async () => ({ choices: [{ message: { content: 'Here you go:\n' + JSON.stringify({ items }) } }] }) });
const fetcher = async (u, o) => {
  if (u.includes('fcm.googleapis')) { pushed.push(u); return { ok: true }; }
  if (u.includes('postcodes.io')) return { ok: true, json: async () => ({ result: [] }) };
  if (u.endsWith('/models')) return { ok: true, json: async () => ({ data: [model('a/glm-1:free'), model('b/gemma-1:free'), model('c/paid', { pricing: { prompt: '1', completion: '1' } }), model('d/tiny-1.7b:free'), model('e/sneaky:free', { pricing: { prompt: '0', completion: '1' } })] }) };
  const b = JSON.parse(o.body); sent.push({ body: o.body, model: b.model });
  if (mood === 'badkey') return { ok: false, status: 401, json: async () => ({ error: { code: 401 } }) };
  if (mood === 'busy' || b.model === 'a/glm-1:free') return { ok: false, status: 429, json: async () => ({ error: { code: 429, message: 'busy' } }) };
  const user = b.messages[1].content;
  if (!user.startsWith('=== Item')) return answer([{ name: 'Pirate Trail', link: 1, start: `${year}-02-13`, end: `${year}-02-21` }, { name: 'Testham Zoo', link: 2 }, { name: 'Bug Day', link: 3 }, { name: 'Old Fair', link: 4 }, { name: 'Made Up Fair', link: 1 }]);
  return answer([...user.matchAll(/=== Item (\d+): (.+) ===/g)].map(([, n, name]) => name === 'Pirate Trail'
    ? { n: +n, family: true, place: 'Testham Castle', postcode: 'ab12cd', blurb: 'Follow the clues \u2014 find the treasure.', start: `${year}-02-13`, end: `${year}-02-21`, hours: '10am to 4pm', setting: 'outdoor', tickets: [{ from: 0, to: 2, price: 0 }, { from: 3, to: 15, price: 6.5 }, { from: 16, to: 120, price: 9 }], food: 'Café on site', toilets: 'Yes, lots', art: 'signpost' }
    : name === 'Bug Day' ? { n: +n, start: `${year}-04-01`, end: `${year}-04-01` } : { n: +n, blurb: 'A day out.', start: `${year}-03-02`, end: `${year}-03-02`, tickets: [{ from: 0, to: 120, price: 7 }] }));
};
const dir = mkdtempSync(join(tmpdir(), 'qvs-'));
const app = makeApp({ dataDir: dir, fetcher, web, wait: async () => {} });
await new Promise((r) => app.server.listen(0, r));
const call = async (m, p, b) => { const r = await fetch(`http://127.0.0.1:${app.server.address().port}/api/${p}`, { method: m, headers: { 'x-quo-vadis': '1' }, body: b && JSON.stringify(b) }); return { status: r.status, body: await r.json() }; };
test.after(() => { app.server.close(); app.server.closeAllConnections(); app.store.close(); rmSync(dir, { recursive: true }); });

test('the key is kept, but never shown or put in a saved copy', async () => {
  assert.equal((await call('POST', 'search/run')).status, 400);
  assert.equal((await call('PUT', 'search', { pages: [], key: 'hello' })).status, 400);
  const r = await call('PUT', 'search', { pages: ['https://example.org/on', 'javascript:x', 'https://example.org/on'], key: ` ${KEY} `, model: 'c/paid' });
  assert.deepEqual(r.body.pages, ['https://example.org/on']); assert.equal(r.body.model, ''); assert.equal(r.body.hasKey, true);
  assert.equal((await call('PUT', 'search', { pages: ['https://example.org/on'] })).body.hasKey, true);
  for (const p of ['search', 'state', 'export']) assert.ok(!JSON.stringify((await call('GET', p)).body).includes(KEY), p);
  assert.deepEqual((await call('GET', 'export')).body.search.pages, ['https://example.org/on']);
});
test('offers only free models of a useful size', async () => assert.deepEqual((await freeModels(fetcher)).map((m) => m.id), ['a/glm-1:free', 'b/gemma-1:free']));
test('finds new ideas, checks them, and leaves saved ones alone', async () => {
  await call('PUT', 'family', { adults: 2, children: [{ name: 'Secretname', dob: '2019-06-10' }], postcode: 'QQ9 9QQ', holidays: [] });
  const zoo = (await call('POST', 'ideas', { name: 'Testham Zoo', hours: 'Our own times' })).body.id;
  await call('PUT', 'choices/' + zoo, { v: 'no', at: '2026-12-01' });
  await app.search.start();
  const s = (await call('GET', 'state')).body, v = (await call('GET', 'search')).body, got = Object.entries(s.ideas).filter(([id]) => id.startsWith('web-')).map(([, i]) => i);
  assert.deepEqual(got.map((i) => i.name).sort(), ['Old Fair', 'Pirate Trail']);
  const p = got.find((i) => i.name === 'Pirate Trail');
  assert.equal(p.url, 'https://example.org/trail'); assert.equal(p.postcode, 'AB1 2CD'); assert.equal(p.tickets.length, 3); assert.equal(p.end, `${year}-02-21`); assert.equal(p.food, 'Café on site'); assert.equal(p.toilets, '');
  assert.equal(p.blurb, 'Follow the clues, find the treasure.'); assert.match(p.photo, /\.jpg$/); assert.equal(p.credit, 'example.org'); assert.equal(p.source, 'search');
  assert.deepEqual(got.find((i) => i.name === 'Old Fair').tickets, [], 'a price that is not on the page');
  assert.equal(s.ideas[zoo].hours, 'Our own times'); assert.equal(s.choices[zoo].v, 'no');
  assert.equal(v.last.ok, true); assert.equal(v.last.ids.length, 2); assert.equal(v.last.model, 'b/gemma-1:free'); assert.match(v.last.pages[0].note, /dates/);
  const out = sent.map((x) => x.body).join();
  for (const x of ['Secretname', '2019-06-10', 'QQ9', KEY]) assert.ok(!out.includes(x), x);
  assert.equal(pushed.length, 0, 'quiet unless asked');
  const phone = { endpoint: 'https://fcm.googleapis.com/fcm/send/made-up', keys: { p256dh: 'BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4', auth: 'BTBZMqHH6r4Tts7J_aSIgg' } };
  const r = await call('POST', 'search/run', { phone }); assert.equal(r.body.running, true); assert.ok(r.body.left < 40); assert.equal(r.body.pushKey.length, 87);
  await app.search.start({ endpoint: 'https://example.org/' });
  assert.deepEqual(pushed, [phone.endpoint], 'told once');
  assert.ok(!JSON.stringify((await call('GET', 'export')).body).includes('"d"'));
  assert.equal(Object.keys((await call('GET', 'state')).body.ideas).length, 3, 'nothing twice');
});
test('stops politely when it cannot go on', async () => {
  mood = 'busy'; let n = sent.length; await app.search.start();
  let last = app.store.search().last; assert.equal(last.ok, false); assert.equal(last.tries, 1); assert.match(last.msg, /busy/); assert.ok(sent.length - n <= 6);
  mood = 'badkey'; n = sent.length; await app.search.start();
  last = app.store.search().last; assert.equal(last.tries, 2); assert.match(last.msg, /key/); assert.equal(sent.length - n, 1);
  while (app.store.asks() < 40) app.store.countAsk();
  mood = 'good'; n = sent.length; await app.search.start();
  assert.equal(sent.length, n); assert.match(app.store.search().last.msg, /enough/);
});
test("a neighbour's price does not count, but a date above the name does", () => {
  const d = backedUp({ start: '2027-04-03', end: '2027-04-03', tickets: [{ from: 0, to: 120, price: 4 }], priceNote: '£4 each' }, 'Egg Hunt. Lots of fun.', T, 'Entry £4 each. 3 April. Egg Hunt. Lots of fun.');
  assert.equal(d.start, '2027-04-03'); assert.deepEqual(d.tickets, []); assert.equal(d.priceNote, '');
});
test('skips menus, prices in words, and undated seasonal events', () => {
  assert.doesNotMatch(readPage(mainPart('<div>Faraway Castle</div><main id="m"><h2>Egg Hunt</h2></main><p>Foot</p>'), 'https://example.org/').text, /Faraway|Foot/);
  assert.match(mainPart('<p>No main part</p>'), /No main/);
  assert.equal(backedUp({ priceNote: 'fifteen' }, 'Adults fifteen pounds', T).priceNote, '');
  assert.ok(seasonal('Festive Fun')); assert.ok(!seasonal('Farm Park'));
});
