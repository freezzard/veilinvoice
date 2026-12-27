# Video pitch script, target 90 seconds

Record screen plus voice. Show the local app. Do not show any real wallet.

[0:00] "If a client pays you in stablecoins on a public chain, every other
client can read your rate card. Amount, timing, balance. All public."

[0:12] "VeilInvoice is a private invoice flow built for AnomaPay on BNB
Chain. I create an invoice under a fresh label for this client. The app
commits to the terms with a salted SHA-256 hash before anyone pays, so the
terms cannot change quietly later."

[0:30] Click create, show commitment. "The pay link carries the amount and
the commitment. No wallet address. The client pays into the AnomaPay shielded
pool, where sender, receiver, and amount stay private. This demo step is a
labelled mock. No wallet, no real funds. Live settlement needs AnomaPay
backend access from Heliax, and we say that in the app."

[0:52] Click leak check. "Before sending, the leak checker flags what
shielding does not fix. Unique cents fingerprint you at the edges. Reused
labels link your clients. An email in the memo undoes the point."

[1:08] Click disclose, then verify. "At tax time, I reveal amount, token,
and paid date to my accountant. Client and memo stay hidden. Full reveal is
bound by the commitment and anyone can verify it. Partial reveal is labelled
payee-attested, because a plain hash cannot bind hidden fields. We would
rather state that limit than fake a proof."

[1:28] "Private payment, honest paperwork. That is VeilInvoice."

## Shot list

1. App top, problem text visible.
2. Create invoice, commitment appears.
3. Pay link copied, payer view after opening link in a second tab.
4. Leak check with amount changed to 751.37 to show warnings, then back.
5. Disclosure packet with amount, token, paidAt ticked. Verify result.
6. Public vs private table, end card with repo and app links.
