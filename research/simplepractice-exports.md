# SimplePractice report exports: structure research

Researched 2026-12-13 from public pages only (SimplePractice Help Center, simplepractice.com, third-party migration guides). No account was used, so no real export file was inspected.

**Confidence levels**
- **confirmed**: stated in SimplePractice's own documentation text (help article column lists, status lists). That confirms what the on-screen report shows. It does not prove the exact CSV header string, because no sample export file or readable screenshot was found.
- **likely**: described in documentation or third-party guides but not shown verbatim, or inferred from closely related documentation.
- **guess**: no public evidence. Based on typical behaviour and the UI conventions SimplePractice uses elsewhere.

**Important caveat for the parser.** All column names below come from help-article text describing the on-screen report. The help-center screenshots exist (for example, the Attendance image has alt text `general.simplepractice.attendance.png`), but the image files could not be retrieved. We found no public sample CSV/XLSX. Header strings may differ slightly in the file (case, "Clinician" vs "Clinician Name", extra ID columns, section prefixes). The parser must match headers loosely, as set out in "Header aliases" below.

## Key sources

| Short name | URL |
|---|---|
| Accessing reports | https://support.simplepractice.com/hc/en-us/articles/7796201723789-Accessing-your-reports |
| Exporting reports | https://support.simplepractice.com/hc/en-us/articles/46494400564237-Exporting-your-reports |
| Clients & appointments reports | https://support.simplepractice.com/hc/en-us/articles/13218379819661-Understanding-your-clients-and-appointments-reports |
| Appointment status report | https://support.simplepractice.com/hc/en-us/articles/25260889730957-Navigating-the-Appointment-status-report |
| Billing reports | https://support.simplepractice.com/hc/en-us/articles/13218476777101-Understanding-your-billing-reports |
| Income reports | https://support.simplepractice.com/hc/en-us/articles/13218358379021-Understanding-your-income-reports |
| Income allocation report | https://support.simplepractice.com/hc/en-us/articles/25261326781581-Navigating-the-Income-allocation-report |
| Payroll for group practices | https://support.simplepractice.com/hc/en-us/articles/360006662872-Calculating-payroll-for-group-practices |
| Insurance reports | https://support.simplepractice.com/hc/en-us/articles/13218481394317 |
| Analytics dashboard | https://support.simplepractice.com/hc/en-us/articles/41983181128205-Using-your-Analytics-dashboard |
| Insights tab | https://support.simplepractice.com/hc/en-us/articles/48408206318221-Introducing-the-Insights-tab |
| Attendance rates (Insights) | https://support.simplepractice.com/hc/en-us/articles/48409616574221-Using-the-Attendance-rates-page |
| Caseload health (Insights) | https://support.simplepractice.com/hc/en-us/articles/48408429365517-Using-the-Caseload-health-page |
| Clinician snapshot (Insights) | https://support.simplepractice.com/hc/en-us/articles/49450037336845-Using-the-Clinician-snapshot-page |
| Appointment statuses | https://support.simplepractice.com/hc/en-us/articles/360018410872-Managing-appointment-statuses-and-billing |
| Insurance balances | https://support.simplepractice.com/hc/en-us/articles/34862951147021-Understanding-insurance-balances |
| Plan comparison | https://support.simplepractice.com/hc/en-us/articles/360034957931-Which-subscription-plan-is-right-for-me |
| Plan pricing FAQ | https://support.simplepractice.com/hc/en-us/articles/115005956266 |
| Pricing page | https://simplepractice.com/pricing/ |
| Jane migration guide | https://jane.app/guide/importing-from-simplepractice |

---

## 0. General export facts

