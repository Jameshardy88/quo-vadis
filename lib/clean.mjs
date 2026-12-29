// Checks everything before it is saved, so a bad value can't break the app.
import { TYPES } from '../public/logic.js';
const KINDS = TYPES.map(([t]) => t);
const day = (v) => (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v)) ? v : '');
const text = (max) => (v) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const num = (min, max) => (v) => (typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max ? v : null);
const link = (v) => { try { const u = new URL(v); return u.protocol === 'https:' || u.protocol === 'http:' ? u.href.slice(0, 1000) : ''; } catch { return ''; } };
const list = (fn, max) => (v) => (Array.isArray(v) ? v.slice(0, max).map(fn).filter((x) => x != null && x !== '') : []);
const pick = (...o) => (v) => (o.includes(v) ? v : o[0]);
const ticket = (t) => { const f = num(0, 120)(t?.from), to = num(0, 120)(t?.to), p = num(0, 5000)(t?.price); return f == null || to == null || p == null || to < f ? null : { from: f, to, price: p }; };
const group = (g) => { const a = num(0, 20)(g?.adults), c = num(0, 20)(g?.children), p = num(0, 5000)(g?.price); return a == null || c == null || p == null ? null : { adults: a, children: c, price: p }; };

export const FIELDS = {
  name: text(120), place: text(120), postcode: (v) => text(10)(v).toUpperCase(), lat: num(-90, 90), lon: num(-180, 180), art: text(20), blurb: text(400),
  ageMin: num(0, 17), ageMax: num(0, 17), setting: pick('both', 'indoor', 'outdoor'),
  types: (v) => (Array.isArray(v) ? KINDS.filter((t) => v.includes(t)).slice(0, 3) : []),
  tickets: list(ticket, 12), group: list(group, 6), extra: num(0, 500), priceNote: text(400), priceUs: num(0, 5000), driveUs: num(0, 600),
  hours: text(400), days: (v) => (Array.isArray(v) ? [...new Set(v.filter((n) => Number.isInteger(n) && n >= 0 && n <= 6))] : null),
  closes: (v) => (/^([01]\d|2[0-3]):[0-5]\d$/.test(v) ? v : ''), start: day, end: day, closed: list(day, 60),
  toilets: text(200), change: text(200), buggy: text(200), food: text(200), parking: text(200), book: text(200), tip: text(300), notes: text(2000),
  url: link, photo: (v) => (/^[\w-]{1,80}\.(jpg|png|webp)$/.test(v) ? v : ''), credit: text(160), creditUrl: link, checked: day,
};
/** Things a person can change in the app. */
export const EDITABLE = ['name', 'place', 'postcode', 'blurb', 'ageMin', 'ageMax', 'setting', 'types', 'priceNote', 'priceUs', 'driveUs', 'hours', 'start', 'end', 'toilets', 'change', 'buggy', 'food', 'parking', 'book', 'notes', 'url', 'photo'];

export const cleanIdea = (raw, only) => {
  const out = {};
  for (const [k, fn] of Object.entries(FIELDS)) if (k in (raw || {}) && (!only || only.includes(k))) out[k] = fn(raw[k]);
  return out;
};
export const blank = () => Object.fromEntries(Object.entries(FIELDS).map(([k, fn]) => [k, fn(undefined)]));
export const okId = (id) => typeof id === 'string' && /^[a-z0-9][a-z0-9-]{0,79}$/.test(id);

/** The drawings an idea can use when it has no photo. They match the names in public/app.js. */
export const ART = ['hills', 'croc', 'owl', 'tiger', 'barn', 'signpost', 'snowdrop', 'arcade', 'hut', 'curtain', 'night', 'swim', 'swing', 'tree', 'bike', 'ball', 'book', 'cake'];
/** What the weekly search may fill in on a new idea. */
export const FOUND = ['name', 'place', 'postcode', 'art', 'blurb', 'ageMin', 'ageMax', 'setting', 'types', 'tickets', 'priceNote', 'hours', 'start', 'end', 'toilets', 'change', 'buggy', 'food', 'parking', 'book', 'url', 'photo', 'credit', 'creditUrl'];

const whole = (max) => (v) => (Number.isInteger(v) && v >= 0 ? Math.min(v, max) : 0);
export const okKey = (k) => typeof k === 'string' && /^sk-or-[\w-]{10,200}$/.test(k);
/** The weekly search settings. Only free models are allowed, so it can never cost anything. */
export const cleanSearch = (s) => ({
  key: okKey(s?.key) ? s.key : '',
  model: typeof s?.model === 'string' && /^(?:[\w.~-]+\/[\w.-]+:free|openrouter\/free)$/.test(s.model) ? s.model.slice(0, 100) : '',
  pages: [...new Set(list(link, 100)(s?.pages))].slice(0, 20),
});
export const cleanLast = (r) => (day(r?.day) ? {
  day: r.day, time: /^\d{2}:\d{2}$/.test(r.time) ? r.time : '', ok: r.ok === true, tries: whole(99)(r.tries), msg: text(200)(r.msg), ids: list((x) => (okId(x) ? x : null), 200)(r.ids),
  pages: list((p) => ({ url: link(p?.url), note: text(200)(p?.note), found: whole(99)(p?.found) }), 20)(r.pages), asks: whole(99)(r.asks), model: text(100)(r.model),
} : null);

export const cleanChoice = (c) => {
  if (!['yes', 'no', 'later', 'been', 'fav'].includes(c?.v)) return null;
  return { v: c.v, at: day(c.at), ...(c.v === 'later' ? { until: day(c.until) } : {}), ...((c.v === 'been' && c.rate === 'never') || (['been', 'fav'].includes(c.v) && ['love', 'ok'].includes(c.rate)) ? { rate: c.rate } : {}), ...(day(c.last) ? { last: c.last } : {}) };
};
/** Where Corkboard lives, so a day out can open its calendar. */
export const cleanBoard = (v) => link(v).replace(/\/+$/, '');
export const cleanChildren = list((c) => { const name = text(40)(c?.name), dob = day(c?.dob); return name && dob ? { name, dob } : null; }, 12);
export const cleanFamily = (f) => {
  const n = num(1, 10)(f?.adults);
  return {
    adults: Number.isInteger(n) ? n : 2,
    children: cleanChildren(f?.children),
    postcode: text(10)(f?.postcode).toUpperCase(), area: text(60)(f?.area), lat: num(-90, 90)(f?.lat), lon: num(-180, 180)(f?.lon),
    holidays: list((h) => { const a = day(h?.from), b = day(h?.to); return a && b && b >= a ? { name: text(60)(h.name), from: a, to: b } : null; }, 60)(f?.holidays).sort((a, b) => a.from.localeCompare(b.from)),
  };
};
