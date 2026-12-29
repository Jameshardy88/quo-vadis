// The rules of the app: ages, prices, opening days and school days.
// Shared by the page and the tests. No family details live in here.

export const plus = (day, n) => {
  const d = new Date(day + 'T12:00Z');
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};
export const gap = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
export const weekday = (day) => new Date(day + 'T12:00Z').getUTCDay();

/** Today and the time now, in the given time zone. */
export const clock = (zone = 'Europe/London', now = new Date()) => {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat('en-GB', { timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
      .formatToParts(now).map((x) => [x.type, x.value])
  );
  return { day: `${p.year}-${p.month}-${p.day}`, time: `${p.hour}:${p.minute}` };
};

/** Whole years old on a day. */
export const ageOn = (dob, day) => {
  if (!dob || dob > day) return 0;
  const y = Number(day.slice(0, 4)) - Number(dob.slice(0, 4));
  return day.slice(5) < dob.slice(5) ? y - 1 : y;
};

const pence = (n) => Math.round(n * 100) / 100;

/** What a visit costs this family on a day. null means we don't know. */
export const costFor = (idea, family, day, kids = family.children) => {
  if (typeof idea.priceUs === 'number') return idea.priceUs;
  const tickets = idea.tickets || [];
  if (!tickets.length) return null;
  const ages = kids.map((k) => ageOn(k.dob, day));
  const all = [...Array(family.adults).fill(40), ...ages];
  let total = 0;
  for (const a of all) {
    const t = tickets.find((x) => a >= x.from && a <= x.to);
    if (!t) return null;
    total += t.price;
  }
  for (const g of idea.group || []) if (family.adults <= g.adults && ages.length <= g.children) total = Math.min(total, g.price);
  return pence(total + (idea.extra || 0));
};

/** The ticket prices in words, such as "Ages 3 to 15 £5". */
export const ticketWords = (idea) => {
  const pound = (n) => (n === 0 ? 'free' : '£' + (Number.isInteger(n) ? n : n.toFixed(2)));
  const t = idea.tickets || [];
  if (t.length === 1 && t[0].price === 0) return '';
  const out = t.map((x) => `${x.to >= 99 ? `Age ${x.from} and over` : x.from === 0 ? (x.to === 0 ? 'Under 1' : `${x.to} and under`) : x.from === x.to ? `Age ${x.from}` : `Ages ${x.from} to ${x.to}`} ${pound(x.price)}`).reverse();
  for (const g of idea.group || []) out.push(`family ticket (${g.adults} adults, ${g.children} children) ${pound(g.price)}`);
  if (idea.extra) out.push(`plus ${pound(idea.extra)} for parking`);
  return out.join(', ');
};

/** How long since we last went, in words. */
export const lastWent = (last, today) => {
  if (!last || last > today) return '';
  const n = gap(last, today), say = (x, w) => `Last done ${x} ${w}${x === 1 ? '' : 's'} ago`;
  if (n < 2) return n ? 'Done yesterday' : 'Done today';
  if (n < 14) return say(n, 'day');
  if (n < 61) return say(Math.round(n / 7), 'week');
  return n < 365 ? say(Math.round(n / 30.4), 'month') : say(Math.floor(n / 365), 'year');
};
/** Done in the last three weeks, so let something else have a turn. */
export const justDone = (last, today) => !!last && gap(last, today) < 21;

/** The children an idea suits, by their age on that day. */
export const suitsWho = (idea, children, day) =>
  children.filter((c) => { const a = ageOn(c.dob, day); return a >= (idea.ageMin ?? 0) && a <= (idea.ageMax ?? 17); });

/** At school: roughly the September after turning 4, up to 16. */
export const atSchool = (child, day) => {
  if (!child.dob) return false;
  const y = Number(day.slice(0, 4)) - (day.slice(5) < '09-01' ? 1 : 0);
  const a = ageOn(child.dob, `${y}-08-31`);
  return a >= 4 && a <= 15;
};

/** A weekday in term time. Without any holidays saved we can't tell, so no. */
export const schoolDay = (day, holidays = []) => {
  const w = weekday(day);
  if (w === 0 || w === 6 || !holidays.length) return false;
  return !holidays.some((h) => day >= h.from && day <= h.to);
};

/** yes, no, or check (it varies). now is {day,time}, to rule out places about to shut. */
export const openOn = (idea, day, now, drive = 0) => {
  if ((idea.start && day < idea.start) || (idea.end && day > idea.end)) return 'no';
  if ((idea.closed || []).includes(day)) return 'no';
  if (Array.isArray(idea.days) && !idea.days.includes(weekday(day))) return 'no';
  if (now && now.day === day && idea.closes) {
    const mins = (t) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));
    if (mins(idea.closes) - mins(now.time) - (drive || 0) < 60) return 'no';
  }
  return Array.isArray(idea.days) ? 'yes' : 'check';
};

