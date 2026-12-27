# Public verification, 27 Dec 2026

Checked by reading public pages only. No account, no login, no transaction.

## Confirmed from BNB Chain official blog

Source: https://www.bnbchain.org/en/blog/introducing-the-bnb-chain-privacy-hackathon-with-65-000-in-base-prizes
Dated 2026.12.15 on the page.

- Runs online 15 Dec 2026 to 15 Jan 2027. Submissions close 15 Jan 2027 23:59 UTC.
- Nine tracks, $65,000 base prizes.
- AnomaPay track: "Onchain Privacy Made Easy", $10,000. Wording on page:
  use AnomaPay to make onchain privacy easier to use or understand.
  Technical builds, LLM-assisted projects and non-code entries are welcome.
- Submit: links to project codebase, app website, X post introducing the
  product, and video pitch.
- Register on HackQuest. Judging ends 22 Jan 2027 23:59 UTC.
- Each track has its own criteria on HackQuest. Exact AnomaPay judging
  weights were not read because they sit behind the HackQuest page flow.
  Parent browser should read them at registration time.

## AnomaPay facts used in the app

- Privacy-preserving payments network, shielded transfers of ERC20 tokens on
  EVM chains, live on BNB Smart Chain among others, app at anomapay.app.
  Source: https://docs.anoma.net/anoma-pay-introduction
- Shielded transfer hides sender identity, amount, receiver identity from
  public observers. Shielding and unshielding edges are visible. Proving and
  transaction services receive witness data during proof generation, cannot
  steal funds. Source: https://docs.anoma.net/anoma-pay-privacy-guarantees
- Flow: user signs intent, transaction service orchestrates, proving service
  makes Resource Machine proofs, protocol adapter settles on EVM chain, gas
  abstraction. Source: https://docs.anoma.net/anoma-pay-architecture
- Integrator backend, indexer, Envio access is issued by Heliax. Seen in a
  third-party integrator doc found in search, not confirmed on official docs
  in this pass. Treat as likely, confirm with AnomaPay team before promising
  live settlement dates.

## Track fit signals from search

Anoma public post summarised in search results lists ideal projects: new
payment experiences, mini-apps with shielded transactions, tools for
businesses, creators, or communities that need private payouts, AI agents,
alternative frontends, educational or onboarding tools. VeilInvoice maps to
creator private payouts plus education.

## Competition seen in public search, 27 Dec 2026

- CloakLink: private pay links, shielded payroll, PayAddress verifier.
- PrivatePay Guard: token safety scan plus privacy panel, already on HackQuest.
- PrizeNest: private prize payouts with commitment and selective disclosure.
VeilInvoice avoids those three angles: freelancer invoice, accountant
disclosure, leak checker. PrizeNest is closest on disclosure mechanics,
different user and job.

## Not verified

- HackQuest exact registration fields, team size, region rules, KYC for prizes.
- Whether one project may enter multiple tracks.
- AnomaPay SDK access process and timeline for backend credentials.
- Prize payout method and tax handling.
All four need the HackQuest page or organiser answer at registration.
