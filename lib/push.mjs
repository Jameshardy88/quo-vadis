// Sends a notification to a phone that asked for one, using the standard Web Push rules (RFC 8291 and 8292).
// The message is locked so that only that phone can read it. The browser's push service just passes it on.
import { createCipheriv, createECDH, createPrivateKey, generateKeyPairSync, hkdfSync, randomBytes, sign } from 'node:crypto';

const b64 = (b) => Buffer.from(b).toString('base64url'), bytes = (s) => Buffer.from(String(s), 'base64url');
// Only the browser makers' own services, so the NAS can't be told to send things anywhere else.
const SERVICES = /^(?:fcm\.googleapis\.com|(?:[\w-]+\.)*push\.services\.mozilla\.com|(?:[\w-]+\.)*push\.apple\.com|(?:[\w-]+\.)*notify\.windows\.com)$/;

/** Where to reach a phone, or null if it doesn't look right. */
export const cleanSub = (s) => {
  try {
    const u = new URL(s.endpoint), k = bytes(s.keys.p256dh), a = bytes(s.keys.auth);
    if (u.protocol !== 'https:' || u.port || u.username || !SERVICES.test(u.hostname) || u.href.length > 1000 || k.length !== 65 || k[0] !== 4 || a.length !== 16) return null;
    return { endpoint: u.href, keys: { p256dh: b64(k), auth: b64(a) } };
  } catch { return null; }
};

/** This app's own pair of keys, made once and kept on the NAS. */
export const newKeys = () => generateKeyPairSync('ec', { namedCurve: 'prime256v1' }).privateKey.export({ format: 'jwk' });
export const publicKey = (jwk) => b64(Buffer.concat([Buffer.from([4]), bytes(jwk.x), bytes(jwk.y)]));

/** Locks a message for one phone. The last two arguments are only for checking it against the published example. */
export function lock(text, sub, salt = randomBytes(16), mine = null) {
  const ec = createECDH('prime256v1'); if (mine) ec.setPrivateKey(mine); else ec.generateKeys();
  const theirs = bytes(sub.keys.p256dh), pub = ec.getPublicKey();
  const ikm = hkdfSync('sha256', ec.computeSecret(theirs), bytes(sub.keys.auth), Buffer.concat([Buffer.from('WebPush: info\0'), theirs, pub]), 32);
  const key = hkdfSync('sha256', ikm, salt, 'Content-Encoding: aes128gcm\0', 16), nonce = hkdfSync('sha256', ikm, salt, 'Content-Encoding: nonce\0', 12);
  const c = createCipheriv('aes-128-gcm', Buffer.from(key), Buffer.from(nonce)), size = Buffer.alloc(4); size.writeUInt32BE(4096);
  return Buffer.concat([salt, size, Buffer.from([pub.length]), pub, c.update(Buffer.concat([Buffer.from(text), Buffer.from([2])])), c.final(), c.getAuthTag()]);
}

const ticket = (jwk, endpoint) => {
  const part = (o) => b64(JSON.stringify(o));
  const t = `${part({ typ: 'JWT', alg: 'ES256' })}.${part({ aud: new URL(endpoint).origin, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: 'mailto:quo-vadis@example.org' })}`;
  return `${t}.${b64(sign('sha256', Buffer.from(t), { key: createPrivateKey({ key: jwk, format: 'jwk' }), dsaEncoding: 'ieee-p1363' }))}`;
};

export async function sendPush(jwk, sub, message, fetcher = fetch) {
  const r = await fetcher(sub.endpoint, { method: 'POST', redirect: 'error', signal: AbortSignal.timeout(20000), body: lock(JSON.stringify(message), sub),
    headers: { ttl: '86400', 'content-encoding': 'aes128gcm', 'content-type': 'application/octet-stream', authorization: `vapid t=${ticket(jwk, sub.endpoint)}, k=${publicKey(jwk)}` } });
  if (!r.ok) throw new Error(`The push service answered ${r.status}`);
}