/** Could we ever go? Hides things only on in school hours, unless a little one can go. */
export const couldGo = (idea, children, holidays, today) => {
  if (idea.end && idea.end < today) return false;
  const keen = suitsWho(idea, children, today);
  if (!children.length || !keen.length || keen.some((c) => !atSchool(c, today))) return true;
  const from = idea.start && idea.start > today ? idea.start : today;
  for (let i = 0; i < 120; i++) {
    const d = plus(from, i);
    if (idea.end && d > idea.end) return false;
    if (openOn(idea, d) !== 'no' && !schoolDay(d, holidays)) return true;
  }
  return false;
};

/** A rough drive time from the straight-line distance. Good enough to compare places. */
export const driveMins = (idea, home) => {
  if (typeof idea.driveUs === 'number') return idea.driveUs;
  if ([idea.lat, idea.lon, home?.lat, home?.lon].some((n) => typeof n !== 'number')) return null;
  const r = Math.PI / 180;
  const a = Math.sin(((idea.lat - home.lat) * r) / 2) ** 2 + Math.cos(home.lat * r) * Math.cos(idea.lat * r) * Math.sin(((idea.lon - home.lon) * r) / 2) ** 2;
  const km = 12742 * Math.asin(Math.sqrt(a));
  return Math.max(5, Math.round((4 + km * 1.25) / 5) * 5);
};

/** The kinds of day out. The first word is what gets saved. */
export const TYPES = [
  ['nature', 'Nature and walks'], ['animals', 'Animals'], ['museum', 'Museums and history'], ['active', 'Active'],
  ['show', 'Shows and events'], ['make', 'Making and learning'], ['food', 'Food and treats'], ['home', 'At home'],
];
// Words that hint at each type. Parks that aren't green, such as a trampoline park, are left out of nature.
const HINTS = {
  nature: /\b(?:walks?|walking|woods?|woodlands?|forest|nature|gardens?|beach|seaside|river(?:side)?|lakes?|fens?|reserve|wetlands?|meadows?|snowdrops?|bluebells?|arboretum|picnic|stargazing|wildlife|wildflowers?|(?<!(?:farm|skate|trampoline|theme|water|car|inflatable|adventure|retail|holiday) )park)\b/g,
  animals: /\b(?:farms?|farmyard|zoo|animals?|aquarium|safari|ducks?|swans?|geese|owls?|falconry|birds?|birdwatching|bugs?|minibeasts?|reptiles?|pony|ponies|horses?|donkeys?|llamas?|alpacas?|hares?|lambs?|lambing|wildlife|bats?|butterfl(?:y|ies)|rabbits?|pet shop)\b/g,
  museum: /\b(?:museums?|castle|abbey|cathedral|history|historic|heritage|romans?|vikings?|tudors?|victorians?|medieval|gallery|galleries|palace|fort|ruins|exhibitions?|dinosaurs?|fossils?|archaeology|windmill|watermill|stately|manor)\b/g,
  active: /\b(?:swim|swimming|pool|splash|soft play|bowling|trampolin(?:e|es|ing)|climb|climbing|skat(?:e|ing)|golf|bikes?|cycling|scooters?|playground|play area|adventure park|theme park|water park|football|kickabout|sports?|leisure centre|high ropes|zip wire|kite|inflatables?|karting)\b/g,
  show: /\b(?:theatre|cinema|films?|panto|pantomime|shows?|fair|funfair|fayre|festival|concert|music|carnival|parade|fireworks?|market|party|circus|magic|magician|performances?|puppets?|light trail|santa|grotto)\b/g,
  make: /\b(?:crafts?|craft box|workshops?|library|story ?time|story|stories|storytelling|science|paint|painting|pottery|drawing|lego|coding|planetarium|space centre|discovery|explorers?|make your own|art club)\b/g,
  food: /\b(?:ice cream|breakfast|brunch|pizza|cakes?|baking|hot chocolate|tea ?rooms?|afternoon tea|pick your own|cafe|food)\b/g,
};
/** The types an idea belongs to: what someone chose, or a best guess from its words. preset is for ready-made ideas. */
export const typesOf = (idea, preset) => {
  if (idea.types?.length || idea.edited?.includes('types')) return idea.types || [];
  if (preset?.length) return preset;
  if (idea.place === 'At home') return ['home'];
  const words = (s) => (s || '').toLowerCase().replace(/é/g, 'e');
  const hits = (re, s) => new Set(words(s).match(re) || []).size;
  const scores = Object.entries(HINTS).map(([t, re]) => {
    const name = hits(re, idea.name) * 3;
    // Nearly everywhere has a café, so food only counts when it's in the name.
    return [t, t === 'food' ? name : name + hits(re, idea.place) * 2 + hits(re, idea.blurb)];
  }).filter(([, n]) => n).sort((a, b) => b[1] - a[1]);
  return scores.filter(([, n], i) => i === 0 || (i === 1 && n >= 2)).map(([t]) => t);
};
