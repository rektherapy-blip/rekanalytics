# Browser test results

Run 2026-12-13T03:51:20.930Z with Chromium (headless) against a local server that applies vercel.json.

**51 of 51 passed.**

## Security headers (local copy of vercel.json)

- ✅ /practice-insights/demo has a strict CSP, no-referrer and nosniff
  - default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'none'; worker-src 'none'; manifest-src 'none'; frame-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'
- ✅ /practice-insights/app has a strict CSP, no-referrer and nosniff
  - default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'none'; worker-src 'none'; manifest-src 'none'; frame-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'
- ✅ /practice-insights/app.html has a strict CSP, no-referrer and nosniff
  - default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'none'; worker-src 'none'; manifest-src 'none'; frame-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'
- ✅ product page CSP allows only this site and the form service
  - default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; connect-src https://formspree.io; form-action https://formspree.io; object-src 'none'; base-uri 'none'; frame-ancestors 'none'

## Search engines

- ✅ robots.txt blocks the tool and the sitemap leaves it out

## Deploy

- ✅ .vercelignore keeps tests, test data and research off the live site

## Site pages

- ✅ product page loads without console errors (desktop)
- ✅ privacy page loads without console errors (desktop)
- ✅ home page loads without console errors (desktop)
- ✅ product page loads without console errors (phone)
- ✅ privacy page loads without console errors (phone)
- ✅ home page loads without console errors (phone)

## Pilot form

- ✅ sends first name, email, size, plan, consent and the pilot marker to the existing form service, then thanks
  - checked with a stand-in for the form service; the real Formspree endpoint was not contacted

## Demo

- ✅ solo demo (desktop): loads with sample data and a 3-item story
- ✅ group demo (desktop): loads with sample data and a 3-item story
- ✅ solo demo (phone): loads with sample data and a 3-item story
- ✅ group demo (phone): loads with sample data and a 3-item story
- ✅ switching between the solo and group samples works
  - solo 1 clinician, group 4 clinicians

## Filters

- ✅ date ranges, clinician filter, settings and Show names all change the dashboard (group demo)
  - lost income at 90 days: $11,625 all clinicians, $3,375 for Clinician Birch, $19,375 at a $200 fee

## PDF summary

- ✅ one page, practice-level numbers only, no client names even with names shown
  - 1 page, 226 KB

## Who you serve

- ✅ counts only, small groups marked on screen, PDF shows "fewer than 5" (solo and group demo)
  - solo: 83 clients served, 11 small groups marked on screen and shown as "fewer than 5" in a 1-page PDF; group: 306 clients served, 1 small group marked on screen and shown as "fewer than 5" in a 1-page PDF

## Keyboard

- ✅ tabs, controls and story links work from the keyboard
  - story link opened Caseload; focused card outline: solid

## Accessibility

- ✅ product page: no serious or critical issues (axe, WCAG 2.1 AA)
  - no issues found
- ✅ privacy page: no serious or critical issues (axe, WCAG 2.1 AA)
  - no issues found
- ✅ tool start screen: no serious or critical issues (axe, WCAG 2.1 AA)
  - no issues found
- ✅ product, privacy and tool start pages (axe)
- ✅ demo Overview tab: no serious or critical issues (axe, WCAG 2.1 AA)
  - no issues found
- ✅ demo Money tab: no serious or critical issues (axe, WCAG 2.1 AA)
  - no issues found
- ✅ demo Attendance tab: no serious or critical issues (axe, WCAG 2.1 AA)
  - no issues found
- ✅ demo Collections tab: no serious or critical issues (axe, WCAG 2.1 AA)
  - no issues found
- ✅ demo Caseload tab: no serious or critical issues (axe, WCAG 2.1 AA)
  - no issues found
- ✅ demo Who you serve tab: no serious or critical issues (axe, WCAG 2.1 AA)
  - no issues found
- ✅ demo Clinicians tab: no serious or critical issues (axe, WCAG 2.1 AA)
  - no issues found
- ✅ demo dashboards (axe on every tab)

## Tool

- ✅ start screen explains which reports to export (desktop and phone)
- ✅ phone: dashboard from test files fits the screen

## Test files in the browser

- ✅ solo-12-months (.csv) builds a dashboard that matches the answer key
  - 6 numbers match; read in 0.15 s
- ✅ solo-12-months (.xlsx) builds a dashboard that matches the answer key
  - 6 numbers match; read in 0.15 s
- ✅ group-6-clinicians (.csv) builds a dashboard that matches the answer key
  - 6 numbers match; read in 0.35 s
- ✅ group-6-clinicians (.xlsx) builds a dashboard that matches the answer key
  - 6 numbers match; read in 0.39 s
- ✅ new-practice-2-months (.csv) builds a dashboard that matches the answer key
  - 6 numbers match; read in 0.08 s
- ✅ new-practice-2-months (.xlsx) builds a dashboard that matches the answer key
  - 6 numbers match; read in 0.09 s
- ✅ messy-export (.csv) builds a dashboard that matches the answer key
  - 5 numbers match; read in 0.09 s
- ✅ demo-solo (.csv) builds a dashboard that matches the answer key
  - 6 numbers match; read in 0.13 s
- ✅ demo-group (.csv) builds a dashboard that matches the answer key
  - 6 numbers match; read in 0.29 s

## Messy files

- ✅ skipped rows are counted and explained
  - attendance.csv Attendance report, 776 rows read Skipped: 9 blank rows, 1 totals row. outstanding-balances.csv Outstanding balances report, 72 rows read Skipped: 2 blank rows, 1 totals row.

## Bad files

- ✅ each bad file gets a plain message and nothing breaks
  - empty.csv This file is empty. Try exporting the report again. Remove || headers-only.csv This Attendance report has column names but no rows. Check the date range and filters, then export agai || not-simplepractice.csv This doesn't look like one of the SimplePractice reports we read. If it is one, choose which. If  || picture-renamed.csv This file is a picture or PDF, not a spreadsheet. In SimplePractice, use Download CSV or Download XL || wrong-report-invoices.csv This doesn't look like one of the SimplePractice reports we read. If it is one, choose which. 

## Column matching

- ✅ unknown column names: confirm the report, pick each column by name, then the dashboard opens
  - asked: Which column holds the client name? / Which column holds the appointment date? / Which column holds the appointment status?

## Speed

- ✅ 50,000 appointment rows: read, calculated and drawn in under 3 seconds
  - 50,001 rows: 0.73 s from choosing the file to the dashboard (0.45 s reading); changing the date range took 256 ms

## Privacy

- ✅ no network requests after the tool loads, nothing stored, Clear data empties the page
  - 15 requests, all to this site and all during page load; 0 after; storage, cookies, IndexedDB, caches and service workers all empty; a test request from the page was blocked by its security settings

## Data

- ✅ only synthetic data in the repo: every client name in the test files is a "Test Client" code
  - 80,182 client cells checked

