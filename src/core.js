// VeilInvoice core: pure logic, no wallet, no chain, no network.
// Commitment = SHA-256 over canonical JSON + random salt. This is a
// selective-disclosure receipt, NOT a zero-knowledge proof and NOT
// shielded settlement. Settlement rail intended: AnomaPay on BNB Chain.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.VeilCore = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const TOKENS = ['USDT', 'USDC'];
  const STATES = ['draft', 'sent', 'shielded_paid_mock', 'disclosed'];
  const TRANSITIONS = { draft: ['sent'], sent: ['shielded_paid_mock'], shielded_paid_mock: ['disclosed'], disclosed: [] };

  function canonical(obj) {
    if (obj === null || typeof obj !== 'object') return JSON.stringify(obj);
    if (Array.isArray(obj)) return '[' + obj.map(canonical).join(',') + ']';
    return '{' + Object.keys(obj).sort().map(k => JSON.stringify(k) + ':' + canonical(obj[k])).join(',') + '}';
  }
  async function sha256Hex(text) {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
    return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
  }
  function randomSalt() {
    const a = new Uint8Array(16); crypto.getRandomValues(a);
    return [...a].map(b => b.toString(16).padStart(2, '0')).join('');
  }
  function validateInvoice(inv) {
    const errs = [];
    if (!inv || typeof inv !== 'object') return ['invoice must be an object'];
    if (!String(inv.payeeLabel || '').trim()) errs.push('payeeLabel required (use a pseudonym, not your legal name)');
    if (!String(inv.clientLabel || '').trim()) errs.push('clientLabel required');
    if (!TOKENS.includes(inv.token)) errs.push('token must be USDT or USDC');
    const amt = Number(inv.amount);
    if (!Number.isFinite(amt) || amt <= 0) errs.push('amount must be > 0');
    if (amt > 1000000) errs.push('amount above demo cap 1,000,000');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(inv.dueDate || '')) errs.push('dueDate must be YYYY-MM-DD');
    if (String(inv.memo || '').length > 140) errs.push('memo max 140 chars');
    return errs;
  }
  // Fields that exist in the private record. Disclosure picks a subset.
  const FIELDS = ['payeeLabel', 'clientLabel', 'amount', 'token', 'dueDate', 'memo', 'paidAt'];
  async function createInvoice(input, opts = {}) {
    const errs = validateInvoice(input);
    if (errs.length) throw new Error(errs.join('; '));
    const salt = opts.salt || randomSalt();
    const record = {
      id: opts.id || ('vi_' + randomSalt().slice(0, 12)),
      payeeLabel: String(input.payeeLabel).trim(),
      clientLabel: String(input.clientLabel).trim(),
      amount: Number(input.amount).toFixed(2),
      token: input.token, dueDate: input.dueDate,
      memo: String(input.memo || '').trim(), paidAt: null,
    };
    const commitment = await sha256Hex('veilinvoice/v1:' + salt + ':' + canonical(record));
    return { record, salt, commitment, state: 'draft', createdAt: opts.now || new Date().toISOString() };
  }
  function transition(inv, next, opts = {}) {
    if (!STATES.includes(next)) throw new Error('unknown state ' + next);
    if (!(TRANSITIONS[inv.state] || []).includes(next))
      throw new Error('illegal transition ' + inv.state + ' -> ' + next);
    const out = JSON.parse(JSON.stringify(inv)); out.state = next;
    if (next === 'shielded_paid_mock') out.record.paidAt = opts.now || new Date().toISOString();
    return out;
  }
  // Re-commit after paidAt is set, so disclosure can bind the paid record.
  async function recommit(inv) {
    const out = JSON.parse(JSON.stringify(inv));
    out.commitment = await sha256Hex('veilinvoice/v1:' + out.salt + ':' + canonical(out.record));
    return out;
  }
  // Disclosure packet: only chosen fields + salt + commitment.
  // Verifier recomputes ONLY if packet contains every field; otherwise
  // it checks packet integrity hash. Honest design: full-field packet
  // is cryptographically bound; partial packet is bound by packetHash
  // signed-off by payee out of band. We label which one it is.
  async function makeDisclosure(inv, fields) {
    if (inv.state !== 'shielded_paid_mock' && inv.state !== 'disclosed')
      throw new Error('disclose only after paid state');
    const chosen = fields.filter(f => FIELDS.includes(f));
    if (!chosen.length) throw new Error('choose at least one field');
    const revealed = {}; chosen.forEach(f => revealed[f] = inv.record[f]);
    const packet = {
      kind: 'veilinvoice-disclosure/v1', invoiceId: inv.record.id,
      revealed, commitment: inv.commitment,
      fullReveal: chosen.length === FIELDS.length,
      salt: chosen.length === FIELDS.length ? inv.salt : null,
      note: chosen.length === FIELDS.length
        ? 'Verifier can recompute the commitment from salt + full record.'
        : 'Partial reveal: fields are NOT individually bound by the commitment. Treat as payee-attested until AnomaPay viewing-key disclosure exists.',
    };
    packet.packetHash = await sha256Hex('veilinvoice/packet:' + canonical(packet));
    return packet;
  }
  async function verifyDisclosure(packet, fullRecord) {
    if (!packet || packet.kind !== 'veilinvoice-disclosure/v1') return { ok: false, reason: 'bad kind' };
    const { packetHash, ...rest } = packet;
    const h = await sha256Hex('veilinvoice/packet:' + canonical(rest));
    if (h !== packetHash) return { ok: false, reason: 'packetHash mismatch (tampered)' };
    if (packet.fullReveal) {
      if (!fullRecord) return { ok: false, reason: 'fullReveal needs full record to recompute' };
      const c = await sha256Hex('veilinvoice/v1:' + packet.salt + ':' + canonical(fullRecord));
      if (c !== packet.commitment) return { ok: false, reason: 'commitment mismatch' };
      for (const k of Object.keys(packet.revealed))
        if (String(packet.revealed[k]) !== String(fullRecord[k])) return { ok: false, reason: 'revealed field mismatch: ' + k };
      return { ok: true, bound: 'commitment', reason: 'commitment recomputed and matches' };
    }
    return { ok: true, bound: 'packetHash-only', reason: 'packet intact; partial fields are payee-attested, not commitment-bound' };
  }
  // Privacy leak checker: fingerprints that survive shielded payment.
  function leakCheck(inv, history = []) {
    const warnings = []; let score = 100;
    const amt = Number(inv.record.amount);
    const cents = Math.round(amt * 100) % 100;
    if (cents !== 0) { warnings.push('Unique cents (' + inv.record.amount + ') fingerprint this payment at shield/unshield edges. Round amounts blend in better.'); score -= 20; }
    if (amt >= 10000) { warnings.push('Large amount: few shielded payments this size, anonymity set is small. Consider splitting across time, not just wallets.'); score -= 15; }
    const memo = inv.record.memo || '';
    if (/[\w.+-]+@[\w-]+\.[\w.]+/.test(memo)) { warnings.push('Memo contains an email address. Keep identity out of payment metadata.'); score -= 25; }
    if (/\b0x[0-9a-fA-F]{40}\b/.test(memo)) { warnings.push('Memo contains a public 0x address. That links the private payment to a public wallet.'); score -= 25; }
    if (history.some(h => h.record && h.record.payeeLabel === inv.record.payeeLabel && h.record.id !== inv.record.id)) {
      warnings.push('Payee label reused across invoices. Reuse links clients to each other. Use a fresh label per client.'); score -= 15;
    }
    if (history.some(h => h.record && h.record.amount === inv.record.amount && h.record.id !== inv.record.id)) {
      warnings.push('Same exact amount as a previous invoice. Repeated amounts create a pattern.'); score -= 10;
    }
    warnings.push('Timing: shielding right before paying, or unshielding right after, correlates edges. Add delay between edge and shielded transfer.');
    return { score: Math.max(0, score), warnings };
  }
  function encodePayLink(inv, base) {
    // Pay intent only: no wallet address, no amount in plain sight is
    // impossible in a link the payer must read, so we say so in UI.
    const payload = { v: 1, id: inv.record.id, payeeLabel: inv.record.payeeLabel,
      amount: inv.record.amount, token: inv.record.token, dueDate: inv.record.dueDate,
      commitment: inv.commitment, rail: 'anomapay-bnb', mock: true };
    const b64 = btoa(unescape(encodeURIComponent(JSON.stringify(payload))))
      .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    return (base || '') + '#pay=' + b64;
  }
  function decodePayLink(hash) {
    const m = String(hash).match(/pay=([A-Za-z0-9_-]+)/);
    if (!m) throw new Error('no pay payload in link');
    const b64 = m[1].replace(/-/g, '+').replace(/_/g, '/');
    const payload = JSON.parse(decodeURIComponent(escape(atob(b64))));
    if (payload.v !== 1 || payload.rail !== 'anomapay-bnb') throw new Error('unsupported pay payload');
    return payload;
  }
  return { TOKENS, STATES, FIELDS, canonical, sha256Hex, validateInvoice,
    createInvoice, transition, recommit, makeDisclosure, verifyDisclosure,
    leakCheck, encodePayLink, decodePayLink };
});
