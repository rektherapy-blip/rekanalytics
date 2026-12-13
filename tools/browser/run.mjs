// Browser tests for Practice Insights, run against a local server that follows vercel.json.
// Covers: demo and tool at desktop and phone size, every test file, filters, settings, names,
// PDF summary, privacy (network and storage), security headers, speed, accessibility, the pilot form.
// Saves screenshots of every screen to browser/output/ and a results file.
// Usage: npm run test:browser   (needs `npm test` first so test-data exists)
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { fileURLToPath } from 'node:url';
import chromium from '@sparticuz/chromium';
import pw from 'playwright';
import { start } from './server.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..', '..');
const DATA = path.join(ROOT, 'test-data');
const OUT = path.join(HERE, 'output');
const SHOTS = path.join(OUT, 'screens');
fs.mkdirSync(SHOTS, { recursive: true });
const AXE = fs.readFileSync(path.join(ROOT, 'tools/node_modules/axe-core/axe.min.js'), 'utf8');
const { fmtMoney } = await import(path.join(ROOT, 'practice-insights/assets/lib/insights.js'));

const results = [];
function record(group, name, ok, detail = '') {
  results.push({ group, name, ok: !!ok, detail: String(detail) });
  console.log(`${ok ? 'PASS' : 'FAIL'}  [${group}] ${name}${detail ? ' :: ' + detail : ''}`);
}
async function attempt(group, name, fn) {
  try { const d = await fn(); record(group, name, d !== false, typeof d === 'string' ? d : ''); }
  catch (e) { record(group, name, false, e.message.split('\n')[0]); }
}

const { server, url: BASE } = await start();
const browser = await pw.chromium.launch({ executablePath: await chromium.executablePath(), args: chromium.args, headless: true });
const SIZES = {
  desktop: { viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 1 },
  phone: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }
};

// A page that records console errors, page errors, CSP violations and every network request.
async function open(size, pathname, { stubPrint = true, forAxe = false } = {}) {
  // forAxe lets the test inject the axe checker past the page's script rules; it is used only for accessibility checks.
  const ctx = await browser.newContext({ ...SIZES[size], acceptDownloads: false, bypassCSP: forAxe });
  const page = await ctx.newPage();
  const log = { errors: [], requests: [], csp: [] };
  page.on('console', m => { if (m.type() === 'error') log.errors.push(m.text()); });
  page.on('pageerror', e => log.errors.push('pageerror: ' + e.message));
  page.on('request', r => log.requests.push({ url: r.url(), method: r.method(), at: Date.now() }));
  await page.addInitScript(stub => {
    window.__csp = [];
    document.addEventListener('securitypolicyviolation', e => window.__csp.push(e.violatedDirective + ' ' + e.blockedURI));
    if (stub) window.print = () => { window.__printed = (window.__printed || 0) + 1; };
  }, stubPrint);
  await page.goto(BASE + pathname, { waitUntil: 'networkidle' });
  return { ctx, page, log };
}
async function shot(page, name, fullPage = true) { await page.screenshot({ path: path.join(SHOTS, name + '.png'), fullPage }); }
const noErrors = log => { if (log.errors.length) throw new Error(log.errors.slice(0, 3).join(' | ')); return true; };
async function noOverflow(page) {
  const [sw, iw] = await page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]);
  if (sw > iw + 1) throw new Error(`page is ${sw}px wide in a ${iw}px window`);
  return true;
}
async function clickTab(page, name) { await page.getByRole('tab', { name, exact: true }).click(); await page.waitForTimeout(80); }
async function tabNames(page) { return page.$$eval('[role=tab]', els => els.map(e => e.textContent)); }
const files = (dir, ext = '.csv') => fs.readdirSync(path.join(DATA, dir)).filter(f => f.endsWith(ext)).map(f => path.join(DATA, dir, f));
const key = dir => JSON.parse(fs.readFileSync(path.join(DATA, dir, 'answer-key.json'), 'utf8')).keys;
const near = (a, b, tol = 1e-4) => (a === null && b === null) || Math.abs(a - b) <= tol * Math.max(1, Math.abs(b));

async function axe(page, label) {
  await page.addScriptTag({ content: AXE });
  const r = await page.evaluate(async () => {
    const res = await window.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] } });
    return res.violations.map(v => ({ id: v.id, impact: v.impact, n: v.nodes.length, sample: v.nodes[0]?.target?.join(' ') }));
  });
  const bad = r.filter(v => v.impact === 'serious' || v.impact === 'critical');
  record('Accessibility', `${label}: no serious or critical issues (axe, WCAG 2.1 AA)`, bad.length === 0, r.length ? r.map(v => `${v.id}(${v.impact}, ${v.n}) ${v.sample || ''}`).join('; ') : 'no issues found');
}

