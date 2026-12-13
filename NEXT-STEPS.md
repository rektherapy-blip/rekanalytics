# Practice Insights: next steps for logins and payments

This build has no logins or payments. This note sets out what we'd add next, what it would cost, and what to charge. It is not deployed (see `.vercelignore`).

Prices below are from vendors' public pricing as we last knew it, not checked tonight. Confirm each one before signing up.

## What a login needs to do here

Practice Insights runs entirely in the browser, so a login doesn't protect any data; there is no data on our side. A login only answers "is this person a paying customer?" before the tool page loads. That keeps the setup small:

1. Someone pays (or joins the pilot).
2. They get a sign-in link by email.
3. A small check on Vercel lets signed-in customers open `/practice-insights/app` and sends everyone else to the product page.

The tool itself doesn't change. The app is already a self-contained page under one path, so the check can sit in front of it.

## Options

| Option | What it is | Rough cost | Setup |
|---|---|---|---|
| **A. Stripe Payment Links + Clerk** (recommended) | Stripe takes payment and manages subscriptions. Clerk sends email sign-in links and Vercel Middleware checks the session before serving the app. | Stripe about 2.9% + 30¢ per charge, no monthly fee. Clerk free up to about 10,000 monthly users. | About 1–2 days. Needs Stripe and Clerk accounts, one webhook to mark a customer as paid, and a middleware file. |
| **B. Stripe Payment Links + Supabase Auth** | Same as A, with Supabase for email sign-in and a small table of paying customers. | Stripe as above. Supabase free tier, then about $25/month. | About 2 days. Slightly more code than Clerk. |
| **C. Lemon Squeezy or Paddle (merchant of record)** | They take payment, handle sales tax in every state and country, and issue license keys. | About 5% + 50¢ per charge, no monthly fee. | About 1 day for payments. Still needs a sign-in (Clerk or Supabase) or a license-key check. |
| **D. Pilot only: shared access code** | No accounts. Pilot users get an unlisted link. | Free | Already done: `/practice-insights/app` is unlisted. Fine for 5–10 pilot clinicians, not for paid plans. |

**Our recommendation:** keep D for the pilot. When the pilot shows people will pay, go with A. Stripe is the standard, there's no monthly cost at small scale, and Clerk's email links mean no passwords to manage. If sales tax paperwork becomes a burden, C is the swap.

At 50 paying solos on $12/month, Stripe's fees come to about $33/month and the rest of the stack stays free. Vercel's free Hobby plan doesn't allow commercial use, so plan on Vercel Pro (about $20/month) once you charge.

## Who would pay the most

- **Small group owners (2–10 clinicians) who bill insurance** have the most money at stake. A group missing 10% of sessions loses thousands a month, and they already pay $50–$399/month for analytics tools that connect to the EHR.
- **Insurance-billing solos on SimplePractice Essential** are the best first customers. They have the exports but not the Insights tab, which needs Plus.
- **Private-pay solos** are the largest group but the most price-sensitive. No-show dollars are the hook for them.

Full research: `research/what-clinicians-want.md`.

## Starting prices to test

- **Solo: $12/month or $99/year.** Clearly under the $20/month it costs to upgrade from SimplePractice Essential to Plus. Test against $19.
- **Group: $39/month for up to 5 clinicians.** Just under Cortexa ($50) and far below PracticeVital ($249+), which is fair because ours needs exports instead of syncing on its own. Test against $49.
- **One-time practice check-up: about $29.** Clinicians already buy one-time spreadsheet tools ($39–$97), and some only want a quarterly look.

## Product description

**Practice Insights** turns the reports you already export from SimplePractice into clear answers about your practice: how much no-shows cost you, what you really take home, who owes you money, and which regular clients have quietly stopped booking. Drop in your files and get a one-page summary in seconds. Everything runs in your browser, and your files never leave your computer. For solo clinicians and small group practices.

## Before charging anyone

- Test file reading on real exports from at least three pilot practices.
- Have a lawyer review the privacy page and add terms of service.
- Decide whether to keep the "Practice Insights" name, since SimplePractice has an Insights tab.
- Keep every claim careful: no "HIPAA compliant", no guaranteed results, no suggested partnership with SimplePractice.

## Asked for, but not built yet

These came up in our research and in a second write-up we were given. The exports we read can't support them yet, or they carry privacy risk.

- **Claim denials and denial reasons.** Not in the Starter or Essential exports we read. SimplePractice's insurance reports may carry some of this; we'd need to confirm the columns on a real export first.
- **How long insurance takes to pay.** Needs a claim submitted date and a paid date per claim. The appointment-level exports don't have both.
- **Referral source conversion and inquiry-to-first-appointment.** The exports have no referral source or inquiry columns. A practice that tracks inquiries elsewhere (a form tool or a spreadsheet) could add a small file later.
- **Diagnoses and outcome measures.** Not in these exports, and the most sensitive data in a practice. We'd only consider this with a privacy and legal review, and never in a shared summary.
- **Retention at 30, 60, 90 and 180 days.** Possible from the files we already read. A good next card once pilots confirm the current retention card is clear.

