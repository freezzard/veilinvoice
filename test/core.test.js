'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const C = require('../src/core.js');
const base = { payeeLabel: 'studio-north', clientLabel: 'client-a', amount: 750, token: 'USDT', dueDate: '2027-01-20', memo: 'landing page' };

test('validate rejects bad token, amount, date', () => {
  assert.ok(C.validateInvoice({ ...base, token: 'DOGE' }).length);
  assert.ok(C.validateInvoice({ ...base, amount: 0 }).length);
  assert.ok(C.validateInvoice({ ...base, dueDate: '20-01-2027' }).length);
  assert.deepStrictEqual(C.validateInvoice(base), []);
});
test('commitment deterministic with fixed salt and id', async () => {
  const a = await C.createInvoice(base, { salt: 'aa'.repeat(16), id: 'vi_test' });
  const b = await C.createInvoice(base, { salt: 'aa'.repeat(16), id: 'vi_test' });
  assert.strictEqual(a.commitment, b.commitment);
  assert.match(a.commitment, /^[0-9a-f]{64}$/);
});
test('state machine blocks skipping and double pay', async () => {
  let inv = await C.createInvoice(base);
  assert.throws(() => C.transition(inv, 'shielded_paid_mock'), /illegal/);
  inv = C.transition(inv, 'sent');
  inv = C.transition(inv, 'shielded_paid_mock', { now: '2027-01-10T00:00:00.000Z' });
  assert.strictEqual(inv.record.paidAt, '2027-01-10T00:00:00.000Z');
  assert.throws(() => C.transition(inv, 'shielded_paid_mock'), /illegal/);
});
test('full disclosure verifies, tamper fails', async () => {
  let inv = await C.createInvoice(base);
  inv = C.transition(inv, 'sent');
  inv = await C.recommit(C.transition(inv, 'shielded_paid_mock', { now: '2027-01-10T00:00:00.000Z' }));
  const packet = await C.makeDisclosure(inv, C.FIELDS);
  const ok = await C.verifyDisclosure(packet, inv.record);
  assert.strictEqual(ok.ok, true); assert.strictEqual(ok.bound, 'commitment');
  const bad = JSON.parse(JSON.stringify(packet)); bad.revealed.amount = '1.00';
  assert.strictEqual((await C.verifyDisclosure(bad, inv.record)).ok, false);
});
test('partial disclosure is honestly labelled packetHash-only', async () => {
  let inv = await C.createInvoice(base);
  inv = C.transition(inv, 'sent');
  inv = await C.recommit(C.transition(inv, 'shielded_paid_mock'));
  const packet = await C.makeDisclosure(inv, ['amount', 'token', 'paidAt']);
  assert.strictEqual(packet.fullReveal, false);
  assert.strictEqual(packet.salt, null);
  assert.ok(!('clientLabel' in packet.revealed));
  const v = await C.verifyDisclosure(packet, inv.record);
  assert.strictEqual(v.ok, true); assert.strictEqual(v.bound, 'packetHash-only');
});
test('disclosure before payment throws', async () => {
  const inv = await C.createInvoice(base);
  await assert.rejects(() => C.makeDisclosure(inv, ['amount']), /after paid/);
});
test('leak checker flags unique cents, email, 0x, label reuse', async () => {
  const inv = await C.createInvoice({ ...base, amount: 751.37, memo: 'pay me@x.com 0x' + 'a'.repeat(40) });
  const r = C.leakCheck(inv, [{ record: { id: 'other', payeeLabel: 'studio-north', amount: '1.00' } }]);
  assert.ok(r.score < 50, 'score ' + r.score);
  assert.ok(r.warnings.length >= 4);
});
test('clean round invoice scores high', async () => {
  const inv = await C.createInvoice(base);
  assert.strictEqual(C.leakCheck(inv, []).score, 100);
});
test('pay link roundtrip, no wallet address inside', async () => {
  const inv = await C.createInvoice(base);
  const link = C.encodePayLink(inv, 'https://example.invalid/');
  const p = C.decodePayLink(link);
  assert.strictEqual(p.amount, '750.00'); assert.strictEqual(p.rail, 'anomapay-bnb');
  assert.ok(!JSON.stringify(p).includes('0x'));
  assert.throws(() => C.decodePayLink('#pay=garbage'));
});
