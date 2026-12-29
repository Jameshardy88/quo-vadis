// Checks what the model said against the page's own words. Anything that isn't there is left out.
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const LONG = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
const str = (v) => (typeof v === 'string' ? v : '');
export const noMarks = (t) => t.replace(/ ?\[L\d+\]/g, '');
/** Plain wording for the app: ranges get "to", other long dashes become commas. */
export const tidy = (v) => str(v).replace(/\[L\d+\]/g, '').replace(/(\d(?:\s?[ap]m)?)\s*[\u2012-\u2015]\s*(?=\d)/gi, '$1 to ').replace(/\s*[\u2012-\u2015]\s*/g, ', ').replace(/\s+/g, ' ').trim();

const words = (s) => str(s).normalize('NFC').toLowerCase().match(/[\p{L}\p{N}]+/gu) || [];
/** Every place a name appears in the text. */
export const findName = (text, name) => {
  const w = words(name);
  if (w.join('').length < 3) return [];
  return [...text.matchAll(new RegExp(`(?<![\\p{L}\\p{N}])${w.join('[^\\p{L}\\p{N}]+')}(?![\\p{L}\\p{N}])`, 'giu'))].map((m) => [m.index, m.index + m[0].length]);
};

/** Is this date written on the page? Copes with 14 February, Feb 14, 14 to 18 February, 14/02/2027. */
export const dateOn = (day, text, today) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day || '') || Number.isNaN(Date.parse(day))) return false;
  const [y, m, d] = day.split('-').map(Number), away = (Date.parse(day) - Date.parse(today)) / 864e5;
  // With no year written, only believe a date that is fairly near.
  const okYear = (v) => (v ? Number(v) === y || Number(v) === y % 100 : away > -200 && away < 330);
  const mon = `(?:${LONG[m - 1]}|${MONTHS[m - 1]}${m === 9 ? 't?' : ''})\\b\\.?`, th = '(?:st|nd|rd|th)?', wd = '(?:(?:mon|tue|wed|thu|fri|sat|sun)[a-z]*\\.?,?\\s+)?';
  const all = [
    new RegExp(`(?<![\\d£.:/])0?${d}${th}(?:\\s*(?:,|-|\\u2013|\\u2014|to|and|&|until)\\s*${wd}\\d{1,2}${th}){0,8}\\s+(?:of\\s+)?${mon}(?:,?\\s+(\\d{4}))?`, 'gi'),
    new RegExp(`\\b${mon}\\s+0?${d}${th}(?![\\d:])(?:,?\\s+(\\d{4}))?`, 'gi'),
    new RegExp(`(?<!\\d)0?${d}[/.]0?${m}[/.](\\d{4}|\\d{2})(?!\\d)`, 'g'),
  ];
  return text.includes(day) || all.some((r) => [...text.matchAll(r)].some((x) => okYear(x[1])));
};

const amounts = (t) => new Set([...t.matchAll(/£\s?(\d[\d,]*(?:\.\d{1,2})?)/g)].map((m) => Number(m[1].replace(/,/g, ''))));
const freeText = (t) => t.replace(/\b(?:feel|gluten|dairy|nut|hassle|traffic|car|fuss|smoke|toll|interest|stress)[ -]free\b|\bfree (?:parking|car park|wi-?fi|time|range|from|delivery|flow|cancellation|to (?:roam|explore|browse|bring|join us))\b|\bparking (?:is )?free\b/gi, ' ');
const saysFree = (t) => /\bfree\b/i.test(freeText(t));
/** Free for everyone, not just for some people or once you've paid to get in. */
const allFree = (t) => { const f = freeText(t); return !/£\s?\d/.test(f) && !/free (?:with|for|when)\b|(?:included|normal|usual|standard) (?:with |in )?(?:admission|entry)|admission (?:applies|charges)|(?:under|children|kids|babies|members|carers)\D{0,12}free/i.test(f) && /\bfree (?:entry|admission|event|activity|activities|drop|to attend|of charge|family|and open)|(?:entry|admission|event|cost|price|tickets?|it)(?: is|:| -)? ?free\b|^\W*free\W*$/im.test(f); };

/** Ages written on the page, such as "under 3s" or "ages 3 to 15". */
const agesOn = (t) => {
  t = t.replace(/£\s?[\d.,]+/g, ' £ ').replace(/\d+(?:[-\s]|to)*\d*\s*months?/gi, ' ');
  const out = new Set(), add = (m) => { for (const n of [m[1], m[2]]) if (n) out.add(Number(n)); };
  for (const m of t.matchAll(/\b(?:age[ds]?|under|over|child(?:ren)?|kids|infants?|toddlers?|adults?)[^\d£\n]{0,8}(\d{1,2})(?:\s*(?:-|\u2013|to|and)\s*(\d{1,2}))?(?![\d:.])/gi)) add(m);
  for (const m of t.matchAll(/(?<![\d:.])(\d{1,2})(?:\s*(?:-|\u2013|to)\s*(\d{1,2}))?\s*(?:\+|years?\b|yrs?\b|year[- ]olds?|(?:and|&|or) (?:over|under|above|below)\b)/gi)) add(m);
  return out;
};
const near = (set, n) => set.has(n) || set.has(n - 1);

