# VeilInvoice

**BNB Chain Privacy Hackathon on HackQuest, AnomaPay track (Private Payment Systems, 1,000 USDT, 2 winners, pool 13,000 USDT).**
Registration until 17 January 2027, submission until 22 January 2027. Submission needs a working prototype or demo, privacy threat model, documentation and code repository, and a video demo of at most 3 minutes.

## Problem

A freelancer paid in stablecoins on a public chain publishes their rate card.
Every client can see what the last client paid, when, and how much sits in the
wallet. Privacy tools fix the payment. They do not fix the paperwork: at tax
time the freelancer still has to prove income without handing over a full
wallet history.

## What VeilInvoice does

1. Create an invoice under a fresh pseudonym label per client. The app builds a
   SHA-256 commitment over the private record plus a random salt. The
   commitment can be shared before payment, so the terms cannot quietly change.
2. Send a pay link. It carries amount, token, label, due date, and commitment.
   It carries no wallet address. The intended settlement is an AnomaPay
   shielded transfer on BNB Chain, where sender, receiver, and amount stay
   private inside the pool.
3. Run the privacy leak checker before sending. It flags fingerprints that
   survive shielded payment: unique cents, large amounts with a small
   anonymity set, emails or 0x addresses in the memo, reused payee labels,
   repeated exact amounts, and edge timing correlation.
4. After payment, make a selective-disclosure packet for an accountant.
   Reveal amount, token, and paid date. Keep the client label and memo back.

## Honest scope

This demo has no wallet connection, no chain transaction, and no real funds.
The paid step is a labelled mock. What is real and tested: invoice validation,
the commitment, the state machine (draft, sent, shielded_paid_mock, disclosed),
the disclosure packet and its verifier, the leak checker, and the pay link codec.

Two limits are stated in the app, not hidden:

- Full-field disclosure is cryptographically bound by the commitment and the
  verifier recomputes it. Partial disclosure is payee-attested only, because a
  plain hash cannot bind individual hidden fields. Binding partial reveals
  needs AnomaPay viewing-key style disclosure, which is the next step once
  backend access is issued.
- Per Anoma's own privacy guarantees, shielding and unshielding edges are
  public, and proving and transaction services see witness data while
  generating proofs. They cannot spend funds, but that metadata visibility is
  a trust assumption users should know.

Shielded settlement needs AnomaPay backend, indexer, and Envio access issued
by Heliax to integrators, plus mainnet funds for a live payment. Neither is
faked here.

## Run it

No dependencies. Node 20+ for tests, any static server for the app.

```bash
npm test          # node --test test/core.test.js
npm run serve     # python3 -m http.server 4173, then open localhost:4173
```

Or open `index.html` directly in a browser.

## Why this fits the AnomaPay track

The track asks for projects that make onchain privacy easier to use or
understand, and explicitly welcomes technical, LLM-assisted, and non-code
entries. Suggested categories include new payment experiences, tools for
businesses and creators who need private payouts, and educational tools.
VeilInvoice is a creator and freelancer payout tool with an education layer:
the leak checker and the public-vs-private panel teach the exact limits of
shielded payments at the moment of use.

## Sources

- BNB Chain blog, hackathon announcement and track table:
  https://www.bnbchain.org/en/blog/introducing-the-bnb-chain-privacy-hackathon-with-65-000-in-base-prizes
- AnomaPay introduction: https://docs.anoma.net/anoma-pay-introduction
- AnomaPay privacy guarantees: https://docs.anoma.net/anoma-pay-privacy-guarantees
- AnomaPay architecture: https://docs.anoma.net/anoma-pay-architecture

## Roadmap after backend access

1. Wire pay link to AnomaPay Pay Address and shielded transfer via the SDK.
2. Replace mock paid state with indexer-confirmed shielded receipt.
3. Viewing-key disclosure so partial reveals are cryptographically bound.
4. Recurring invoices for retainers, with fresh labels per period.
