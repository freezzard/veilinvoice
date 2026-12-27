# Privacy threat model

## Assets
Invoice amount, token, client label, memo, due date, paid date, and the link
between a freelancer and each client.

## Adversaries
- Other clients reading a public chain to learn the freelancer rate card.
- Competitors linking repeated amounts, labels, and timing across invoices.
- A curious accountant or auditor who needs income proof, not client identity.
- Network observers at shielding and unshielding edges, which stay public.

## What VeilInvoice protects
- Terms are committed with a salted SHA-256 hash before payment, so they
  cannot change quietly afterwards.
- The pay link carries amount, token, label, due date, and commitment. It
  carries no wallet address.
- Settlement is designed for an AnomaPay shielded transfer on BNB Chain,
  where sender, receiver, and amount stay private inside the pool.
- Disclosure reveals only chosen fields. Full reveal is bound by the
  commitment and anyone can recompute it.

## What it does not protect
- Shielding and unshielding edges are public. Unique cents, repeated exact
  amounts, reused labels, emails or 0x addresses in a memo, and edge timing
  can still fingerprint a payment. The leak checker flags these before send.
- Partial disclosure is payee-attested only. A plain hash cannot bind
  individual hidden fields. Binding partial reveals needs viewing-key style
  disclosure, planned once AnomaPay backend access is issued.
- Proving and transaction services see witness data while generating proofs.
  They cannot spend funds, but that metadata visibility is a trust assumption.

## Demo scope
No wallet connection, no chain transaction, no real funds. The paid step is
a labelled mock. Live shielded settlement needs AnomaPay backend, indexer,
and Envio access issued to integrators, plus a mainnet funds decision.
