# ReconFlow — What It Does (User Guide)

## What is this?

Companies send invoices to customers, and customers pay them — but the
amounts don't always match. Maybe a customer deducted for damaged goods,
paid late and got charged differently, or simply paid the wrong amount.
Someone has to spot every mismatch, figure out why it happened, and chase
it to resolution. Normally that's a spreadsheet nightmare.

ReconFlow automates the first pass: it compares what was invoiced against
what was actually paid, flags anything that doesn't match, and walks each
mismatch through to a resolved claim — while keeping a record of who did
what, so nothing gets lost.

## The flow, in plain terms

```
1. Invoices come in            (what we billed the customer)
2. Payments come in            (what the customer actually paid)
3. Matching engine compares them
        ├── Matches exactly           → done, no action needed
        ├── Amount is different       → flagged as a "mismatch"
        └── No payment found at all   → flagged as "missing"
4. Mismatches get classified           (small typo vs. real dispute)
5. Small ones auto-resolve; the rest become a "claim"
6. A person reviews the claim and moves it to Approved / Rejected / Paid
7. Every step is logged, so there's a paper trail
```

Steps 3–5 run as one action ("Run reconciliation") — you don't do them by
hand. Step 6 is the human part: someone looks at the claim and decides.

## The pages

**Dashboard**
The home screen. At a glance: how many invoices matched cleanly, how much
money is tied up in unresolved differences, and charts showing the trend
over time and how bad the open issues are.

**Invoices**
Every invoice that's been loaded, searchable. Click one to see its full
story — was it matched, was there a mismatch, is there a claim attached.
Also where you upload a CSV of invoices.

**Mismatches**
The list of invoices whose payment didn't line up. Click one to see the
numbers side by side, leave a comment for whoever picks it up, and resolve
it (accept the customer's version, reject it, or split the difference).

**Claims**
Formal claims raised from mismatches that couldn't be auto-resolved. Each
claim moves through stages — submitted → under review → approved/rejected
→ paid — and you can attach evidence files (like a delivery proof) and
leave comments.

**Customers**
One page per customer: how much they've been invoiced, how much is in
dispute, and their history of invoices and claims. Useful for "who is
this customer, and how much trouble are they"-type questions.

**Data & Jobs**
Where the data comes from and where reconciliation gets triggered.
- Load a small sample so you can see how the app works
- Generate a large realistic dataset (thousands of invoices) for a proper demo
- Run reconciliation — this is the "go do the matching" button
These all run in the background so the screen doesn't freeze; you see a
progress bar and the app tells you when it's done.

**Settings**
The rules the matching engine uses — how many days of date difference still
counts as a match, how big a difference before something's "high severity",
what's small enough to auto-approve. Change these without touching code.

**Audit Log**
A record of every action taken — who resolved what, who uploaded what CSV,
who changed a setting, and when. The paper trail.

## Who does what

There's one login for now (no separate roles yet) — whoever's logged in can
see everything and take any action: resolve mismatches, move claims along,
upload files, change settings. Think of it as a single ops/finance seat,
not a multi-department tool — yet.
