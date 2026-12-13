// Makes the product-page pictures from the demo (made-up sample data only).
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import chromium from '@sparticuz/chromium';
import pw from 'playwright';
import { start } from './server.mjs';
const IMG = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../practice-insights/assets/img');
fs.mkdirSync(IMG, { recursive: true });
const { server, url } = await start();
const browser = await pw.chromium.launch({ executablePath: await chromium.executablePath(), args: chromium.args, headless: true });
async function take(name, size, tab, opts = {}) {
  const ctx = await browser.newContext(size);
  const page = await ctx.newPage();
  await page.goto(url + '/practice-insights/demo' + (opts.sample ? '?sample=' + opts.sample : ''), { waitUntil: 'networkidle' });
  await page.waitForSelector('[role=tab]');
  if (tab) await page.getByRole('tab', { name: tab, exact: true }).click();
  if (opts.scroll) await page.evaluate(y => window.scrollTo(0, y), opts.scroll);
  await page.waitForTimeout(200);
  await page.screenshot({ path: path.join(IMG, name), fullPage: false });
  await ctx.close();
}
await take('overview-desktop.png', { viewport: { width: 1440, height: 1000 } }, null);
await take('attendance-desktop.png', { viewport: { width: 1440, height: 1000 } }, 'Attendance', { scroll: 180 });
await take('money-phone.png', { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }, 'Money', { scroll: 300 });
await take('og-practice-insights.png', { viewport: { width: 1200, height: 630 } }, null, { scroll: 120 });
await browser.close(); server.close();
console.log(fs.readdirSync(IMG).map(f => f + ' ' + Math.round(fs.statSync(path.join(IMG, f)).size / 1024) + 'KB').join('\n'));
