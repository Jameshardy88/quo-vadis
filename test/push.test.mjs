import test from 'node:test';
import assert from 'node:assert/strict';
import { createDecipheriv, createECDH, createPublicKey, hkdfSync, verify } from 'node:crypto';
import { cleanSub, lock, newKeys, publicKey, sendPush } from '../lib/push.mjs';

// Based on the worked example in RFC 8291. The next test unlocks a message independently.
const keys = { p256dh: 'BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4', auth: 'BTBZMqHH6r4Tts7J_aSIgg' };
const sub = { endpoint: 'https://fcm.googleapis.com/fcm/send/made-up', keys }, b = (s) => Buffer.from(s, 'base64url');
test('locks the same message the same way every time', () => assert.equal(
  lock('When I grow up, I want to be a watermelon', sub, b('DGv6ra1nlYgDCS1FRnbzlw'), b('yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw')).toString('base64url'),
  'DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A_yl95bQpu6cVPTpK4Mqgkf1CXztLVBSt2Ks3oZwbuwXPXLWyouBWLVWGNWQexSgSxsj_Qulcy4a-fN'));
test('the phone can unlock it with its own key', () => {
  const m = lock('Found 6 new ideas', sub), salt = m.subarray(0, 16), from = m.subarray(21, 86), ec = createECDH('prime256v1'); ec.setPrivateKey(b('q1dXpw3UpT5VOmu_cf_v6ih07Aems3njxI-JWgLcM94'));
  assert.equal(ec.getPublicKey('base64url'), keys.p256dh);
  const ikm = hkdfSync('sha256', ec.computeSecret(from), b(keys.auth), Buffer.concat([Buffer.from('WebPush: info\0'), ec.getPublicKey(), from]), 32), part = (i, n) => Buffer.from(hkdfSync('sha256', ikm, salt, i, n));
  const d = createDecipheriv('aes-128-gcm', part('Content-Encoding: aes128gcm\0', 16), part('Content-Encoding: nonce\0', 12)); d.setAuthTag(m.subarray(-16));
  assert.equal(Buffer.concat([d.update(m.subarray(86, -16)), d.final()]).toString(), 'Found 6 new ideas\x02');
});
test('only sends to real push services', () => {
  assert.deepEqual(cleanSub(sub), sub);
  for (const endpoint of ['http://fcm.googleapis.com/x', 'https://192.168.1.1/', 'https://fcm.googleapis.com.example.org/', 'https://example.org/', 'https://fcm.googleapis.com:8443/', 'x']) assert.equal(cleanSub({ ...sub, endpoint }), null, endpoint);
  assert.equal(cleanSub({ ...sub, keys: { p256dh: 'aa', auth: 'bb' } }), null); assert.equal(cleanSub(null), null);
});
test('signs what it sends', async () => {
  const jwk = newKeys(); let got;
  await sendPush(jwk, sub, { title: 'Hi' }, async (u, o) => { got = { u, ...o }; return { ok: true }; });
  const [, t, k] = /^vapid t=(.+), k=(.+)$/.exec(got.headers.authorization), [h, p, s] = t.split('.');
  assert.equal(k, publicKey(jwk)); assert.equal(got.u, sub.endpoint); assert.ok(!got.body.includes('Hi'));
  assert.equal(JSON.parse(b(p)).aud, 'https://fcm.googleapis.com');
  const { d: _d, ...pub } = jwk; assert.ok(verify('sha256', Buffer.from(`${h}.${p}`), { key: createPublicKey({ key: pub, format: 'jwk' }), dsaEncoding: 'ieee-p1363' }, b(s)));
  await assert.rejects(sendPush(jwk, sub, {}, async () => ({ ok: false, status: 410 })), /410/);
});
