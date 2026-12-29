// What Corkboard, the family's calendar app, can ask for. Quo Vadis works fine without it.
import { ageOn, costFor, driveMins } from '../public/logic.js';

/** One idea, with the price and drive already worked out for this family. */
export const forBoard = (store, id, today) => {
  const i = store.idea(id), f = store.family() || { adults: 2, children: [] }, c = store.choices()[id];
  if (!i) return null;
  const pick = Object.fromEntries(['name', 'place', 'postcode', 'blurb', 'start', 'end', 'hours', 'days', 'closed', 'book', 'url', 'photo'].map((k) => [k, i[k]]));
  return { id, ...pick, cost: costFor(i, f, i.start > today ? i.start : today), drive: driveMins(i, f), fav: c?.v === 'fav', last: c?.last || '', path: `/?idea=${id}` };
};

/** The shortlist and favourites, soonest to finish first. */
export const board = (store, today) => ({
  app: 'quo-vadis', version: 1,
  ideas: Object.entries(store.choices()).filter(([, c]) => c.v === 'yes' || c.v === 'fav').map(([id]) => forBoard(store, id, today))
    .filter((i) => i && !(i.end && i.end < today)).sort((a, b) => (a.end || '9').localeCompare(b.end || '9') || a.name.localeCompare(b.name)),
  children: (store.family()?.children || []).map(({ name, dob }) => ({ name, dob })),
});

const same = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase();
/** Children we don't have yet. A short name with the same birthday counts as the same child. */
export const newChildren = (have, sent) => {
  const left = have.filter((h) => !sent.some((s) => same(h.name, s.name)));
  return sent.filter((s) => {
    if (have.some((h) => same(h.name, s.name))) return false;
    const n = left.findIndex((h) => h.dob === s.dob);
    if (n >= 0) left.splice(n, 1);
    return n < 0;
  });
};
/** Adds children from Corkboard. Never changes or removes one. */
export const addChildren = (store, sent, today) => {
  const f = store.family() || {}, have = f.children || [];
  const fresh = newChildren(have, sent).filter((c) => c.dob <= today && ageOn(c.dob, today) < 18);
  if (fresh.length) store.saveFamily({ ...f, children: [...have, ...fresh] });
  return fresh.map((c) => c.name);
};