/** Ticket prices, all or nothing: one wrong number and the total would be wrong. */
export const ticketsOn = (list, text) => {
  if (!Array.isArray(list) || !list.length || list.length > 12) return [];
  const t = list.map((x) => ({ from: x?.from ?? 0, to: x?.to ?? 120, price: x?.price }));
  if (t.some((x) => ![x.from, x.to, x.price].every((n) => typeof n === 'number' && Number.isFinite(n)) || x.to < x.from || x.from < 0 || x.price < 0)) return [];
  if (t.every((x) => x.price === 0)) return allFree(text) ? [{ from: 0, to: 120, price: 0 }] : [];
  const paid = amounts(text), ages = agesOn(text);
  for (const x of t) {
    if (x.price === 0 ? !saysFree(text) : !paid.has(x.price)) return [];
    if (x.price && new RegExp(`\\bfrom\\s+(?:just |only )?£\\s?${String(x.price).replace('.', '\\.')}(?:\\.00?)?(?![\\d.]*\\d)`, 'i').test(text)) return [];
    if (x.from > 0 && !near(ages, x.from)) return [];
    if (x.to < 99 && !(ages.has(x.to) || ages.has(x.to + 1))) return [];
  }
  t.sort((a, b) => a.from - b.from);
  // One price for all is only right if the page doesn't split people up.
  if (t.length === 1 && (t[0].from > 0 || t[0].to < 99 || /\b(?:child|children|adults?|under|concession|infant|toddler)\b/i.test(text))) return [];
  return t.some((x, i) => i && x.from <= t[i - 1].to) ? [] : t;
};

/** Keeps a sentence only if every number in it is on the page. */
export const factOn = (v, text) => {
  const s = tidy(v), has = new Set((text.match(/\d+/g) || []).map(Number)), paid = amounts(text);
  if ((s.match(/\d+/g) || []).some((n) => !has.has(Number(n))) || [...amounts(s)].some((n) => !paid.has(n))) return '';
  return /\bfree\b/i.test(s) && !/\bfree\b/i.test(text) ? '' : s;
};
const TOPIC = { toilets: /toilet|\bloos?\b|\bwc\b/i, change: /chang(?:ing|e) (?:facilit|table|room|area|unit|station)|baby.?chang|nappy/i, buggy: /pushchair|buggy|buggies|\bprams?\b|stroller|step.free/i, food: /caf[eé]|food|restaurant|picnic|refreshment|tea ?room|snack|lunch|coffee|\bbar\b/i, parking: /parking|car park|park and ride/i, book: /book|ticket|drop.?in|turn up/i };

const codes = (t) => new Set([...t.toUpperCase().matchAll(/\b([A-Z]{1,2}\d[A-Z\d]?)\s*(\d[A-Z]{2})\b/g)].map((m) => `${m[1]} ${m[2]}`));

/** Turns the model's answer into an idea, keeping only what the page backs up. Dates are often
 * written above a name, so they can have a wider piece of the page than everything else. */
export function backedUp(raw, text, today, dates = text) {
  const out = { blurb: factOn(raw.blurb, text), priceNote: factOn(raw.priceNote, text), hours: factOn(raw.hours, text), tickets: ticketsOn(raw.tickets, text), setting: raw.setting, types: Array.isArray(raw.types) ? raw.types.slice(0, 2) : [], art: raw.art };
  // A price spelled out in words can't be checked.
  if (!/£\s?\d|\bfree\b/i.test(out.priceNote)) out.priceNote = '';
  // The ticket prices are shown already, so a note is only worth keeping if it adds one.
  if (out.tickets.length && ![...amounts(out.priceNote)].some((n) => !out.tickets.some((t) => t.price === n))) out.priceNote = '';
  for (const [k, re] of Object.entries(TOPIC)) if (re.test(text)) out[k] = factOn(raw[k], text);
  const place = tidy(raw.place); if (place && place.split(',').some((p) => findName(text, p).length)) out.place = place;
  const pc = str(raw.postcode).toUpperCase().replace(/\s/g, '').replace(/(.{3})$/, ' $1'); if (codes(text).has(pc)) out.postcode = pc;
  const ages = agesOn(text), a = raw.ageMin, b = raw.ageMax;
  if (Number.isInteger(a) && a > 0 && a < 18 && near(ages, a)) out.ageMin = a;
  if (Number.isInteger(b) && b < 17 && b >= (out.ageMin ?? 0) && (ages.has(b) || ages.has(b + 1))) out.ageMax = b;
  if (out.ageMin != null && out.ageMax == null) out.ageMax = 17;
  if (out.ageMax != null && out.ageMin == null) out.ageMin = 0;
  const s = str(raw.start), e = str(raw.end);
  // A date we were given but can't find means we can't trust when it's on.
  if ((s && !dateOn(s, dates, today)) || (e && !dateOn(e, dates, today)) || (s && e && e < s)) return { ...out, badDate: true };
  return { ...out, start: s, end: e };
}

/** Things that only happen at one time of year. Without dates they would never leave the app. */
export const seasonal = (name) => /christmas|festive|santa|father xmas|xmas|new year|easter|hallowe.?en|bonfire|firework|half.?term|summer holiday|pancake|mother.?s day|father.?s day/i.test(name);

const plain = (s) => words(s).filter((w) => !['the', 'a', 'an', 'at', 'in', 'of', 'and', 'on', 'for'].includes(w)).join(' ');
/** Is this the same thing as one we already have? */
export const same = (a, b) => {
  const n = plain(a.name), m = plain(b.name);
  if (!n || n !== m) return false;
  const p = plain(a.place), q = plain(b.place);
  return !p || !q || p.includes(q) || q.includes(p) || p.split(' ').some((w) => w.length > 3 && q.split(' ').includes(w));
};
