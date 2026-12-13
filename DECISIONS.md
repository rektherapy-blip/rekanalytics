# Practice Insights: decisions log

Every judgment call made while building Practice Insights, and why. This file is not deployed (see `.vercelignore`).

## Scope and product

- **Name stays "Practice Insights".** Confirmed by Ryan. SimplePractice has its own "Insights" tab on Plus, so the name overlap is listed as an open question.
- **Five tabs: Overview, Money, Attendance, Collections, Caseload, plus Clinicians for groups.** The brief allowed up to five dashboards and the coordinator suggested 3–4. Research ranked lost income from no-shows, take-home per session, unpaid balances and caseload drift highest, so those four became dashboards. Clinicians only appears when the data has two or more clinicians, so solos never see an empty tab.
- **Who we built for first: solo clinicians and small groups on Starter or Essential.** They have the exports but not SimplePractice's Insights tab, which is Plus only ([research](research/what-clinicians-want.md)).
- **Demo data covers a solo practice and a four-clinician group.** Ryan asked for both. Specialties are general adult therapy, couples, child and family, and trauma, which are common among SimplePractice users.
- **Demo names are obviously made up:** "Clinician Ash / Birch / Cedar / Oak" and "Test Client A123". Nothing could be mistaken for a real person.
- **Default settings: $150 per session, 25 sessions a week per clinician, $75 late-cancel fee.** From the coordinator's relay. All three are editable in Settings.

## Calculations

- **Lost income = missed sessions × fee, minus the late-cancel fee you would have charged.** The fee is applied to no-shows and late cancels alike, because most policies treat them the same. It is labeled "Estimate" everywhere.
- **Date ranges count back from the latest appointment in the files, not from today.** An export from last month should still show its own last 90 days instead of an empty screen.
- **Income uses whole months only.** The current partial month is left out of trends so a half-finished December never looks like a drop. Where a partial month appears in a chart, it is muted and labeled "(so far)".
- **A "new client" is one whose first show is at least 28 days after the data starts.** Otherwise everyone in the first month of an export would look new.
- **Drop-off and retention need at least 5 eligible new clients** before we say anything, and "retained" means 4 or more sessions within 12 weeks. Below 5 we say there isn't enough data yet.
- **"Regular clients with nothing booked"**: came at least 3 times in the 90 days before their last visit, haven't been seen in 3 weeks or more, and have no future appointment in the files.
- **Repeat no-shows look at the last 90 days** and need 2 or more missed sessions.
- **The sessions-per-week target is per clinician**, so a four-clinician group's target is four times the setting.
- **Collections are a snapshot as of the export.** The date filter does not change them, and the panel says "Balances as of your export".
- **No time column in the Attendance report**, so the "when sessions get missed" chart is by weekday only. The chart counts missed sessions per weekday so the highlighted bar is always the tallest; the rate is in the text.
- **The 10% benchmark is worded "Many practice coaches aim for under 10%"**, not as a rule, because the sources are coaching blogs.
- **The Overview story picks the strongest finding from each tab first**, so one tab with many findings can't crowd the others out.

- **"Sessions before stopping"** counts completed sessions for clients who started at least 28 days into the data and have had no appointment of any kind for 60 days before the latest appointment, and nothing booked ahead. It needs at least 5 such clients. It is labeled as how long clients stay, not how well therapy went, because many clients end once they've got what they came for. Clients who are still coming aren't counted, so the number leans short in a young practice; the card says so.
- **Retention by clinician** uses the same rule as practice retention (4 or more sessions within 12 weeks, new clients who started in the date range) and shows only clinicians with at least 5 eligible new clients. It never feeds the Overview story, and the card says to treat a gap as a question to talk through, not a score.
- **What each insurance company pays** joins insurance payments in the Appointment status report (the second Paid/Unpaid pair) to the Primary insurance column in Client details. Insurance ID is never read. A payer needs at least 5 paid sessions before we compare it. The demo uses made-up payer names.
- **Clinician utilization against target** already existed (the Fill column and "Room in your schedule"), and so did the client versus insurance split ("Where your money comes from"), so we didn't add duplicates.

## Who you serve (demographics)