| Fact | Confidence | Source |
|---|---|---|
| Reports live at Analytics > Reports. Each report can be downloaded as **CSV or Excel (XLSX)** with buttons labelled "Download CSV" / "Download XLSX", under "Manage report". | confirmed | Accessing reports; Exporting reports; Clinician snapshot |
| There is also an **Analytics > Report exports** tab ("+ New report export" > Report type > File types CSV or XLSX > "Export report"). It supports one-time exports and scheduled exports (daily, weekly, biweekly, monthly, quarterly, yearly). Exports expire at 12 PM on the next business day. Other team members can't see your exports. | confirmed | Exporting reports |
| Export filters: a Date range is available for all reports, a Clinician filter where relevant, and report-specific options. | confirmed | Exporting reports |
| Not exportable through Report exports: Billing documents (PDF only), Annual financial activity report (emailed download), Payouts (export transactions from Billing > Card Transactions instead). | confirmed | Exporting reports |
| Income allocation "Current payments" can only be exported as **CSV** via Report exports. Past pay periods export once, as CSV. | confirmed | Exporting reports; Income allocation |
| Users with only the Supervisor role can't export. Reports seen by anyone other than the Account Owner **exclude restricted clients**. | confirmed | Exporting reports; Accessing reports |
| On screen, `--` means "no information to report" (Income, Client invoice aging, Insurance reports). Exports may contain `--` or blank. | confirmed on screen / guess in the file | Income reports; Billing reports; Insurance reports |
| Credits are shown with a **"CR" suffix** on screen, e.g. "$50 CR" (Appointment status Unpaid, Insurance balance). In Income allocation, client credits show "CR" and appear as negative amounts. | confirmed on screen / guess in the file | Appointment status; Income allocation; Insurance balances |
| Money format in files: probably `$1,250.00` with dollar sign and thousands separator in CSV. XLSX may hold numeric cells. Credits may be `$50.00 CR`, `-$50.00` or `($50.00)`. | **guess** | none found |
| Date format in files: probably US `MM/DD/YYYY` (for example `01/05/2026`). XLSX may use real date cells. Some reports may include a time. | **guess** | none found. SimplePractice is US-centric; no public sample. |
| Title/metadata rows above the header, or a totals row: not documented for most reports. Income allocation has a **totals/summary row at the top of the table** on screen. Exports may carry a report title or date-range line. | confirmed for the Income allocation screen; otherwise guess | Income allocation |
| Group appointments: the Attendance screen collapses them into an expandable "Group appt" row. Appointment status gives **one row per client marked Show**, so the same group appointment repeats. | confirmed | Clients & appointments; Appointment status |

---

## 1. Attendance report (priority 1)

**Location:** Analytics > Reports > Clients & appointments > Attendance. **Plans:** included on all plans. Starter's only report exclusions are Client demographics, Clinician invoicing and Income allocation (Plan comparison). **Formats:** CSV or Excel.

### Columns (in documented order)

| # | Column (as documented) | Notes | Confidence |
|---|---|---|---|
| 1 | `Client` | Client name | confirmed (on screen) |
| 2 | `Clinician Name` | The clinician **assigned to the appointment**, even if the client's primary clinician is different. The docs don't say it is group-only, but solo exports may still carry it. Accept "Clinician" too. | confirmed (on screen) |
| 3 | `Date of service` | Date of the appointment. Format undocumented. | confirmed name / guess format |
| 4 | `Location` | **Only appears if the practice has 2 or more locations.** | confirmed |
| 5 | `Status` | One of the five values below | confirmed |

Source: Clients & appointments reports. The help text says the report shows attendance "by clinician, date, location, and status". You can filter by every column and sort by Clinician Name, Date of service and Location.

### Status values (exact text as documented)
`Show`, `No show`, `Canceled`, `Late canceled`, `Clinician canceled` (confirmed; Clients & appointments reports; Appointment statuses).

- Capitalization differs between articles. One billing section writes "No Show". Match case-insensitively, and accept "No-show", "Cancelled", "Late cancelled", "Late cancel", "Clinician cancelled", "Late Canceled", "Clinician Canceled".
- Billing effect (from the Appointment statuses article): Show, No show and Late canceled are billable. Canceled and Clinician canceled are not.

### Not in the Attendance report (important)
The documentation lists **no time, service code, fee, billing method or payer column**. If the tool needs service code, fee or payer per appointment, use the **Appointment status report** (Show appointments only) or the **Telehealth appointments** report, which has a Service code column for telehealth sessions. Confidence that Attendance lacks these: likely, because the documented list has only 5 columns, but the export could carry extras.

### Group appointments
On screen, a group appointment is a "Group appt" row that expands to each client's status (confirmed). How it flattens in CSV is unknown: possibly one "Group appt" row plus child rows, or one row per client (**guess**). The parser should spot and handle a Client value like "Group appt" or a group name.

