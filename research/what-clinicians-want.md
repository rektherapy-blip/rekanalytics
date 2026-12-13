# What clinicians want from their SimplePractice data

Market research for **Practice Insights** (REK Analytics). Checked: 12-13 Dec 2026. Public pages only; no sign-ins.

**How to read this document**
- Every fact has a link. Claims marked **[inferred]** are my reading of the evidence, not something a source states.
- Quotes are short excerpts from public reviews, help articles, vendor pages and podcasts. No usernames, handles or names of people posting are recorded.
- **Limitation: Reddit could not be read.** Reddit blocked this research browser (direct fetch returned "Access to this website has been blocked"), and the search tool returned no Reddit threads. The clinician voice therefore comes from review sites (Capterra, G2, Software Advice, GetApp, Trustpilot), SimplePractice's own published customer Q&A, and practice-business coaches. "How often it came up" counts sources in this sample (about 45 pages), not Reddit volume. A manual Reddit pass is the top follow-up before pricing decisions.

---

## 1. Summary of top findings

1. **SimplePractice now has a real analytics layer, but only on Plus.** The Insights tab (caseload health, session volume, financial performance, attendance rates, note compliance, clinician snapshot) is "only available on the Plus plan for the Account Owner and practice managers" ([SimplePractice help](https://support.simplepractice.com/hc/en-us/articles/48408206318221-Introducing-the-Insights-tab)). Plus costs $99/month for a solo clinician, versus $79 for Essential and $49 for Starter ([pricing](https://simplepractice.com/pricing/)). It was announced on 28 Oct 2026 ([press release](https://www.morningstar.com/news/business-wire/20261028589334/simplepractice-introduces-new-analytics-capabilities-reports-measurable-impact-from-ai-and-insurance-solutions)).
2. **Starter and Essential users still get exportable reports.** Reports download as CSV or Excel ([help](https://support.simplepractice.com/hc/en-us/articles/7796201723789-Accessing-your-reports)), and Starter includes every report except Client demographics, Clinician invoicing and Income allocation ([plan comparison](https://support.simplepractice.com/hc/en-us/articles/360034957931-Which-subscription-plan-is-right-for-me)). This is the gap Practice Insights can fill: the data exists for everyone, but the analysis is behind Plus.
3. **Clinicians think in dollars; SimplePractice's Insights mostly shows rates and counts.** The Attendance rates page reports percentages and session counts, and says nothing about lost revenue ([help](https://support.simplepractice.com/hc/en-us/articles/48409616574221-Using-the-Attendance-rates-page)). Reviewers build "complicated Excel macros" to work out net income per session ([Capterra](https://www.capterra.com/p/130710/SimplePractice/reviews/?page=5)).
4. **Customers keep asking for the same things SimplePractice hasn't shipped:** projected income for future months, analytics by therapist (earnings and appointments), clinician retention, clients seen per day/week, and referral-source reporting ([May 2026 Q&A](https://www.simplepractice.com/blog/lets-talk-q-a-responses-may/), [March 2026 Q&A](https://www.simplepractice.com/blog/lets-talk-q-a-responses-march), [April 2026 Q&A](https://www.simplepractice.com/blog/lets-talk-q-a-responses-april/)).
5. **The analytics tools that already exist are built for groups and connect directly to the EHR.** PracticeVital charges $249-$399/month for 5-30 clinicians and needs a BAA ([FAQ](https://www.practicevital.com/faqs)). Cortexa charges $50/month ([site](https://www.usecortexa.com/)). ilumenIQ targets group practices ([site](https://ilumeniq.com/)). Solo clinicians are mostly left with spreadsheet templates at $39-$97 one-time ([Gumroad](https://johnclarke.gumroad.com/l/ownerdashboard), [Etsy](https://www.etsy.com/listing/4596202215)). A tool that runs only in the browser and needs no data connection is a clear differentiator **[inferred]**.

---

## 2. Needs, in the clinician's own words

Frequency is counted across the sources we could read: **High** = 6 or more independent sources, **Medium** = 3-5, **Low** = 1-2.

### N1. "What am I actually taking home per session, after fees, write-offs and insurance?"
- **Evidence**
  - "I still have to build complicated Excel macros to simply calculate and track my actual/net income per session". From a private-practice clinician ([Capterra p5](https://www.capterra.com/p/130710/SimplePractice/reviews/?page=5)).
  - "there isn't a report that shows all of your appts and with how much you get after Stripe's cut" ([Capterra p5](https://www.capterra.com/p/130710/SimplePractice/reviews/?page=5)).
  - "I also wish the reports would show overall totals of figures". From a one-person office ([Capterra p1](https://www.capterra.com/p/130710/SimplePractice/reviews/)).
  - "does not sync with quickbooks, batches all payments without info" ([Capterra p20](https://www.capterra.com/p/130710/SimplePractice/reviews/?page=20)).
  - Coaches list revenue per session as a core metric ([Practice of the Practice GP 330](https://practiceofthepractice.com/group-practice-conference-part-4-why-revenue-doesnt-equal-profit-gp-330/), [PracticeVital](https://www.practicevital.com/blog/key-metrics-to-track), [TheraPlatform](https://www.theraplatform.com/blog/3068/mental-health-therapy-billing-metrics)).
- **How often:** High.
- **Who asks:** Mostly solo clinicians, both private pay (card fees) and insurance (write-offs). Insurance reimburses about $111/hour against an average $159 fee ([Heard](https://www.joinheard.com/articles/the-biggest-factors-affecting-income-for-private-practice)), so the gap between "fee" and "money received" is large.

### N2. "Why is my income down when my schedule feels full?" (no-shows, late cancels, and what they cost)
- **Evidence**
  - "The reporting and Insights area give us a bigger picture of kept sessions, late cancels, no-shows" ([G2](https://www.g2.com/products/simplepractice/reviews)). Reviewers value this view.
  - A coaching blog lists "High no-show or late-cancellation rates" among the main reasons busy therapists still earn less than expected ([The Practice Institute](https://thepracticeinstitute.com/tpi-blog/so-busy-but-still-not-making-the-income/)).
  - In a 10-clinician example, a 15% session loss "loses more than $15,000 in revenue every month" ([PracticeVital](https://www.practicevital.com/blog/the-cost-of-ignoring-cancellations-in-group-therapy-practices)).
  - Benchmark for solos: no-shows plus late cancels under 10% of booked sessions ([Ensora](https://ensorahealth.com/blog/therapy-practice-financial-benchmarks/)). Zocdoc suggests 5-8% for general practices and says behavioral health runs higher ([Zocdoc](https://www.zocdoc.com/resources/blog/article/how-to-calculate-your-no-show-rate-and-what-its-actually-costing-you/)).
  - A related point: "Cancellation rates ... show the earliest shifts in client consistency" ([PracticeVital](https://www.practicevital.com/blog/the-cost-of-ignoring-cancellations-in-group-therapy-practices)).
- **How often:** High.
- **Who asks:** Solo and group; most pressing for private pay, where a no-show is pure lost income unless a fee is charged **[inferred]**.

### N3. "Who owes me money, and which claims are stuck?" (collections)
- **Evidence**
  - "I want to run specific reprots for who still owes, who needs a refund". From a counselor ([G2](https://www.g2.com/products/simplepractice/reviews?page=2)).
  - "None of the billing reports include all data points that is necessary for keeping track of payments". From a practice manager ([Capterra p1](https://www.capterra.com/p/130710/SimplePractice/reviews/)).
  - A reviewer says the software can't pull reports on what non-traditional insurers owe ([Capterra p2](https://www.capterra.com/p/130710/SimplePractice/reviews/?page=2)).
  - Software Advice's review summary cites "limited reporting, lack of eligibility checks, and challenges tracking payments" ([Software Advice](https://www.softwareadvice.com/medical/simplepractice-profile/)).
  - "Allocating payments appropriately is a mystery" ([Capterra p5](https://www.capterra.com/p/130710/SimplePractice/reviews/?page=5)).
  - On Trustpilot: "Their clearinghouse CONSTANTLY delays your claims, thus delaying you getting paid" ([Trustpilot](https://uk.trustpilot.com/review/www.simplepractice.com)).
  - Coaches recommend tracking days in A/R (under 40), net collection rate (above 95%) and 90+ day aging ([TheraPlatform](https://www.theraplatform.com/blog/3068/mental-health-therapy-billing-metrics), [Ensora](https://ensorahealth.com/blog/therapy-practice-metrics-that-matter/), [Stress Free Practice Mgmt](https://www.stressfreeprivatepracticemanagement.com/post/your-caseload-is-full-so-why-is-your-practice-still-waiting-to-get-paid)).
- **How often:** High.
- **Who asks:** Insurance-billing practices, solo and group, and their billers. Private-pay clinicians on autopay feel this less **[inferred]**.

### N4. "What will I earn next month and the month after?" (forecast)
- **Evidence**
  - "I also wish that the "Insights" section showed estimated income for all upcoming months" ([Capterra p1](https://www.capterra.com/p/130710/SimplePractice/reviews/)).
  - "Is there a feature ... to project the income for future months, not just the current month?" ([May 2026 Q&A](https://www.simplepractice.com/blog/lets-talk-q-a-responses-may/)).
  - Another request: "Analytics to show future appointments / expected income" ([March 2026 Q&A](https://www.simplepractice.com/blog/lets-talk-q-a-responses-march)).
- **How often:** Medium, but it keeps coming up in SimplePractice's own Q&A.
- **Who asks:** Solo and group owners. Matters most where income swings, for example insurance timing or seasonal clients **[inferred]**.

### N5. "Are clients staying, and where do they drop off?" (retention / churn)
- **Evidence**
  - "Can we get a client retention report? How a clinician is retaining clients." ([March 2026 Q&A](https://www.simplepractice.com/blog/lets-talk-q-a-responses-march)).
  - "There needs to be a patient recall option added." ([May 2026 Q&A](https://www.simplepractice.com/blog/lets-talk-q-a-responses-may/)).
  - A coach's rule of thumb: "We first look at whether clients reach session four, and then we track retention through session eight." ([Wise Practice WP198](https://www.wisepracticeconsulting.com/wise-practice-podcast/the-12-kpis-every-practice-owner-should-track-wp-198)).
  - Practice of the Practice warns that a 30-day window can make a therapist look like they have 0% retention ([PoP 1121](https://practiceofthepractice.com/client-retention-what-is-it-how-do-you-measure-it-what-numbers-are-important-to-track-with-ashley-mielke-pop-1121/)).
  - Retention by stage matters (after intake, sessions 8-10) ([Ensora](https://ensorahealth.com/blog/therapy-practice-metrics-that-matter/)). PracticeVital also tracks a rebooking rate: active clients with a future appointment ([PracticeVital](https://www.practicevital.com/blog/key-metrics-to-track)).
- **How often:** High among coaches and vendors, Medium among clinicians themselves.
- **Who asks:** Group owners most; solos think of it as "my caseload is shrinking" **[inferred]**.

### N6. "How full am I, and can I take new clients?" (caseload / capacity)
- **Evidence**
  - "I would like to have a number indicating the number of clients I see each day and each week" ([May 2026 Q&A](https://www.simplepractice.com/blog/lets-talk-q-a-responses-may/)).
  - Cortexa's lead question is "Who can take new clients?" ([Cortexa](https://cortexa-lp-am.pages.dev/blog/is-there-a-dashboard-for-my-therapy-practice)).
  - Benchmarks: full caseload is 20-25 sessions/week for solos, and group utilization should be 75-85% of bookable slots ([Ensora](https://ensorahealth.com/blog/therapy-practice-financial-benchmarks/)). Most full-time therapists "max out at around 20 – 24 sessions" ([Heard](https://www.joinheard.com/articles/the-biggest-factors-affecting-income-for-private-practice)).
  - A SimplePractice testimonial says it shows "how we're utilizing caseloads and where we can fill in the gaps" ([SimplePractice](https://www.simplepractice.com/features/reports)).
- **How often:** Medium.
- **Who asks:** Solos (am I at my target?) and groups (which clinician has openings?).

### N7. "How is each clinician doing, and what do I owe them?" (group practices)
- **Evidence**
  - "Can the analytics dashboard be expanded to show more data by therapist - earnings, appts, etc for group practices?" ([May 2026 Q&A](https://www.simplepractice.com/blog/lets-talk-q-a-responses-may/)).
  - "The thing that is lacking is the report to help with payroll." From a group business manager ([Capterra p1](https://www.capterra.com/p/130710/SimplePractice/reviews/)).
  - Insights are used to see "attendance, cancellations, no-shows, and income, helping us calculate clinician pay" ([G2 p3](https://www.g2.com/products/simplepractice/reviews?page=3)).
  - A group director wants "more granular data" on clinician outcomes and client mix ([Capterra p5](https://www.capterra.com/p/130710/SimplePractice/reviews/?page=5)).
  - A coach: "A high-volume provider with weak margin may be less visible than a lower-volume provider with strong margin" ([PoP GP 330](https://practiceofthepractice.com/group-practice-conference-part-4-why-revenue-doesnt-equal-profit-gp-330/)).
- **How often:** Medium (High within group-practice sources).
- **Who asks:** Group owners and practice managers, insurance and private pay.

### N8. "Which insurers and services actually pay me well?" (payer mix)
- **Evidence**
  - "I wish I could run reports based on services provided" ([Capterra p5](https://www.capterra.com/p/130710/SimplePractice/reviews/?page=5)).
  - "Unintentional payer mix decisions" is named as a cause of low income ([TPI](https://thepracticeinstitute.com/tpi-blog/so-busy-but-still-not-making-the-income/)).
  - Coaches recommend tracking average reimbursement per CPT code by payer ([TheraPlatform](https://www.theraplatform.com/blog/3068/mental-health-therapy-billing-metrics)), and ilumenIQ includes payer mix ([ilumenIQ](https://ilumeniq.com/)).
- **How often:** Medium.
- **Who asks:** Insurance-based practices deciding whether to stay in network **[inferred]**.

### N9. "Where do my best clients come from?" (referral sources)
- **Evidence**
  - One customer asked to "run a report linking the referral source with the clients" ([April 2026 Q&A](https://www.simplepractice.com/blog/lets-talk-q-a-responses-april/)).
  - Coaches track intakes and conversion rates ([Wise Practice](https://www.wisepracticeconsulting.com/wise-practice-podcast/the-12-kpis-every-practice-owner-should-track-wp-198)).
- **How often:** Low to Medium.
- **Who asks:** Growing practices, mostly private pay.

### N10. Lower-priority asks that came up
- **Tax and state breakdowns**: one request to break income down by state for multi-state clinicians ([March 2026 Q&A](https://www.simplepractice.com/blog/lets-talk-q-a-responses-march)), plus tax set-aside benchmarks ([Ensora](https://ensorahealth.com/blog/therapy-practice-financial-benchmarks/)).
- **Note compliance**: already covered by SimplePractice Plus ([help](https://support.simplepractice.com/hc/en-us/articles/48408206318221-Introducing-the-Insights-tab)).

---

## 3. Ranked needs

**How to read the columns**
- **Pain** and **Freq** are scored 1-5 **[inferred]**, from the evidence in section 2.
- **Score** = Pain × Freq.
- **SP answers it?** says whether SimplePractice covers it in-app today, using the plan comparison, Insights and Analytics dashboard help articles ([plans](https://support.simplepractice.com/hc/en-us/articles/360034957931-Which-subscription-plan-is-right-for-me), [Insights](https://support.simplepractice.com/hc/en-us/articles/48408206318221-Introducing-the-Insights-tab), [dashboard](https://support.simplepractice.com/hc/en-us/articles/41983181128205)).
- **Export data?** names the export reports that likely hold the data, based on the column lists in the report help articles ([clients & appointments](https://support.simplepractice.com/hc/en-us/articles/13218379819661), [appointment status](https://support.simplepractice.com/hc/en-us/articles/25260889730957), [income](https://support.simplepractice.com/hc/en-us/articles/13218358379021), [billing](https://support.simplepractice.com/hc/en-us/articles/13218476777101), [insurance](https://support.simplepractice.com/hc/en-us/articles/13218481394317)).

| Rank | Need (clinician's question) | Pain | Freq | Score | SP answers it? (plan) | Export data? |
|---|---|---|---|---|---|---|
| 1 | N2 Why is income down when I'm busy? (no-shows/late cancels in $) | 5 | 5 | 25 | Partly. Plus shows rates and counts, not dollars lost. Starter/Essential: Appointments snapshot only on Essential; no rates | **Yes.** Attendance (client, clinician, date, status) + Appointment status (fee per session) → estimate $ lost **[inferred]** |
| 2 | N1 What do I really take home per session? | 5 | 5 | 25 | Partly. Income report (gross, card fees, net by month) on all plans; Plus has "average income per completed session". No net-per-session by client or service | **Yes.** Income (client pay, insurance pay, card fees, net) + Appointment status (fee, paid, write-off, unpaid) |
| 3 | N3 Who owes me, and which claims are stuck? | 5 | 4 | 20 | Partly. Reports on all plans; Outstanding balances/Claims snapshots on Essential+. No prioritized action list | **Yes.** Outstanding balances, Client invoice aging, Unpaid insurance appointments, Outstanding claims (aging by payer), Invoices |
| 4 | N5 Are clients staying, and where do they drop off? | 4 | 4 | 16 | Plus only (retention rate, quarterly/yearly, threshold 1-8 sessions). Not on Starter/Essential | **Yes.** Attendance (Show dates per client) → session counts and drop-off; Client details (last/next appointment) → "no next appointment" list |
| 5 | N6 How full am I? Can I take new clients? | 4 | 3 | 12 | Plus only (session volume, active clients). No capacity target vs actual for solos | **Mostly.** Attendance + Client details. Capacity target must be entered by the user |
| 6 | N7 How is each clinician doing / what do I owe them? | 4 | 3 | 12 | Plus (Clinician snapshot, Income allocation, Clinician invoicing; groups only). Payroll and margin not covered | **Yes,** if exported on Plus: Appointment status by clinician, Attendance by clinician, Income allocation, Clinician invoicing |
| 7 | N4 What will I earn next months? | 4 | 3 | 12 | No. Projected income covers current month only (dashboard notes "Projected income is an estimate") | **Partly.** Client details has one next appointment per client; a forecast would rely on past patterns **[inferred]**, lower confidence |
| 8 | N8 Which payers and services pay best? | 3 | 3 | 9 | No dedicated view found | **Yes.** Appointment status (service code, insurance paid, write-off) + Client details (primary insurance) + Outstanding claims (by payer) |
| 9 | N9 Where do clients come from? | 3 | 2 | 6 | Partly: Referral income report (lifetime revenue by source) | **Yes.** Referral income report |

Two notes on plans:
- **Conflicting third-party claim.** Choosing Therapy states "Starter does not include the analytics dashboard or reports" ([review](https://www.choosingtherapy.com/simplepractice-review/)). SimplePractice's own comparison says Starter includes reports, except three, and the Income snapshot. We trust the official page, but this should be checked in a Starter trial.
- **Plan level of Attendance and Appointment status reports.** Their help articles don't state a plan requirement. We assume they are on all plans because they are not in the excluded list **[inferred]**.

---

## 4. Competitors: reporting features and prices (checked Dec 2026)

| Product | Type | Reporting / analytics | Price | Source |
|---|---|---|---|---|
| **SimplePractice** | EHR | Reports exportable to CSV/XLSX. Analytics dashboard snapshots: Income only on Starter, all on Essential. Practice pulse + Insights (caseload, sessions, finance, attendance, notes, clinician snapshot, goals, weekly highlights) on **Plus only** | Starter $49, Essential $79, Plus $99/mo. Groups: $99 + $74 per extra clinician; custom for 6+. $0.39/claim | [pricing](https://simplepractice.com/pricing/), [group](https://www.simplepractice.com/pricing/group-pricing/), [plans](https://support.simplepractice.com/hc/en-us/articles/360034957931-Which-subscription-plan-is-right-for-me), [claims fee](https://www.choosingtherapy.com/simplepractice-review/) |
| **TherapyNotes** | EHR | Revenue and write-off reports with filters (long-standing). A third party says a new Insights scheduling dashboard (attendance, churn, retention) is "rolling out"; we could not confirm this on TherapyNotes' own blog | Solo $69, Group $79/mo (third-party listing; plan data from Jun 2026) | [blog](https://blog.therapynotes.com/revenue-report-updates-scheduling-improvements-and-more), [PricingSaaS](https://pricingsaas.com/companies/therapynotes), [Cortexa comparison](https://www.usecortexa.com/blog/best-analytics-dashboards-therapy-practices) |
| **Jane** | EHR | Client, appointment, billing & sales reports, custom filters, export, Google Analytics integration. Retention tools on Thrive | Balance $59 (20 appts/mo), Practice $79, Thrive $99/mo + practitioner licenses | [Jane pricing](https://jane.app/pricing) |
| **TherapyAppointment** | EHR | Income reports (monthly/quarterly/yearly), operational reports by location/provider, client tracking (lapsed clients, treatment length), dashboards | Solo $10/$39/$59 by session volume; Group $59 + $39 per clinician | [features](https://www.therapyappointment.com/features/data-and-reports), [calculator](https://www.therapyappointment.com/pricing-calculator) |
| **Healthie** | EHR | "Advanced reporting" on Plus; custom reporting on Enterprise. AR aging report exists | Core $19.99, Essentials $49.99, Plus $129.99, Group $149.99+/mo | [Choosing Therapy (Sep 2026 prices)](https://choosingtherapy.com/healthie-pricing), [AR aging](https://help.gethealthie.com/article/1288-ar-aging-report) |
| **Owl Practice** | EHR (Canada) | "Dashboards and Reporting" on Advanced and Professional; Financial Reporting on Group Plus | CA$60 / 80 / 100 per month; Group Plus by quote | [Capterra](https://www.capterra.com/p/160519/OwlPractice/pricing/) |
| **Upheal** | AI notes + EHR | No dedicated practice analytics found | Free; AI Notes $39; EHR $1/session or $99/mo | [Choosing Therapy (Oct 2026)](https://www.choosingtherapy.com/upheal-pricing/) |
| **Blueprint** | AI notes + EHR | Pricing page does not describe practice analytics | $69/seat alongside your EHR; $129/seat all-in-one; $0.99-$1.49/session | [Blueprint pricing](https://blueprint.ai/pricing) |
| **PracticeVital** | Analytics add-on | Retention, utilization, churn, rebooking, no-show/cancel, revenue per session and per clinician, overdue notes. Connects to SimplePractice and 7 other EHRs under a BAA; daily refresh | $249/mo (5-15 clinicians), $399/mo (16-30), Enterprise by quote | [FAQ](https://www.practicevital.com/faqs), [metrics](https://www.practicevital.com/blog/key-metrics-to-track) |
| **Cortexa** | Analytics add-on | Sessions/week, availability and booked %, active/returning clients, inquiry conversion, % of billed revenue collected. SimplePractice, TherapyNotes, TheraNest, Sessions Health | $50/mo analytics; full service from 3% of collections | [Cortexa](https://www.usecortexa.com/) |
| **ilumenIQ** | Analytics add-on | Utilization, cancel/no-show, retention, payer mix, net margin, overhead per session. Reads SimplePractice/TherapyNotes plus accounting and payroll; nightly sync | Not listed (demo) | [ilumenIQ](https://ilumeniq.com/) |
| **Fully Booked Owner Dashboard** | Spreadsheet | Clinician caseloads, sessions, inquiries, retention calculators, session distribution (manual entry) | $97 one-time | [Gumroad](https://johnclarke.gumroad.com/l/ownerdashboard) |
| **Group Practice Dashboard (The Relationship Agency)** | Spreadsheet | Monthly sales, conversions, cancellations/no-shows, therapist utilization; built around exports from Jane and SimplePractice | CA$57 one-time | [store](https://www.therelationshipagency.com/store/p/group-practice-dashboard) |
| **Etsy "Private Practice Bundle"** | Spreadsheet | Caseload/authorizations, no-show fees, balance aging, money ledger, P&L | $39 one-time (1 sale) | [Etsy](https://www.etsy.com/listing/4596202215) |

**What the competitor landscape tells us [inferred]**
- **Every analytics add-on connects to the EHR** (an API or vendor setup, usually under a BAA) and is priced for groups.
- **None of the competitors found works from exported files in the browser.** That makes "no connection, no BAA, nothing uploaded" a real position, especially for solos.
- **Spreadsheet templates show solos will pay a little** for this, but they need manual data entry. Practice Insights would remove that step.

---

## 5. Recommendation: which dashboards to build, and in what order

**Who to build for first:** solo clinicians and small groups on **Starter or Essential**. They have the exports but not the Insights tab. For a solo, upgrading Essential to Plus costs $20/month ([pricing](https://simplepractice.com/pricing/)); that is the price anchor.

**Second audience:** Plus users. The pitch to them is what Plus doesn't do: dollars instead of rates, plain-English explanations, action lists, and forecasts.

1. **Money (build first).** Answers N1 and N2.
   - **What it shows:** gross, net after card fees, insurance write-offs, average take-home per session by service and payer, and month-over-month change, with one plain-English line on why it changed.
   - **Data:** Income and Appointment status reports.
   - **Why first:** it is the most common complaint ("Excel macros", "Stripe's cut"), every plan can export the data, and it is the most visible gap even against Plus, whose financial page shows only cumulative income and average income per completed session ([Insights](https://support.simplepractice.com/hc/en-us/articles/48408206318221-Introducing-the-Insights-tab)).
2. **Attendance (second).** Answers N2.
   - **What it shows:** no-show, late-cancel and cancel rates, an estimate of **dollars lost**, patterns by weekday/time and by client (repeat no-shows), and comparison to the under-10% benchmark.
   - **Data:** the Attendance report, plus fees from Appointment status.
   - **Why second:** the data is simple and clean, and turning rates into dollars is the clearest step beyond SimplePractice Plus. It could ship as part of Money if needed.
3. **Collections (third).** Answers N3.
   - **What it shows:** who owes what and for how long (client aging), unpaid insurance sessions, claims by payer and age bucket, and a ranked "chase these first" list.
   - **Data:** Outstanding balances, Client invoice aging, Unpaid insurance appointments and Outstanding claims reports.
   - **Why third:** the pain is very high for insurance practices and the exports are well structured. It ranks third only because private-pay solos care less **[inferred]**.
4. **Caseload & retention (fourth).** Answers N5, N6 and N8.
   - **What it shows:** active clients, sessions per week against a target the user sets, drop-off after sessions 1-3 and 4-8, a "no next appointment booked" list, and payer mix.
   - **Data:** Attendance and Client details reports.
   - **Why fourth:** SimplePractice Plus already covers part of this, but Starter and Essential users get none of it.
5. **Clinicians (later, for groups).** Answers N7.
   - **What it shows:** revenue, attendance and retention per clinician, revenue per session, and pay as a share of revenue (with pay entered by the user).
   - **Why later:** groups are on Plus and already have a Clinician snapshot, and this space is contested by PracticeVital, Cortexa and ilumenIQ. Build it once solo traction is proven, or if early buyers are mostly groups.

Hold off on forecasting (N4) as its own dashboard. It is often requested, but the exports only show one future appointment per client. Add a simple "if this pattern continues" projection inside Money instead, and label it as an estimate **[inferred]**.

---

## 6. Early notes for NEXT-STEPS.md

**Who would pay most [inferred]**
- **Small group owners (2-10 clinicians) who bill insurance** have the most money at stake and already pay $50-$399/month for analytics ([Cortexa](https://www.usecortexa.com/), [PracticeVital](https://www.practicevital.com/faqs)). But they are on Plus and have competitors.
- **Insurance-billing solos on Essential** are the best first wedge. Their pain (collections, write-offs, net per session) is high, they lack Insights, and the only alternatives are a $20/month upgrade or spreadsheets.
- **Private-pay solos** are the largest but most price-sensitive group. For them, no-show dollars and net after card fees are the hooks.

**Starting price to test**
- **Solo: $12/month** (or $99/year). This stays clearly under the $20/month Essential-to-Plus gap and near spreadsheet-template prices spread over a year. Test against $19/month.
- **Group: $39/month for up to 5 clinicians** (test against $49). This sits just under Cortexa's $50 and far below PracticeVital, which is fair because the product needs exports rather than syncing automatically.
- **Also test a one-time "practice check-up" at about $29.** Clinicians already buy one-time spreadsheet tools ($39-$97), and some may only want a quarterly review.

**One- or two-sentence description (draft)**
> Practice Insights turns the reports you already export from SimplePractice into a plain-English picture of your money, missed sessions and who still owes you. Your files never leave your browser: no account connection, no upload, no new place your client data lives.

**Open questions to validate**
- Run a manual Reddit pass (r/therapists, r/privatepractice) for how often these needs come up and how people word them, since Reddit couldn't be read here.
- Confirm in a Starter/Essential trial which exports are available, and their exact columns (CSV vs XLSX).
- Check whether exporting the Client details report (names, addresses, insurance IDs) worries users even when processing stays local. If it does, the product may need to suggest which columns to leave out.
- Check whether "no BAA needed because nothing leaves the browser" holds up. Get a privacy or legal review before saying so in marketing **[inferred]**.

---

## 7. A second write-up we were given (Dec 13, 2026)

We were given a second summary of clinician analytics needs, titled "SimplePractice: Clinician Data Analytics Needs & Product Opportunities". It was written by an AI assistant from Reddit discussions and cites no links, so we treat it as **unsourced, secondhand material**: useful as a cross-check, not as evidence. Its own research note says Reddit is qualitative and should be checked with real users, and we agree.

**Where it agrees with our research**
- Money visibility comes first: income versus what was actually collected, and what each session nets (our N1, N3).
- No-shows and late cancels, and their trend (N2).
- Retention and where clients drop off (N5).
- How full each clinician's schedule is (N6, N7).
- Outstanding balances and insurance waiting to pay (N3).
- It makes the same caution we do: **retention is not treatment success**. A client who ends after a few sessions may have got what they came for.

**Needs it adds or puts more weight on**
- **Average sessions before a client stops coming.** We built this ("How many sessions clients have before they stop", on the Caseload tab).
- **Retention by clinician**, which group practice managers ask for. We built this on the Clinicians tab, with the same caution, and framed it as something to talk through rather than a score.
- **Revenue by insurance company.** We built "What each insurance company pays" from the Appointment status and Client details exports.
- **Demographic reporting** for grant and annual reports, and for solos curious about who they attract. We built a "Who you serve" tab with practice-level counts only.
- **Claim denials, payment turnaround, referral conversion and inquiry-to-first-appointment.** We did not build these, because the exports we read don't carry the columns (see NEXT-STEPS.md).
- **Diagnoses and outcome measures.** We did not build these: they aren't in these exports and they are the most sensitive data in a practice.
