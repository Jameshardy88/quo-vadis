// Turns postcodes into map positions with postcodes.io, a free UK service that needs no key.
// Only the postcode is sent. Positions are saved, so each postcode is looked up once.
const API = 'https://api.postcodes.io';

export async function lookUp(postcodes, fetcher = fetch) {
  const out = new Map(), codes = [...new Set(postcodes.map((p) => p.trim().toUpperCase()).filter(Boolean))];
  for (let i = 0; i < codes.length; i += 100) {
    const r = await fetcher(`${API}/postcodes`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ postcodes: codes.slice(i, i + 100) }), signal: AbortSignal.timeout(10000) });
    if (!r.ok) throw new Error(`Postcode lookup answered ${r.status}`);
    for (const x of (await r.json()).result || []) if (typeof x?.result?.latitude === 'number') out.set(x.query.toUpperCase(), { lat: x.result.latitude, lon: x.result.longitude, area: x.result.parish || x.result.admin_ward || x.result.admin_district || '' });
  }
  return out;
}

/** Finds a position for any idea that has a postcode but isn't on the map yet. */
export async function placeIdeas(store, fetcher = fetch) {
  const todo = Object.entries(store.ideas()).filter(([, i]) => i.postcode && typeof i.lat !== 'number');
  if (!todo.length) return 0;
  const found = await lookUp(todo.map(([, i]) => i.postcode), fetcher);
  let n = 0;
  for (const [id, i] of todo) { const p = found.get(i.postcode); if (p) { store.place(id, p.lat, p.lon); n++; } }
  return n;
}