---

## 2. Outstanding balances report (priority 2)

**Location:** Analytics > Reports > Billing > Outstanding balances. **Plans:** all plans. **Formats:** CSV or Excel. The report is one row per client.

### Default columns (in documented order)

| # | Column | Notes | Confidence |
|---|---|---|---|
| 1 | `Client` | | confirmed |
| 2 | `Clinician` | **Group practices only** | confirmed |
| 3 | `Location` | Listed in the article's default column list. One fetch of the article omitted it, so it is probably conditional on multiple locations (same as Attendance). | likely |
| 4 | `Services provided` | Not defined. Probably the total fees for services in the date range. | confirmed name / likely meaning |
| 5 | `Uninvoiced` | Fees not yet on an invoice | confirmed name / likely meaning |
| 6 | `Invoiced` | Fees that are invoiced | confirmed name / likely meaning |
| 7 | `Client paid` | | confirmed name |
| 8 | `Client balance` | Clicking it opens the client's Appointment status report | confirmed |

### With the "Show Details" toggle on, these columns are added

`Prev. Total balance`, `Prev. Client balance`, `Client payments`, `Client write off`, `Total balance` (confirmed). Note the abbreviation **"Prev."** with a period.

### With the "Include Insurance" toggle on, these columns are added

`Insurance paid`, `Insurance write off`, `Insurance balance` (confirmed).

- The relative order of the Details and Insurance columns in the file is undocumented (**guess**: Details columns and then Insurance columns, appended after Client balance).
- Filters: Date range; All clinicians (group practices); More > **With Balance** (on by default, so only clients with a client balance are included); Show Details; Include Insurance. **Default exports therefore omit zero-balance clients.** Tell users to turn With Balance off for a full picture.
- Definitions of the columns are **not given** in the documentation. "Prev." columns probably hold the balance carried in from before the date range (**likely**).
- Totals row: not documented (**guess**: possibly a totals row at the bottom, so the parser should detect a row whose Client value is "Total"/"Totals" or blank).
- Source: Billing reports.

### Client invoice aging (the "Client balance aging" report)

Older nav text calls it "Client Balance Aging". The current article calls it **"Client invoice aging"** (confirmed; Accessing reports; Billing reports).

Columns: `Client`, primary clinician (group practices only; exact header unknown, likely `Primary clinician` or `Clinician`), `Current`, `1 - 30 days past due`, `31 - 60 days past due`, `61+ days past due`, `Total balance` (confirmed on screen). `--` means no amount. It covers out-of-pocket client amounts only, by invoice due date.

### Other billing reports (lower priority)
- **Invoices**: invoice date, clinician, client, invoice number, payment status (`Paid or Credit`, `Unpaid`, `Past Due` as filter values), total invoiced (likely, from the image caption; exact headers unknown).
- **Clinician invoicing**: group practices only, Plus only (Plan comparison). Per-clinician appointment fees plus practice invoiced/uninvoiced totals (likely).
- **Outstanding claims** (insurance aging): `Unbilled`, `Total Charges`, `Due 30 Days`, `Due 60 Days`, `Balance Due`, grouped by insurance provider (confirmed; Insurance reports).
- **Unpaid insurance appointments**: includes `Date`, `Clearinghouse Reference`, `Payer Claim number`, `Ins. Paid`, and `Ins. Balance` (credits appear there too) (confirmed partial list; Insurance reports; Insurance balances).

---

## 3. Income, payments and billing reports (priority 3)

### 3a. Income report — recommended for the client vs insurance split on all plans
- **Location:** Analytics > Reports > Income > Income. **Plans:** all plans; only Income allocation is Plus-only (Plan comparison). **Formats:** CSV or Excel.
- **Shape:** "monthly total income": one row per **month** in the date range (confirmed: "monthly total income"; rows per month is likely).
- **Columns:** named in prose as client payments, insurance payments, gross income, credit card fees, net income. Exact headers are not given. Likely headers: a period column (`Month` or `Date`, unknown), `Client payments`, `Insurance payments`, `Gross income`, `Credit card fees` (the dashboard article calls them "processing fees"), `Net income` (likely names / guess exact spelling). `--` means nothing to report.
- Counts payments **whether or not they are allocated** to an invoice or date of service, so its totals can differ from Income allocation (confirmed; Payroll article).
- **Recommendation:** use the Income report for the client vs insurance revenue split, and monthly gross/net. It is the only income report with a documented client/insurance split on Starter and Essential. It has **no per-client or per-clinician rows** (likely). For per-client payment detail on non-Plus plans, the alternatives are the Appointment status report with "Include insurance" (per-appointment client Paid and insurance Paid) or the Billing > Transactions / Billing activity export (columns undocumented).