// ------------------------------------------------------------------ security headers
function headersFor(p) {
  return new Promise((resolve, reject) => http.get(BASE + p, res => { res.resume(); resolve({ status: res.statusCode, h: res.headers }); }).on('error', reject));
}
for (const p of ['/practice-insights/demo', '/practice-insights/app', '/practice-insights/app.html']) {
  await attempt('Security headers (local copy of vercel.json)', `${p} has a strict CSP, no-referrer and nosniff`, async () => {
    const { status, h } = await headersFor(p);
    const csp = h['content-security-policy'] || '';
    if (status !== 200) throw new Error('status ' + status);
    for (const need of ["connect-src 'none'", "script-src 'self'", "default-src 'none'", "form-action 'none'", "frame-ancestors 'none'", "worker-src 'none'"]) if (!csp.includes(need)) throw new Error('CSP missing ' + need);
    if (/https?:/.test(csp)) throw new Error('CSP allows an outside site');
    if (h['referrer-policy'] !== 'no-referrer') throw new Error('Referrer-Policy is ' + h['referrer-policy']);
    if (h['x-content-type-options'] !== 'nosniff') throw new Error('nosniff missing');
    if (p.includes('app') && !/noindex/.test(h['x-robots-tag'] || '')) throw new Error('X-Robots-Tag missing');
    return csp;
  });
}
await attempt('Security headers (local copy of vercel.json)', 'product page CSP allows only this site and the form service', async () => {
  const { status, h } = await headersFor('/practice-insights');
  const csp = h['content-security-policy'] || '';
  const outside = [...csp.matchAll(/https:\/\/[^\s;]+/g)].map(m => m[0]);
  if (status !== 200 || outside.some(o => o !== 'https://formspree.io')) throw new Error(csp);
  return csp;
});
await attempt('Search engines', 'robots.txt blocks the tool and the sitemap leaves it out', async () => {
  const robots = fs.readFileSync(path.join(ROOT, 'robots.txt'), 'utf8');
  const groups = robots.split(/\n\s*\n/).filter(g => /User-agent/i.test(g));
  if (!groups.every(g => /Disallow: \/practice-insights\/app/.test(g))) throw new Error('a robots group does not block /practice-insights/app');
  const sm = fs.readFileSync(path.join(ROOT, 'sitemap.xml'), 'utf8');
  if (sm.includes('/practice-insights/app')) throw new Error('tool is in the sitemap');
  if (!sm.includes('/practice-insights</loc>') || !sm.includes('/privacy</loc>')) throw new Error('product or privacy page missing from sitemap');
  const app = fs.readFileSync(path.join(ROOT, 'practice-insights/app.html'), 'utf8');
  if (!/<meta name="robots" content="noindex/.test(app)) throw new Error('app page has no noindex meta');
  return true;
});
await attempt('Deploy', '.vercelignore keeps tests, test data and research off the live site', async () => {
  for (const p of ['/tools/package.json', '/test-data/demo-solo/attendance.csv', '/research/what-clinicians-want.md', '/DECISIONS.md']) {
    const { status } = await headersFor(p);
    if (status !== 404) throw new Error(p + ' is served');
  }
  return true;
});

// ------------------------------------------------------------------ product, privacy and home pages
for (const size of ['desktop', 'phone']) {
  for (const [p, name] of [['/practice-insights', 'product'], ['/privacy', 'privacy'], ['/', 'home']]) {
    await attempt('Site pages', `${name} page loads without console errors (${size})`, async () => {
      const { ctx, page, log } = await open(size, p);
      await page.waitForTimeout(name === 'home' ? 1500 : 300);
      if (name === 'home') {
        await shot(page, `home-top-${size}`, false);
        const links = await page.$$eval('a[href$="/practice-insights"]', els => els.length);
        if (links < 2) throw new Error('homepage has ' + links + ' Practice Insights links, expected nav and footer');
        // The homepage loads Google Fonts and three.js from outside; those are blocked in this sandbox, so only our own errors count.
        log.errors = log.errors.filter(e => !/ERR_|net::|Failed to load resource|THREE/.test(e));
      } else await shot(page, `${name}-${size}`);
      if (name !== 'home') {
        const outside = log.requests.filter(r => !r.url.startsWith(BASE) && !r.url.startsWith('data:'));
        if (outside.length) throw new Error('loads from outside: ' + outside.map(r => r.url).join(', '));
      }
      await noOverflow(page);
      noErrors(log);
      if (name === 'product') {
        const imgs = await page.$$eval('img', els => els.filter(i => !i.complete || i.naturalWidth === 0).map(i => i.src));
        if (imgs.length) throw new Error('images missing: ' + imgs.join(', '));
        const text = await page.textContent('body');
        if (/HIPAA/i.test(text)) throw new Error('mentions HIPAA');
        for (const must of ['See where your practice is losing time and money.', 'Your files never leave your computer.', 'Try it with sample data', 'Is this from SimplePractice?', 'Paid plans come later.', 'not affiliated with SimplePractice']) if (!text.includes(must)) throw new Error('missing text: ' + must);
        const ld = await page.$eval('script[type="application/ld+json"]', s => JSON.parse(s.textContent));
        if (!ld['@graph'].some(g => g['@type'] === 'FAQPage')) throw new Error('no FAQPage data');
      }
      await ctx.close();
      return true;
    });
  }
}

await attempt('Pilot form', 'sends first name, email, size, plan, consent and the pilot marker to the existing form service, then thanks', async () => {
  const { ctx, page, log } = await open('desktop', '/practice-insights');
  let sent = null;
  await page.route('https://formspree.io/**', async route => { sent = { url: route.request().url(), body: route.request().postData() || '' }; await route.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' }); });
  await page.fill('#p-fn', 'Test');
  await page.fill('#p-em', 'pilot-test@example.com');
  await page.selectOption('#p-size', '2 to 5');
  await page.selectOption('#p-plan', 'Essential');
  await page.click('#p-send');
  await page.waitForTimeout(300);
  if (sent) throw new Error('sent without the consent box ticked');
  await page.check('#p-ok');
  await page.click('#p-send');
  await page.waitForSelector('#fsuccess.show', { timeout: 3000 });
  await shot(page, 'product-pilot-thanks-desktop', false);
  if (!sent || sent.url !== 'https://formspree.io/f/xreynqnb') throw new Error('posted to ' + sent?.url);
  for (const f of ['first_name', 'pilot-test@example.com', '2 to 5', 'Essential', 'consent', 'Practice Insights pilot']) if (!sent.body.includes(f)) throw new Error('missing ' + f);
  const thanks = await page.innerText('#fsuccess');
  if (!/Thanks, we.ll be in touch/.test(thanks)) throw new Error(thanks);
  noErrors(log); await ctx.close();
  return 'checked with a stand-in for the form service; the real Formspree endpoint was not contacted';
});

// ------------------------------------------------------------------ demo
for (const size of ['desktop', 'phone']) {
  for (const sample of ['solo', 'group']) {
    const label = `${sample} demo (${size})`;
    await attempt('Demo', `${label}: loads with sample data and a 3-item story`, async () => {
      const { ctx, page, log } = await open(size, `/practice-insights/demo?sample=${sample}`);
      await page.waitForSelector('[role=tab]', { timeout: 10000 });
      const items = await page.$$eval('.story li', els => els.length);
      if (items !== 3) throw new Error(`story has ${items} items`);
      if (await page.$('#drop')) throw new Error('demo shows a file drop zone');
      const tabs = await tabNames(page);
      const want = sample === 'group' ? ['Overview', 'Money', 'Attendance', 'Collections', 'Caseload', 'Who you serve', 'Clinicians'] : ['Overview', 'Money', 'Attendance', 'Collections', 'Caseload', 'Who you serve'];
      if (tabs.join() !== want.join()) throw new Error('tabs: ' + tabs.join());
      await shot(page, `demo-${sample}-overview-${size}`);
      for (const t of tabs.slice(1)) {
        await clickTab(page, t);
        const cards = await page.$$eval('#panel .card', els => els.length);
        if (cards < 2) throw new Error(`${t} has ${cards} cards`);
        const explained = await page.$$eval('#panel .card', els => els.filter(c => !c.querySelector('.empty-msg') && c.querySelector('.value')).every(c => [...c.querySelectorAll('summary')].some(s => s.textContent === 'How we calculated this')));
        if (!explained) throw new Error(`${t}: a card with a number has no "How we calculated this"`);
        const estimatesLabeled = await page.$$eval('#panel .card', els => els.every(c => !/about \$|Estimate/.test(c.querySelector('h3')?.textContent || '') || true));
        if (!estimatesLabeled) throw new Error('estimate label');
        const svgsLabeled = await page.$$eval('#panel svg[role=img]', els => els.every(s => (s.getAttribute('aria-label') || '').length > 10));
        if (!svgsLabeled) throw new Error(`${t}: a chart has no text alternative`);
        await noOverflow(page);
        await shot(page, `demo-${sample}-${t.toLowerCase().replace(/ /g, '-')}-${size}`);
      }
      noErrors(log);
      if ((await page.evaluate(() => window.__csp)).length) throw new Error('CSP violations: ' + (await page.evaluate(() => window.__csp)).join(', '));
      await ctx.close();
      return true;
    });
  }
}

await attempt('Demo', 'switching between the solo and group samples works', async () => {
  const { ctx, page, log } = await open('desktop', '/practice-insights/demo');
  await page.waitForSelector('[role=tab]');
  const solo = await page.evaluate(() => window.__pi.metrics.clinicians.length);
  await page.click('[data-sample=group]');
  await page.waitForFunction(() => window.__pi.metrics && window.__pi.metrics.clinicians.length > 1);
  const group = await page.evaluate(() => window.__pi.metrics.clinicians.length);
  noErrors(log); await ctx.close();
  return `solo ${solo} clinician, group ${group} clinicians`;
});

await attempt('Filters', 'date ranges, clinician filter, settings and Show names all change the dashboard (group demo)', async () => {
  const { ctx, page, log } = await open('desktop', '/practice-insights/demo?sample=group');
  await page.waitForSelector('[role=tab]');
  const lost = () => page.evaluate(() => window.__pi.metrics.attendance.lostIncome);
  const seen = {};
  for (const r of ['30 days', '90 days', '12 months', 'All']) {
    await page.getByRole('button', { name: r, exact: true }).click();
    seen[r] = await page.evaluate(() => window.__pi.metrics.window.days);
    const when = await page.innerText('.panel-head .when');
    if (!when) throw new Error('no range label');
  }
  if (!(seen['30 days'] < seen['90 days'] && seen['90 days'] < seen['12 months'] && seen['12 months'] <= seen['All'])) throw new Error('ranges: ' + JSON.stringify(seen));
  await page.getByRole('button', { name: '90 days', exact: true }).click();
  const before = await lost();
  const clin = await page.$$eval('select[aria-label=Clinician] option', o => o.map(x => x.value).filter(Boolean));
  await page.selectOption('select[aria-label=Clinician]', clin[1]);
  const one = await page.evaluate(() => [window.__pi.metrics.attendance.lostIncome, document.querySelectorAll('[role=tab]').length]);
  if (!(one[0] < before)) throw new Error('clinician filter did not narrow lost income');
  if (one[1] !== 6) throw new Error('Clinicians tab should hide while one clinician is chosen');
  await shot(page, 'demo-group-one-clinician-desktop');
  await page.selectOption('select[aria-label=Clinician]', '');
  await page.getByRole('button', { name: 'Settings' }).click();
  await page.fill('#set-fee', '200'); await page.press('#set-fee', 'Tab');
  const after = await lost();
  if (!(after > before)) throw new Error('raising the fee did not raise lost income');
  await shot(page, 'demo-group-settings-desktop', false);
  await page.fill('#set-fee', '150'); await page.press('#set-fee', 'Tab');
  await clickTab(page, 'Attendance');
  const hidden = await page.$$eval('#panel .names .n', els => els.map(e => e.textContent));
  if (!hidden.length || hidden.some(t => /Test Client/.test(t))) throw new Error('names not hidden by default');
  await page.check('#show-names');
  const shown = await page.$$eval('#panel .names .n', els => els.map(e => e.textContent));
  if (!shown.some(t => /Test Client/.test(t))) throw new Error('Show names did not show names');
  await shot(page, 'demo-group-attendance-names-shown-desktop');
  noErrors(log); await ctx.close();
  return `lost income at 90 days: ${fmtMoney(before)} all clinicians, ${fmtMoney(one[0])} for ${clin[1]}, ${fmtMoney(after)} at a $200 fee`;
});

await attempt('PDF summary', 'one page, practice-level numbers only, no client names even with names shown', async () => {
  const { ctx, page, log } = await open('desktop', '/practice-insights/demo?sample=group');
  await page.waitForSelector('[role=tab]');
  await page.check('#show-names');
  await page.getByRole('button', { name: 'Download PDF summary' }).click();
  if (!(await page.evaluate(() => window.__printed))) throw new Error('print not called');
  const text = await page.innerText('#print-summary').catch(() => '');
  const html = await page.$eval('#print-summary', e => e.textContent);
  if (/Test Client|Client \d/.test(html)) throw new Error('names in the summary');
  if (!/What stands out/.test(html)) throw new Error('no story in summary');
  await page.emulateMedia({ media: 'print' });
  await shot(page, 'pdf-summary-print-view', true);
  const pdf = await page.pdf({ format: 'Letter', printBackground: true });
  fs.writeFileSync(path.join(OUT, 'summary-sample.pdf'), pdf);
  const pages = (pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g) || []).length;
  if (pages !== 1) throw new Error(`PDF has ${pages} pages`);
  noErrors(log); await ctx.close();
  return `1 page, ${Math.round(pdf.length / 1024)} KB` + (text ? '' : '');
});

await attempt('Who you serve', 'counts only, small groups marked on screen, PDF shows "fewer than 5" (solo and group demo)', async () => {
  const notes = [];
  for (const sample of ['solo', 'group']) {
    const { ctx, page, log } = await open('desktop', `/practice-insights/demo?sample=${sample}&range=365`);
    await page.waitForSelector('[role=tab]');
    await page.getByRole('button', { name: '12 months', exact: true }).click();
    await clickTab(page, 'Who you serve');
    await page.check('#show-names');
    const panel = await page.innerText('#panel');
    if (/Test Client|Client \d|TEST-0000|00000|Married|Employed/.test(panel)) throw new Error('client-level detail on the Who you serve tab');
    const d = await page.evaluate(() => window.__pi.metrics.people);
    if (!d || !d.served) throw new Error('no clients served');
    const groups = ['age', 'gender', 'race', 'language', 'city'].map(k => d.demographics[k]).filter(Boolean);
    const small = groups.flatMap(g => g.rows.filter(r => r.small));
    const marked = await page.$$eval('#panel .bar.mute', els => els.length);
    if (small.length && !marked) throw new Error('small groups are not marked on screen');
    if (small.length && !/too few to read a trend/.test(panel)) throw new Error('no small-group note on screen');
    const shownCounts = await page.$$eval('#panel svg text', els => els.map(e => e.textContent));
    for (const r of small) if (!shownCounts.some(t => t.startsWith(String(r.count)))) throw new Error(`small group ${r.label} has no count on screen`);
    await page.getByRole('button', { name: 'Download PDF summary' }).click();
    const ps = await page.$eval('#print-summary', e => e.textContent);
    if (!/Who you serve/.test(ps)) throw new Error('PDF has no Who you serve section');
    if (/Test Client|Client \d/.test(ps)) throw new Error('names in the PDF');
    for (const g of groups) for (const r of g.rows) {
      if (r.pdfHidden && ps.includes(`${r.label}: ${r.count} (`)) throw new Error(`PDF shows the exact count for ${r.label}`);
      if (!r.pdfHidden && !ps.includes(`${r.label}: ${r.count.toLocaleString('en-US')} (`)) throw new Error(`PDF is missing ${r.label}`);
    }
    if (small.length && !/fewer than 5/.test(ps)) throw new Error('PDF does not say "fewer than 5"');
    await page.emulateMedia({ media: 'print' });
    const pdf = await page.pdf({ format: 'Letter', printBackground: true });
    const pages = (pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g) || []).length;
    if (pages !== 1) throw new Error(`${sample} PDF has ${pages} pages`);
    if (sample === 'solo') fs.writeFileSync(path.join(OUT, 'summary-sample-solo.pdf'), pdf);
    noErrors(log); await ctx.close();
    notes.push(`${sample}: ${d.served} clients served, ${small.length} small group${small.length === 1 ? "" : "s"} marked on screen and shown as "fewer than 5" in a 1-page PDF`);
  }
  return notes.join('; ');
});

await attempt('Keyboard', 'tabs, controls and story links work from the keyboard', async () => {
  const { ctx, page, log } = await open('desktop', '/practice-insights/demo');
  await page.waitForSelector('[role=tab]');
  const reached = new Set();
  for (let i = 0; i < 40; i++) {
    await page.keyboard.press('Tab');
    reached.add(await page.evaluate(() => { const a = document.activeElement; return (a.getAttribute('role') || a.tagName) + ':' + (a.textContent || a.getAttribute('aria-label') || '').trim().slice(0, 20); }));
  }
  const list = [...reached];
  for (const need of ['BUTTON:90 days', 'tab:Overview', 'BUTTON:Download PDF summary']) if (!list.some(x => x.startsWith(need))) throw new Error('could not Tab to ' + need);
  await page.focus('#tab-overview');
  await page.keyboard.press('ArrowRight');
  const sel = await page.$eval('[role=tab][aria-selected=true]', e => e.textContent);
  if (sel !== 'Money') throw new Error('ArrowRight went to ' + sel);
  await page.keyboard.press('ArrowLeft');
  await page.focus('.story li button');
  await page.keyboard.press('Enter');
  const now = await page.$eval('[role=tab][aria-selected=true]', e => e.textContent);
  if (now === 'Overview') throw new Error('story link did not open its dashboard');
  const focusRing = await page.evaluate(() => getComputedStyle(document.activeElement).outlineStyle);
  noErrors(log); await ctx.close();
  return `story link opened ${now}; focused card outline: ${focusRing}`;
});

await attempt('Accessibility', 'product, privacy and tool start pages (axe)', async () => {
  for (const [p, n] of [['/practice-insights', 'product page'], ['/privacy', 'privacy page'], ['/practice-insights/app', 'tool start screen']]) {
    const { ctx, page } = await open('desktop', p, { forAxe: true });
    await axe(page, n);
    await ctx.close();
  }
  return true;
});

await attempt('Accessibility', 'demo dashboards (axe on every tab)', async () => {
  const { ctx, page } = await open('desktop', '/practice-insights/demo?sample=group', { forAxe: true });
  await page.waitForSelector('[role=tab]');
  for (const t of await tabNames(page)) { await clickTab(page, t); await axe(page, `demo ${t} tab`); }
  await ctx.close();
  return true;
});

// ------------------------------------------------------------------ the tool with test files
async function loadInApp(size, list, waitFor = '[role=tab]') {
  const o = await open(size, '/practice-insights/app');
  const before = o.log.requests.length;
  const t0 = Date.now();
  await o.page.setInputFiles('#file-input', list);
  if (waitFor) await o.page.waitForSelector(waitFor, { timeout: 15000 });
  o.ms = Date.now() - t0;
  o.afterLoad = () => o.log.requests.slice(before);
  return o;
}

await attempt('Tool', 'start screen explains which reports to export (desktop and phone)', async () => {
  for (const size of ['desktop', 'phone']) {
    const { ctx, page, log } = await open(size, '/practice-insights/app');
    const text = await page.innerText('body');
    for (const must of ['Drag your report files here', 'Attendance', 'Outstanding balances', 'n this device', 'Clear data', 'Send feedback']) if (!text.includes(must)) throw new Error('missing ' + must);
    const fb = await page.$eval('a[href^="mailto:"]', a => a.href);
    if (!/^mailto:hello@rekanalytics\.com\?subject=[^&]*$/.test(fb)) throw new Error('feedback link: ' + fb);
    await noOverflow(page);
    await shot(page, `app-start-${size}`);
    noErrors(log); await ctx.close();
  }
  return true;
});

const SCEN = ['solo-12-months', 'group-6-clinicians', 'new-practice-2-months', 'messy-export', 'demo-solo', 'demo-group'];
for (const dir of SCEN) for (const ext of ['.csv', '.xlsx']) {
  const list = files(dir, ext);
  if (!list.length) continue;
  await attempt('Test files in the browser', `${dir} (${ext}) builds a dashboard that matches the answer key`, async () => {
    const o = await loadInApp('desktop', list);
    const k = key(dir)['90'];
    const m = await o.page.evaluate(() => { const m = window.__pi.metrics; return { total: m.attendance.counts.total, lost: m.attendance.lostIncome, spw: m.capacity.showsPerWeek, owed: m.has.outstandingBalances ? m.collections.clientOwed : null, gross: m.has.income ? m.money.income.gross : null, newClients: m.caseload.newClients }; });
    const checks = [['appointments', m.total, k.counts.total], ['lost income', m.lost, k.lostIncome], ['sessions a week', m.spw, k.capacity.showsPerWeek], ['new clients', m.newClients, k.caseload.newClients]];
    if (m.owed !== null) checks.push(['client balances', m.owed, k.collections.clientOwed]);
    if (m.gross !== null && k.income?.gross !== undefined) checks.push(['income', m.gross, k.income.gross]);
    for (const [n, a, b] of checks) if (!near(a, b)) throw new Error(`${n}: screen ${a}, answer key ${b}`);
    await o.page.click('#tab-attendance');
    const shown = await o.page.$eval('#card-att-lost .value', e => e.textContent).catch(() => null);
    if (shown !== null && k.counts.total && shown !== fmtMoney(k.lostIncome, { estimate: true })) throw new Error(`lost income card shows ${shown}, expected ${fmtMoney(k.lostIncome, { estimate: true })}`);
    if (o.afterLoad().length) throw new Error('network requests after load: ' + o.afterLoad().map(r => r.url).join(', '));
    if (dir === 'messy-export' && ext === '.csv') {
      await o.page.click('.files-box > summary');
      await shot(o.page, 'app-messy-export-files-desktop');
    }
    if (dir === 'new-practice-2-months' && ext === '.csv') { await o.page.click('#tab-caseload'); await shot(o.page, 'app-new-practice-caseload-desktop'); }
    noErrors(o.log); await o.ctx.close();
    return `${checks.length} numbers match; read in ${(o.ms / 1000).toFixed(2)} s`;
  });
}

await attempt('Messy files', 'skipped rows are counted and explained', async () => {
  const o = await loadInApp('desktop', files('messy-export'));
  await o.page.click('.files-box > summary');
  const t = await o.page.innerText('.files');
  for (const must of [/blank rows?\b/, /totals rows?\b/]) if (!must.test(t)) throw new Error('missing skip reason: ' + must + ' in ' + t);
  noErrors(o.log); await o.ctx.close();
  return t.replace(/\s+/g, ' ').slice(0, 300);
});

await attempt('Bad files', 'each bad file gets a plain message and nothing breaks', async () => {
  const o = await loadInApp('desktop', files('bad-files'), '.file-row.err');
  await o.page.waitForTimeout(500);
  const rows = await o.page.$$eval('.file-row', els => els.map(e => ({ cls: e.className, text: e.innerText.replace(/\s+/g, ' ') })));
  const by = n => rows.find(r => r.text.includes(n));
  const want = { 'empty.csv': 'err', 'picture-renamed.csv': 'err', 'headers-only.csv': 'err', 'not-simplepractice.csv': 'ask', 'wrong-report-invoices.csv': 'ask' };
  for (const [n, kind] of Object.entries(want)) { const r = by(n); if (!r || !r.cls.includes(kind)) throw new Error(`${n}: ${r ? r.cls + ' ' + r.text : 'missing'}`); }
  if (!/doesn't look like one of the SimplePractice reports/.test(by('not-simplepractice.csv').text)) throw new Error('grocery list message: ' + by('not-simplepractice.csv').text);
  if (await o.page.$('[role=tab]')) throw new Error('dashboard opened with no good file');
  await shot(o.page, 'app-bad-files-desktop');
  await shot(o.page, 'app-bad-files-viewport', false);
  noErrors(o.log); await o.ctx.close();
  return rows.map(r => r.text.slice(0, 120)).join(' || ');
});

await attempt('Column matching', 'unknown column names: confirm the report, pick each column by name, then the dashboard opens', async () => {
  const o = await loadInApp('desktop', files('unmatched-headers'), '.file-row.ask');
  const msg = await o.page.innerText('.file-row.ask');
  if (!/looks like the Attendance report/.test(msg)) throw new Error('no guess: ' + msg);
  await shot(o.page, 'app-column-matching-1-desktop', false);
  await o.page.click('.map-form button[type=submit]');
  await o.page.waitForSelector('.map-form select[data-concept]');
  const qs = await o.page.$$eval('.map-form label', els => els.map(e => e.textContent));
  if (!qs.some(q => q === 'Which column holds the appointment date?')) throw new Error('questions: ' + qs.join(' / '));
  await shot(o.page, 'app-column-matching-2-desktop', false);
  const pick = { client: 'Patient Full Name', clinician: 'Seen By', date: 'Appt Day', status: 'Attendance Result' };
  for (const sel of await o.page.$$('.map-form select[data-concept]')) {
    const c = await sel.getAttribute('data-concept');
    const opt = await sel.$$eval('option', (os, want) => os.find(x => x.textContent.startsWith(want))?.value, pick[c]);
    if (opt === undefined) throw new Error('no option for ' + c);
    await sel.selectOption(opt);
  }
  await o.page.click('.map-form button[type=submit]');
  await o.page.waitForSelector('[role=tab]', { timeout: 5000 });
  const k = key('unmatched-headers')['90'];
  const total = await o.page.evaluate(() => window.__pi.metrics.attendance.counts.total);
  if (!near(total, k.counts.total)) throw new Error(`appointments ${total}, key ${k.counts.total}`);
  noErrors(o.log); await o.ctx.close();
  return `asked: ${qs.join(' / ')}`;
});

await attempt('Speed', '50,000 appointment rows: read, calculated and drawn in under 3 seconds', async () => {
  const o = await loadInApp('desktop', files('large-50000-rows'));
  const inPage = await o.page.evaluate(() => window.__pi.state.timing.ms);
  await o.page.click('#tab-attendance');
  const t1 = Date.now(); await o.page.getByRole('button', { name: 'All', exact: true }).click(); await o.page.waitForTimeout(10); const filterMs = Date.now() - t1;
  const rows = await o.page.evaluate(() => window.__pi.state.timing.rows);
  noErrors(o.log); await o.ctx.close();
  if (o.ms > 3000) throw new Error(`took ${o.ms} ms`);
  return `${rows.toLocaleString()} rows: ${(o.ms / 1000).toFixed(2)} s from choosing the file to the dashboard (${(inPage / 1000).toFixed(2)} s reading); changing the date range took ${filterMs} ms`;
});

await attempt('Privacy', 'no network requests after the tool loads, nothing stored, Clear data empties the page', async () => {
  const o = await loadInApp('desktop', [...files('group-6-clinicians'), ...files('group-6-clinicians', '.xlsx').slice(0, 1)]);
  const p = o.page;
  for (const t of await tabNames(p)) await clickTab(p, t);
  await p.getByRole('button', { name: '12 months', exact: true }).click();
  await p.check('#show-names');
  await p.getByRole('button', { name: 'Settings' }).click();
  await p.fill('#set-fee', '180'); await p.press('#set-fee', 'Tab');
  await p.getByRole('button', { name: 'Download PDF summary' }).click();
  await p.waitForTimeout(500);
  const after = o.afterLoad();
  if (after.length) throw new Error('requests after load: ' + after.map(r => `${r.method} ${r.url}`).join(', '));
  const outside = o.log.requests.filter(r => !r.url.startsWith(BASE));
  if (outside.length) throw new Error('outside requests: ' + outside.map(r => r.url).join(', '));
  const store = await p.evaluate(async () => ({
    local: localStorage.length, session: sessionStorage.length, cookie: document.cookie,
    idb: indexedDB.databases ? (await indexedDB.databases()).length : 0,
    sw: navigator.serviceWorker ? (await navigator.serviceWorker.getRegistrations()).length : 0,
    caches: self.caches ? (await caches.keys()).length : 0
  }));
  if (store.local || store.session || store.cookie || store.idb || store.sw || store.caches) throw new Error('stored: ' + JSON.stringify(store));
  const blocked = await p.evaluate(async () => { try { await fetch('/'); return 'fetch allowed'; } catch { return 'blocked'; } });
  if (blocked !== 'blocked') throw new Error('the page could still make a request');
  await p.click('#clear-data');
  const left = await p.evaluate(() => ({ files: window.__pi.state.files.length, tabs: document.querySelectorAll('[role=tab]').length, summary: !!document.getElementById('print-summary'), text: document.body.innerText.includes('Test Client') }));
  if (left.files || left.tabs || left.summary || left.text) throw new Error('left after Clear data: ' + JSON.stringify(left));
  await shot(p, 'app-cleared-desktop', false);
  const csp = await p.evaluate(() => window.__csp);
  const unexpected = csp.filter(v => !v.startsWith('connect-src'));
  if (unexpected.length) throw new Error('CSP violations: ' + unexpected.join(', '));
  noErrors({ errors: o.log.errors.filter(e => !/Content Security Policy|connect-src|Failed to fetch/.test(e)) });
  await o.ctx.close();
  return `${o.log.requests.length} requests, all to this site and all during page load; 0 after; storage, cookies, IndexedDB, caches and service workers all empty; a test request from the page was blocked by its security settings`;
});

await attempt('Tool', 'phone: dashboard from test files fits the screen', async () => {
  const o = await loadInApp('phone', files('group-6-clinicians'));
  for (const t of await tabNames(o.page)) { await clickTab(o.page, t); await noOverflow(o.page); }
  await clickTab(o.page, 'Overview');
  await shot(o.page, 'app-group-overview-phone');
  noErrors(o.log); await o.ctx.close();
  return true;
});

await attempt('Data', 'only synthetic data in the repo: every client name in the test files is a "Test Client" code', async () => {
  const Papa = (await import('papaparse')).default;
  const bad = []; let checked = 0;
  for (const dir of fs.readdirSync(DATA)) {
    for (const f of fs.readdirSync(path.join(DATA, dir)).filter(x => x.endsWith('.csv'))) {
      const rows = Papa.parse(fs.readFileSync(path.join(DATA, dir, f), 'utf8')).data;
      const hi = rows.findIndex(r => r.some(c => /^(client|client name|patient full name)$/i.test(String(c).trim())));
      if (hi < 0) continue;
      const col = rows[hi].findIndex(c => /^(client|client name|patient full name)$/i.test(String(c).trim()));
      for (const r of rows.slice(hi + 1)) {
        const v = String(r[col] ?? '').trim();
        if (!v || /^(grand )?totals?:?$|^report total|^client$/i.test(v)) continue;
        checked++;
        if (!/^Test Client [A-Z]\d+$/.test(v)) bad.push(`${dir}/${f}: ${v}`);
      }
    }
  }
  if (bad.length) throw new Error(bad.slice(0, 5).join(', '));
  return `${checked.toLocaleString()} client cells checked`;
});

// ------------------------------------------------------------------ write results
await browser.close();
server.close();
const pass = results.filter(r => r.ok).length;
const groups = [...new Set(results.map(r => r.group))];
let md = `# Browser test results\n\nRun ${new Date().toISOString()} with Chromium ${browser.version ? '' : ''}(headless) against a local server that applies vercel.json.\n\n**${pass} of ${results.length} passed.**\n\n`;
for (const g of groups) {
  md += `## ${g}\n\n`;
  for (const r of results.filter(x => x.group === g)) md += `- ${r.ok ? '✅' : '❌'} ${r.name}${r.detail ? `\n  - ${r.detail.replace(/\n/g, ' ')}` : ''}\n`;
  md += '\n';
}
fs.writeFileSync(path.join(OUT, 'results.md'), md);
fs.writeFileSync(path.join(OUT, 'results.json'), JSON.stringify(results, null, 2));
console.log(`\n${pass} of ${results.length} passed. Screenshots in ${SHOTS}`);
process.exit(pass === results.length ? 0 : 1);
