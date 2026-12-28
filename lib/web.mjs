// Reads public web pages. Only real internet addresses are allowed, so a link on a page
// can never make the NAS open something on the home network.
import { request as http } from 'node:http';
import { request as https } from 'node:https';
import { lookup } from 'node:dns';
import { BlockList, isIP } from 'node:net';
import { Readable } from 'node:stream';
import { createGunzip, createInflate, createBrotliDecompress } from 'node:zlib';

const home = new BlockList();
for (const [a, n] of [['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8], ['169.254.0.0', 16], ['172.16.0.0', 12], ['192.0.0.0', 24], ['192.168.0.0', 16], ['198.18.0.0', 15], ['224.0.0.0', 3]]) home.addSubnet(a, n, 'ipv4');
const outside = new BlockList();
outside.addSubnet('2000::', 3, 'ipv6');
// Old ways of wrapping an ordinary address inside a longer one.
for (const [a, n] of [['2001::', 32], ['2002::', 16]]) home.addSubnet(a, n, 'ipv6');
export const isPublic = (ip) => { const v = isIP(ip); return v === 4 ? !home.check(ip, 'ipv4') : v === 6 ? outside.check(ip, 'ipv6') && !home.check(ip, 'ipv6') : false; };

// The address is checked at the moment of connecting, so it can't change in between.
const onlyPublic = (host, opts, cb) => lookup(host, { ...opts, all: true }, (e, list) => {
  if (e) return cb(e);
  const ok = list.filter((x) => isPublic(x.address));
  if (!ok.length) return cb(new Error('That address is not on the public internet.'));
  if (opts.all) cb(null, ok); else cb(null, ok[0].address, ok[0].family);
});

const once = (u, signal) => new Promise((yes, no) => {
  const ip = u.hostname.replace(/^\[|\]$/g, '');
  if (!/^https?:$/.test(u.protocol) || u.port || u.username || (isIP(ip) && !isPublic(ip))) return no(new Error('That address is not on the public internet.'));
  const req = (u.protocol === 'https:' ? https : http)(u, { lookup: onlyPublic, signal, headers: { 'user-agent': 'Mozilla/5.0 (compatible; QuoVadis/1.0; home days out app)', accept: 'text/html,application/xhtml+xml,image/jpeg,image/png,image/webp;q=0.9,*/*;q=0.5', 'accept-language': 'en-GB,en;q=0.9', 'accept-encoding': 'gzip, deflate, br' } }, yes);
  req.on('error', no); req.end();
});

/** Like fetch, but for the public internet only. */
export async function publicFetch(url, { signal } = {}) {
  let u = new URL(url);
  for (let hop = 0; hop < 6; hop++) {
    const r = await once(u, signal);
    if ([301, 302, 303, 307, 308].includes(r.statusCode) && r.headers.location) { r.destroy(); u = new URL(r.headers.location, u); continue; }
    const open = { gzip: createGunzip, deflate: createInflate, br: createBrotliDecompress }[r.headers['content-encoding']];
    let body = r;
    if (open) { body = open(); r.on('error', (e) => body.destroy(e)); r.pipe(body); }
    return { ok: r.statusCode >= 200 && r.statusCode < 300, status: r.statusCode, url: u.href, headers: new Headers({ 'content-type': r.headers['content-type'] || '' }), body: Readable.toWeb(body) };
  }
  throw new Error('Too many redirects');
}

/** The whole answer as bytes, giving up if it is too big or too slow. */
export async function grab(url, max, web) {
  const r = await web(url, { signal: AbortSignal.timeout(20000) });
  if (!r.ok) throw Object.assign(new Error(`The site answered ${r.status}`), { status: r.status });
  const parts = []; let n = 0;
  for await (const c of r.body) { n += c.length; if (n > max) throw new Error('Too big'); parts.push(c); }
  return { url: r.url || url, type: r.headers.get('content-type') || '', data: Buffer.concat(parts) };
}

const NAMED = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', pound: '£', euro: '€', ndash: '\u2013', mdash: '\u2014', hellip: '...', rsquo: "'", lsquo: "'", rdquo: '"', ldquo: '"', eacute: 'é', egrave: 'è', bull: '\u2022', middot: '\u00b7', copy: '\u00a9', reg: '\u00ae', trade: '\u2122', shy: '', frac12: '½', times: 'x' };
const decode = (s) => s.replace(/&(?:#(\d{1,7})|#x([\da-f]{1,6})|([a-z]\w{1,8}));/gi, (m, d, x, n) => {
  if (n) return NAMED[n] ?? NAMED[n.toLowerCase()] ?? m;
  const c = d ? Number(d) : parseInt(x, 16);
  return c > 31 && c < 0x110000 && !(c >= 0xd800 && c < 0xe000) ? String.fromCodePoint(c) : ' ';
});
const attr = (a, name) => { const m = new RegExp(`(?:^|[\\s"'])${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s"'>]+))`, 'i').exec(a); return m ? decode(m[1] ?? m[2] ?? m[3]).trim() : ''; };
const drop = (html, tag) => {
  const open = new RegExp(`<${tag}\\b`, 'gi'), shut = new RegExp(`</${tag}\\s*>`, 'gi');
  let out = '', at = 0, m;
  while ((m = open.exec(html))) { out += html.slice(at, m.index) + ' '; shut.lastIndex = m.index; const e = shut.exec(html); if (!e) return out; at = open.lastIndex = shut.lastIndex; }
  return out + html.slice(at);
};
const INLINE = new Set(['a', 'span', 'b', 'i', 'em', 'strong', 'small', 'u', 'sup', 'sub', 'abbr', 'mark', 'font', 'wbr', 'img', 'time', 'label']);

const full = (href, base) => { try { const u = new URL(href, base); if (!/^https?:$/.test(u.protocol)) return ''; u.hash = ''; for (const k of [...u.searchParams.keys()]) if (/^(utm_|fbclid|gclid)/i.test(k)) u.searchParams.delete(k); return u.href; } catch { return ''; } };

/** A page's words, with each link marked as [L1], [L2] and so on. Nothing on the page is run. */
export function readPage(html, base) {
  html = html.replace(/<!--[\s\S]*?(?:-->|$)/g, ' ').replace(/<![a-z][^>]{0,300}>/gi, ' ');
  for (const t of ['script', 'style', 'noscript', 'template', 'svg', 'select']) html = drop(html, t);
  const links = [], seen = new Map(); let image = '', open = null;
  const text = drop(html, 'nav').replace(/<(\/?)([a-z][a-z0-9]*)((?:"[^"]*"|'[^']*'|[^>"']){0,3000})>/gi, (_m, end, tag, a) => {
    tag = tag.toLowerCase();
    if (tag === 'meta' && !image && /^(og:image(:secure_url|:url)?|twitter:image(:src)?)$/i.test(attr(a, 'property') || attr(a, 'name'))) image = full(attr(a, 'content'), base);
    if (tag === 'a' && !end) { const h = attr(a, 'href'); open = h && !h.startsWith('#') ? full(h, base) : null; return ' '; }
    if (tag === 'a' && end && open) { if (!seen.has(open)) { links.push(open); seen.set(open, links.length); } const n = seen.get(open); open = null; return ` [L${n}] `; }
    return INLINE.has(tag) ? ' ' : '\n';
  });
  return { text: decode(text).replace(/[^\S\n]+/g, ' ').replace(/ ?\n[\s]*/g, '\n').trim(), links, image };
}

/** The main part of a page, without the site's menus, when the page says where that is. */
export const mainPart = (html) => {
  const a = html.search(/<main\b|<[a-z]+\s[^>]{0,300}role=["']main["']/i);
  if (a < 0) return html;
  const b = html.toLowerCase().lastIndexOf('</main');
  return html.slice(a, b > a ? b : undefined);
};

export async function openPage(url, web, { list } = {}) {
  const p = await grab(url, 4_000_000, web);
  if (p.type && !/text\/|xml/.test(p.type)) throw new Error('Not a web page');
  const set = /charset=["']?([\w-]+)/i.exec(p.type)?.[1] || /<meta[^>]{0,200}charset=["']?([\w-]+)/i.exec(p.data.subarray(0, 3000).toString('latin1'))?.[1] || 'utf-8';
  let html; try { html = new TextDecoder(set).decode(p.data); } catch { html = p.data.toString('utf8'); }
  const all = readPage(html, p.url);
  if (list) { const m = readPage(mainPart(html), p.url); if (m.text.length >= 300) return { url: p.url, ...m, image: all.image }; }
  return { url: p.url, ...all };
}