### 3b. Income allocation report (Plus only)
- **Plans:** Plus only (confirmed; Income allocation; Payroll; Plan comparison). Tabs: **Current payments**, **Insurance payer allocation**, **Past pay periods** (group practices).
- **Summary columns (per clinician):** `Clinician` (likely), `Total client payments`, `Total insurance payments` (only when the Include Insurance toggle is on, in Current payments), `Total allocated`. A **totals row at the top** (confirmed).
- **Details view columns:** `Pay date` (date the payment was received), `Service date`, `Payment source` (`Appointments` or `Products`), `Client`, `Client payments`, `Insurance payments`, `Total allocated` (confirmed).
- Unallocated items appear as "Client payments and credits" and "Insurance payments" and are excluded from totals. Client credits show "CR" / negative (confirmed).
- **Past pay periods:** Pay period date range, Date closed, Total allocated to clinicians, Adjustments. Per clinician: `Clinician`, `Total client payments`, `Total insurance payments`, `Total allocated`, `Adjustments`, `Total pay` (confirmed).
- **Adjustments:** `Adjustment Date`, `Client`, `Payment Type`, `Action` (`Addition`, `Clinician Changed`, `Delete`, `Edit`, `Refund`), `Team Member`, `Total` (confirmed).
- Exports: CSV (Insurance payer allocation also Excel). The closed date/time is in the export file title. Exports include client names, payments, dates of service and links to allocated payments, invoices and claims (confirmed). The exact export column set is not documented.

### 3c. Appointment status report (per-appointment billing; also feeds service code and fee)
- **Only Show appointments** (Canceled, Clinician canceled, Late canceled and No show are excluded). All plans. CSV/Excel. Source: Appointment status report.
- **Appointment section:** `Date of service`, `Client`, `Clinician`, `Service code`, `Rate per unit`, `Units`, `Total fee` (client plus insurance responsibility). `Location` is added with the "Include location" toggle.
- **Client responsibility section:** `Status` (`No charge`, `Uninvoiced`, `Unpaid`, `Paid`, `Overpaid`), `Charge`, `Uninvoiced`, `Paid`, `Unpaid` (credits as "$50 CR").
- **Insurance responsibility section** ("Include insurance" toggle): `Status` (`Unbilled`, `Unpaid`, `Paid`, `Overpaid`), `Charge`, `Paid`, `Write Off`, `Unpaid`, `Details` (link). Filter option "Self-pay" means appointments without insurance.
- **Documentation section** ("Include documentation"): `Progress Note Status` (`No Note`, `Notetaker draft`, `Unlocked`, `Supervision`, `Locked`).
- All of the above is confirmed on screen. **The section headings create duplicate column names** (Status, Charge, Paid, Unpaid each appear twice). In CSV these are probably prefixed or have a two-row header (e.g. a "Client Responsibility" group row) (**guess**). The parser must handle duplicate headers by position and/or a two-row header.
- Group appointments give one row per client marked Show (confirmed).

