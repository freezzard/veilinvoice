'use strict';
const C = window.VeilCore;
let inv = null, packet = null;
const $ = id => document.getElementById(id);
const show = (id, v) => $(id).textContent = typeof v === 'string' ? v : JSON.stringify(v, null, 2);
$('fields').innerHTML = C.FIELDS.map(f =>
  `<label style="display:inline-block;margin-right:12px"><input type="checkbox" value="${f}" ${['amount','token','paidAt'].includes(f)?'checked':''}> ${f}</label>`).join('');
try {
  if (location.hash.includes('pay=')) {
    const p = C.decodePayLink(location.hash);
    $('payerView').textContent = 'Payer view from link: pay ' + p.amount + ' ' + p.token +
      ' to ' + p.payeeLabel + ' by ' + p.dueDate + ' via AnomaPay shielded pool on BNB Chain (mock, no wallet). Commitment ' + p.commitment.slice(0, 16) + '...';
  }
} catch (e) { $('payerView').textContent = 'Bad pay link: ' + e.message; }
$('create').onclick = async () => {
  try {
    inv = await C.createInvoice({ payeeLabel: $('payee').value, clientLabel: $('client').value,
      amount: $('amount').value, token: $('token').value, dueDate: $('due').value, memo: $('memo').value });
    localStorage.setItem('veilinvoice', JSON.stringify(inv));
    show('out1', { state: inv.state, record: inv.record, commitment: inv.commitment,
      note: 'Salt stays with payee. Commitment can be shared before payment.' });
  } catch (e) { show('out1', 'Error: ' + e.message); }
};
$('send').onclick = () => { try { inv = C.transition(inv, 'sent'); show('out2', 'State: sent. Pay link carries amount and label because the payer must read them. It carries no wallet address.'); } catch (e) { show('out2', 'Error: ' + e.message); } };
$('pay').onclick = async () => {
  try {
    inv = C.transition(inv, 'shielded_paid_mock');
    inv = await C.recommit(inv);
    show('out2', { state: inv.state, paidAt: inv.record.paidAt, commitment: inv.commitment,
      mock: 'No chain transaction happened. In production this step is an AnomaPay shielded transfer on BNB Chain.' });
  } catch (e) { show('out2', 'Error: ' + e.message); }
};
$('link').onclick = async () => {
  if (!inv) return show('out2', 'Create an invoice first.');
  const link = C.encodePayLink(inv, location.href.split('#')[0]);
  try { await navigator.clipboard.writeText(link); show('out2', 'Copied: ' + link); }
  catch { show('out2', link); }
};
$('leak').onclick = () => {
  if (!inv) return show('out3', 'Create an invoice first.');
  const hist = JSON.parse(localStorage.getItem('veilinvoice-history') || '[]');
  show('out3', C.leakCheck(inv, hist));
};
$('disclose').onclick = async () => {
  try {
    const fields = [...document.querySelectorAll('#fields input:checked')].map(x => x.value);
    packet = await C.makeDisclosure(inv, fields);
    if (inv.state === 'shielded_paid_mock') inv = C.transition(inv, 'disclosed');
    show('out4', packet);
  } catch (e) { show('out4', 'Error: ' + e.message); }
};
$('verify').onclick = async () => {
  if (!packet) return show('out4', 'Make a packet first.');
  show('out4', await C.verifyDisclosure(packet, inv.record));
};