- **Counts only, never individual clients.** The tab has no client rows and never shows names, even with Show names on. It reads only Age or Date of birth, Sex, Gender identity, Race, Preferred language and City from the Client demographics report. Contact, relationship status, employment status, street address and ZIP are never read.
- **No diagnoses or outcomes**, ever. They aren't in these exports and are the most sensitive data a practice holds.
- **"Clients served" means a client with at least one completed session in the date range** (and for the chosen clinician, when one is picked). Age is worked out from date of birth as of the latest appointment, falling back to the Age column.
- **Small groups on screen.** Ryan asked us to show real counts for every group, including small ones, because a solo wants to see who they're starting to attract. Groups under 5 clients are marked with "too few to read a trend", and the card explains that small groups are a snapshot.
- **Small groups in the PDF.** The PDF is what gets shared, so groups under 5 show as "fewer than 5" by default. When only one group is that small, the next smallest shows as "not shown", so the small one can't be worked out from the total. This is an open question for Ryan.
- **Fields the export lacks are named, not guessed.** If the report has no Race column, for example, the tab says so. Without the demographics report, the tab still shows clients served by quarter and says which report adds the rest (it's on Essential and Plus).
- **Cities**: top 8, then "Other cities". Demographics never feed the Overview story.

## Reading files

- **Reports are detected by their column headers, not file names.** Clinicians rename files.
- **When headers don't match, we guess from the data.** If one column reads mostly as appointment statuses and another as dates, we suggest Attendance and ask the person to confirm. Otherwise we ask which report it is, or to remove it.
- **Totals rows and blank rows are skipped and counted**, and the count is shown with the reason.
- **Custom Excel reader instead of SheetJS.** The npm `xlsx` package (0.18.5) has known security advisories, and the fixed SheetJS build is only published on cdn.sheetjs.com, which this build environment couldn't reach. Our reader uses the browser's built-in `DecompressionStream` and handles the plain worksheets SimplePractice exports. Swapping in SheetJS 0.20.3 later is an open question.
- **Papa Parse (MIT) reads CSV files**, saved in the repo with its license.
- **File reading is labeled "based on published documentation"** until it has been tested on a real export.

## Privacy engineering

- **Tool pages use a strict Content Security Policy with `connect-src 'none'`**, so the page cannot send anything anywhere even if code tried. Also `Referrer-Policy: no-referrer`, `nosniff`, `Cache-Control: no-store`, and no storage, cookies or service worker.
- **Demo data is shipped as JavaScript (CSV text in a module)**, because `connect-src 'none'` blocks the page from fetching its own sample files.
- **No inline scripts or styles on any new page**, so the policy can stay strict. The FAQ structured data is a JSON data block, which the policy allows.
- **The product and privacy pages self-host the site's fonts** (Bricolage Grotesque and Source Serif 4, OFL licensed) instead of loading Google Fonts, so no new page loads anything from outside rekanalytics.com. The homepage and blog are unchanged and still use Google Fonts and cdnjs.
- **The product page policy allows only formspree.io** for the pilot form.
- **Names are hidden by default** and never appear in the PDF summary, even when Show names is on.

## Site

- **Pilot sign-ups go to the existing Formspree form** (`xreynqnb`) with a hidden `form_type = Practice Insights pilot` field and its own subject line, so they can be filtered from other enquiries. Confirmed by Ryan.
- **The pilot section promises "a short call with our team"** after sign-up. Ryan should confirm he wants to offer that.
- **Homepage changes are links only:** Practice Insights in the nav and footer, Privacy in the footer. The nav now has seven items.
- **The tool page `/practice-insights/app` is unlisted:** noindex header, blocked in robots.txt, and left out of the sitemap and llms.txt. The demo is public.
- **A new `/privacy` page** covers Practice Insights, the forms and hosting. It is dated Dec 13, 2026 and has not been reviewed by a lawyer.

## Testing

- **Test data comes from a Python generator, and the answer keys from a separate Python script** that shares no code with the JavaScript tool, so a bug in one can't hide in the other.
- **Unpaid balances in the generator get less likely as invoices age** (risk × 0.25 after 60 days), because real practices chase old balances. This made the demo totals realistic.
- **Browser tests use Playwright with a bundled Chromium** (`@sparticuz/chromium`), because the standard browser download was blocked here. Everything lives under `tools/`, which is not deployed.
- **axe-core (MPL-2.0) is used only for accessibility tests** in `tools/`. It is never shipped to the site, so the MIT/Apache/BSD rule for shipped libraries still holds.
- **Security headers were tested against a local server that applies `vercel.json`**, because the Vercel preview couldn't be reached from here. Checking the live headers is on Ryan's list.
- **The pilot form was tested against a stand-in for Formspree.** No real submission was sent.