### 3d. Other income reports
- **Referral income:** referral source and `Total Revenue` (lifetime revenue of clients linked to the source); filtered by the date the client was added (confirmed).
- **Payouts:** `Status`, `Bank/Card`, `Description`, `Initiated`, `Est. Arrival`, `Amount`. **Not exportable** (confirmed).
- **Annual financial activity report:** emailed spreadsheet with client payments, client write-offs, insurance payments, insurance write-offs, card processing fees, dispute fees/refunds, claim processing expense, subscription expense, Stripe expense, and a list of all payments. Account Owner only; the previous 2 years. Headers not documented (Annual financial activity FAQ: https://support.simplepractice.com/hc/en-us/articles/39077583532301-Annual-financial-activity-report-FAQs).

---

## 4. Client details report (priority 4)

**Location:** Analytics > Reports > Clients & appointments > Client details. **Plans:** all plans. **Formats:** CSV or Excel.

| # | Column | Notes | Confidence |
|---|---|---|---|
| 1 | `Client` | Name | confirmed |
| 2 | `Client type` | `Adult`, `Minor`, `Couple` | confirmed |
| 3 | `Date added` | Date the profile was added, which serves as the **client created date** | confirmed |
| 4 | `Primary clinician` | **Group practices only** | confirmed |
| 5 | `Last appointment` | Date | confirmed |
| 6 | `Next appointment` | Date | confirmed |
| 7 | `Address` | | confirmed |
| 8 | `City` | | confirmed |
| 9 | `State` | | confirmed |
| 10 | `ZIP` | | confirmed |
| 11 | `Phone number` | | confirmed |
| 12 | `Email` | | confirmed |
| 13 | `Primary insurance` | | confirmed |
| 14 | `Insurance ID` | One fetch described it as the "Member ID" for that payer, so the header could be "Member ID". | likely |
| 15 | `Status` | `Active`, `Inactive`, `Prospective`, `Archived` | confirmed |
| + | `Contact name`, `Contact phone number`, `Contact email` | Only with "Include contacts" on, for a minor's first contact | confirmed |

- Filters: Client type; Next appointment (Appointment scheduled / No appointment scheduled); Primary insurance; Client status. **The report may show only Active clients by default.** Tell users to select all statuses before exporting (confirmed; Jane's guide also says to include Active, Inactive and Prospective).
- Source: Clients & appointments reports.

### Client demographics (Essential and Plus only)
`Client`, `Contact`, `Age`, `Date of Birth`, `Sex`, `Gender Identity`, `Race`, `Relationship Status`, `Employment Status`, `Preferred Language`, `City`, `ZIP` (confirmed). No filters.

---

## 5. Other appointment reports (priority 5)

- **Telehealth appointments:** `Date of service`, `Client`, `Clinician`, `Status`, `Service code`, `Scheduled start time`, `Scheduled end time`, `Scheduled duration`, `Clinician joined at`, `Actual start time`, `Actual end time`, `Actual duration` (confirmed). This is the only documented report with appointment **times**, and it covers telehealth sessions only. SimplePractice calls it an operational reference, not a billing record.
- **Appointment reminders:** last 30 days; types Text/SMS and Voice; statuses Sent, Undelivered, Rejected, Completed, Busy, No Answer, Failed (confirmed).
- **Sent emails:** last 30 days; statuses Deferred, Delivered, Dropped, Bounced, Invalid (confirmed).
- **Insurance:** Filed claims, Payment Reports (ERAs: `Date Received`, `Clearinghouse Reference`, `Payer Claim number`, `Payment Reference`), Insurance status checks (`Status` = "Success") (confirmed partial; Insurance reports).
- **Session notes:** no dedicated report. Note status is in Appointment status with "Include documentation" (confirmed).

---

## 6. Analytics dashboard, Practice pulse and Insights

### Plans and access
- **Practice pulse and the Insights tab: Plus only**, for the Account Owner and practice managers (confirmed; Insights tab; Analytics dashboard; Plan comparison).
- Dashboard snapshots: Plus gets all snapshots and reports. Essential gets all snapshots and all reports except Clinician invoicing and Income allocation. Starter gets only the Income snapshot, and all reports except Client demographics, Clinician invoicing and Income allocation (confirmed; Plan comparison).
- Insights tables export via "Export" to CSV or Excel. Clinician snapshot uses "Manage report > Export > Download CSV / Download XLSX" (confirmed).

### Practice pulse metrics (timeframe in brackets)
Average weekly completed sessions (quarter), Shows (month), Total sessions (month), Overall cancellation and no show rate (month), No show and late canceled rate, Canceled rate, Clinician canceled rate, Late canceled rate, No show rate (all monthly), Retention rate (year), Active clients (current), Income (month), Average income per completed session (quarter), On-time note completion rate (month), Average time to complete notes (month). Values refresh daily, 1 to 9 AM local time (confirmed; Analytics dashboard).

### SimplePractice's own definitions

| Metric | Definition | Confidence | Source |
|---|---|---|---|
| No show rate | "The percentage of No show sessions out of all sessions scheduled for the time period" | confirmed | Attendance rates |
| Late canceled rate / Canceled rate / Clinician canceled rate | Same pattern: that status ÷ all sessions scheduled in the period | confirmed | Attendance rates |
| Overall cancellation & no show rate | (No show + Late canceled + Canceled + Clinician canceled) ÷ all sessions scheduled in the period | confirmed | Attendance rates |
| No show & late canceled rate | (No show + Late canceled) ÷ all scheduled sessions | likely (no formula given) | Insights tab; Attendance rates |
| Denominator details | All statuses count. Deleted sessions are excluded. A session counts on its scheduled date. A cancellation/no-show *service code* counts as missed only if the session also has a missed status. **Group:** each individual's missed status counts, so a Show group with one Canceled member counts as 1 Show + 1 Canceled = 2 total sessions. All-Show counts as 1 session. | confirmed | Attendance rates |
| "Completed session" | A session with **Show** status | confirmed | Caseload health |
| Retention rate | Eligible clients who reach N completed sessions (N configurable, 1 to 8; "8" means 8 or more) ÷ eligible clients. Start = the client's first completed session with a service code mapped to "Client retention". Clients who started after an exclusion cutoff (0 to 20 weeks) are excluded. Cohorts by quarter or year ("Clients who started"). Credited to the clinician of the first session. **Default N not documented.** | confirmed (default unknown) | Caseload health |
| Active clients | Count of client profiles with status **Active** | confirmed | Insights tab; Caseload health |
| Average weekly completed sessions | "Average number of sessions your practice completes each week" (Show sessions); quarter/year timeframes only. Exact formula not documented. | likely | Insights tab; Clinician snapshot |
| Average income per completed session | "Average income recorded for each completed session" (probably income recorded ÷ Show sessions). Formula page could not be read. | likely | Insights tab |
| Income (dashboard) | Total revenue in the range, client plus insurance payments. Links to the Income report (gross, processing fees, net). | confirmed | Analytics dashboard |
| Attendance rate | **No metric of that name.** The tool's version would be Show ÷ all scheduled, i.e. 1 − overall cancellation & no show rate. | confirmed absence / derived | Insights tab |

Insights metrics only count sessions whose service codes are mapped in "What mappings shape this number" (confirmed; Insights tab).

---

## 7. Plans and prices

| Plan | Standard monthly price | Report and analytics notes | Source |
|---|---|---|---|
| Starter | **$49/month** | Income snapshot only. All reports except Client demographics, Clinician invoicing, Income allocation. No Practice pulse or Insights. | Pricing FAQ; Plan comparison; Pricing page |
| Essential | **$79/month** | All snapshots. All reports except Clinician invoicing and Income allocation. No Practice pulse or Insights. | same |
| Plus | **$99/month**, plus **$74 per additional practitioner** | All snapshots and reports, Practice pulse, Insights ("Advanced analytics capabilities") | same |

The pricing page also showed a promotional "…50 /month for 3 months" offer next to each plan (the exact wording was garbled in the fetch, so treat it as a temporary promotion). The Care Aide add-on is $59/month after a 30-day trial. No annual prices were shown. Insurance pricing is changing: https://support.simplepractice.com/hc/en-us/articles/48468642804237-What-s-changing-with-insurance-pricing (not read in detail).

---

## 8. Header aliases (match case-insensitively; trim whitespace; collapse internal spaces; ignore punctuation such as `.`, `:`, `#`, `*`; drop a leading BOM)

| Concept | Aliases |
|---|---|
| client | `Client`, `Client Name`, `Client name`, `Name`, `Patient`, `Patient Name`, `Client Full Name`, `First Name` + `Last Name` (combine) |
| clinician | `Clinician`, `Clinician Name`, `Primary clinician`, `Primary Clinician`, `Provider`, `Rendering Provider`, `Rendering provider`, `Therapist`, `Practitioner`, `Team Member`, `Staff` |
| date of service | `Date of service`, `Date of Service`, `DOS`, `Service date`, `Service Date`, `Appointment date`, `Appointment Date`, `Date`, `Session date`, `Start date` |
| time | `Time`, `Start time`, `Start Time`, `Scheduled start time`, `Actual start time`, `Appointment time`, `Appointment Time`, `Session time`; also parse a time out of a combined date/time value |
| status (appointment) | `Status`, `Appointment status`, `Appointment Status`, `Attendance`, `Attendance status`. Values: `Show`, `No show`/`No Show`/`No-show`, `Canceled`/`Cancelled`, `Late canceled`/`Late Canceled`/`Late cancelled`/`Late cancel`, `Clinician canceled`/`Clinician Canceled`/`Clinician cancelled` |
| service code | `Service code`, `Service Code`, `Service codes`, `CPT`, `CPT code`, `CPT Code`, `Code`, `Billing code`, `Billing Code`, `Service`, `Procedure code` |
| fee / rate | `Total fee`, `Total Fee`, `Fee`, `Rate`, `Rate per unit`, `Rate per Unit`, `Charge`, `Amount`, `Appointment fee`, `Services provided` (Outstanding balances total) |
| units | `Units`, `Unit` |
| uninvoiced | `Uninvoiced`, `Un-invoiced`, `Not invoiced`, `Uninvoiced amount` |
| invoiced | `Invoiced`, `Invoiced amount`, `Total invoiced` |
| client paid | `Client paid`, `Client Paid`, `Client payments`, `Client Payments`, `Total client payments`, `Paid` (in the Client responsibility section) |
| client balance | `Client balance`, `Client Balance`, `Balance`, `Unpaid` (in the Client responsibility section), `Total balance` (aging), `Prev. Client balance` (opening, keep separate) |
| total balance | `Total balance`, `Total Balance`, `Prev. Total balance` (opening, keep separate) |
| client write-off | `Client write off`, `Client write-off`, `Client Write Off`, `Client write-offs` |
| insurance paid | `Insurance paid`, `Insurance Paid`, `Ins. Paid`, `Ins Paid`, `Insurance payments`, `Insurance Payments`, `Total insurance payments`, `Paid` (in the Insurance responsibility section) |
| insurance balance | `Insurance balance`, `Ins. Balance`, `Ins Balance`, `Balance Due`, `Unpaid` (in the Insurance responsibility section) |
| insurance write-off | `Insurance write off`, `Insurance write-off`, `Write Off`, `Insurance write-offs` |
| payment amount | `Amount`, `Payment`, `Payment amount`, `Payment Amount`, `Total allocated`, `Total`, `Client payments`, `Insurance payments`, `Gross income`, `Net income` |
| payment date | `Pay date`, `Pay Date`, `Payment date`, `Payment Date`, `Date received`, `Date Received`, `Date paid`, `Date`, `Initiated`, `Month` (Income report period) |
| payer type | `Payment source`, `Payment Source`, `Payment type`, `Payment Type`, `Payer`, `Payer type`, `Billing method`, `Billing type`, `Source`; also infer it from separate Client/Insurance amount columns. Values: `Client`, `Insurance`, `Self-pay`, `Self pay`, `Appointments`, `Products` |
| processing fees | `Credit card fees`, `Processing fees`, `Card fees`, `Fees`, `Stripe fees` |
| client status | `Status`, `Client status`, `Client Status`, `Active` (Yes/No in the import template). Values: `Active`, `Inactive`, `Prospective`, `Archived` |
| client created date | `Date added`, `Date Added`, `Created`, `Created at`, `Created date`, `Date created`, `Client since`, `Added` |
| client type | `Client type`, `Client Type`, `Type` (values `Adult`, `Minor`, `Couple`) |
| location | `Location`, `Office`, `Place of service`, `POS` |
| last/next appointment | `Last appointment`, `Next appointment`, `Last appt`, `Next appt` |

Disambiguation rule: `Status`, `Paid`, `Unpaid`, `Charge` and `Date` are ambiguous. Resolve them by which report you detect (from the full header set) and by position within the Appointment status sections.

**Report fingerprints (for auto-detecting the report type):**
- Attendance: has `Status` and `Date of service`, status values in the five-status set, and no `Uninvoiced`/`Total fee`.
- Outstanding balances: `Uninvoiced` + `Invoiced` + `Client balance`.
- Appointment status: `Service code` + `Rate per unit`/`Units` + `Total fee`.
- Client details: `Client type` + `Date added`.
- Income: `Gross income`/`Net income`.
- Income allocation: `Total allocated`.
- Client invoice aging: `Current` + `61+ days past due`.

---

## 9. Gaps and design advice

### Could not be confirmed
1. **Exact header strings in the files.** No sample CSV/XLSX or readable screenshot was found (image downloads failed and the help center blocks direct downloads). All headers are from on-screen documentation.
2. **Date format** (MM/DD/YYYY vs "Jan 5, 2026" vs ISO). Undocumented. XLSX may contain real date cells (Excel serial numbers once parsed).
3. **Money format**: `$`, thousands separators, how negatives and credits look in files (`CR` suffix, minus sign, parentheses), and whether XLSX cells are numbers or text.
4. **Title rows, date-range lines, totals rows.** Only Income allocation's on-screen top summary row is documented.
5. **Attendance CSV extras**: whether the export adds time, service code, client ID, or a Clinician column for solo practices. How group appointments flatten.
6. **Income report** exact headers and period column (month label format, e.g. "January 2026" vs "01/2026").
7. **Appointment status duplicate headers**: how the section groupings (Client responsibility / Insurance responsibility) appear in CSV.
8. **Client name format** ("First Last" vs "Last, First"; couples). Unknown. A comma inside a name means CSV fields will be quoted.
9. Definitions of Outstanding balances columns ("Services provided", "Prev." columns) and whether they cover the date range or all time.
10. Default retention N; Average income per completed session and Average weekly completed sessions formulas (the Financial performance and Session volume articles could not be fetched).
11. Encoding: UTF-8, with or without a BOM. Unknown.

### Design advice
- **Detect, don't assume.** Scan the first ~10 rows for the header row: the first row where 2 or more cells match known aliases. Skip title/metadata rows above it. Drop trailing rows whose first cell is `Total`/`Totals`/`Grand total` or that are blank or mostly `--`.
- **Money parser:** strip `$`, `,` and spaces. Treat `(x)`, `-x`, `-$x` and `x CR` as negative (CR = credit to the client). Treat `--`, `—`, `-`, empty, `N/A` and `$0.00` carefully: `--` means "no data", parsed as 0 for sums but noted as missing.
- **Date parser:** accept `MM/DD/YYYY`, `M/D/YYYY`, `MM/DD/YY`, `YYYY-MM-DD`, `Mon D, YYYY`, `Month D, YYYY`, and Excel serial numbers (XLSX). Optionally accept date plus time (`01/05/2026 10:00 AM`). Default to US order. Flag ambiguous dates if a file has any day value over 12 in the first position.
- **Status normaliser:** lower-case, trim, map `cancelled` to `canceled`, strip hyphens. Keep "Clinician canceled" separate. SimplePractice's own overall rate includes it, but practices often exclude it from client no-show/cancel metrics. Offer both, and label the SimplePractice-compatible one.
- **Replicate SimplePractice's definitions** so users see matching numbers: rate = status count ÷ all scheduled sessions (all five statuses) in the period by date of service. Also explain that Insights counts only service codes mapped in Insights, so numbers may differ slightly.
- **Retention:** let users pick N (default to something like 4 sessions and say so; SimplePractice's default is unknown). Define start as the first Show session. Build cohorts by quarter.
- **Combine reports:** Attendance (all statuses, no money) plus Appointment status (Show-only, with service code and fee and client/insurance paid) plus Outstanding balances (per-client AR snapshot) plus Income (monthly client vs insurance cash) plus Client details (status and Date added). Join on client name, plus date of service and clinician where both have them. There is no shared ID column documented, so warn about duplicate names.
- **Tell users how to export** for a complete dataset: set the Date range wide; Attendance with all filters at "All"; Client details with all statuses selected; Outstanding balances with **With Balance off** and Include Insurance on (and Show Details on if wanted); Appointment status with Include insurance (and Include location) on. The Account Owner should export, because other roles' exports silently exclude restricted clients.
- **Location / Clinician columns are conditional.** Never require them.
- Treat Plus-only exports (Income allocation, Insights tables) as optional extras, not core inputs.
- Ask early users for one real anonymised export of each report to verify everything marked guess above, before locking the parser.
