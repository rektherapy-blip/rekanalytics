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
