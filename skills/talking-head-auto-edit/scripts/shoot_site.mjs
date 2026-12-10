#!/usr/bin/env node
// shoot_site.mjs: a product's real site as a visitor sees it, for the browser card (Nerd 10.12: "visualisations for
// interfaces"; a drawn page with grey lines said nothing). The first screen of the page in a desktop window, cookie
// and consent banners hidden; nothing behind a login or a paywall is opened.
//
//   node scripts/shoot_site.mjs URL OUT.png [--width 900] [--height 1000]
//
// Prints a JSON line {shot, title}. Exit 1 when the page can't be opened or looks empty (a challenge page).
import { execFileSync } from 'node:child_process';
import { mkdirSync, existsSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL, fileURLToPath } from 'node:url';
import os from 'node:os';

const HERE = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2), opt = k => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : null; };
const [url, out] = args;
if (!url || !out) { console.error('usage: shoot_site.mjs URL OUT.png [--width 900 --height 1000]'); process.exit(2); }

async function playwright() {
  let groot = ''; try { groot = execFileSync('npm', ['root', '-g'], { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim(); } catch {}
  for (const base of [process.env.PLAYWRIGHT_DIR, HERE, join(os.homedir(), '.cache', 'talking-head-auto-edit'), groot].filter(Boolean)) for (const name of ['playwright', 'playwright-core']) {
    try { const p = createRequire(join(base, 'noop.js')).resolve(name); const m = await import(pathToFileURL(p).href); return m.default ?? m; } catch {} }
  const cache = join(os.homedir(), '.cache', 'talking-head-auto-edit'); mkdirSync(cache, { recursive: true });
  execFileSync('npm', ['i', '--prefix', cache, 'playwright-core@1.56.1'], { stdio: 'inherit' });
  const m = await import(pathToFileURL(createRequire(join(cache, 'noop.js')).resolve('playwright-core')).href); return m.default ?? m;
}
function findChrome() {
  for (const p of [process.env.CHROME_PATH, '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Chromium.app/Contents/MacOS/Chromium',
    '/usr/bin/chromium', '/usr/bin/google-chrome']) if (p && existsSync(p)) return p;
  return null;
}
const BANNERS = `[class*="cookie"],[id*="cookie"],[class*="consent"],[id*="consent"],#onetrust-banner-sdk,#onetrust-consent-sdk,
  [class*="CookieBanner"],[aria-label*="cookie" i]{display:none!important}`;
const W = Number(opt('--width') || 900), Hh = Number(opt('--height') || 1000);   // a tablet-wide window: the site's type reads in the card
const pw = await playwright();
const br = await pw.chromium.launch({ executablePath: findChrome() || undefined, headless: true });
let ok = false;
try {
  const page = await br.newPage({ viewport: { width: W, height: Hh }, deviceScaleFactor: 1.5, locale: 'en-US' });
  await page.goto(/^(https?|file):/.test(url) ? url : 'https://' + url, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForTimeout(4000);
  await page.addStyleTag({ content: BANNERS });
  const seen = await page.evaluate(() => ({ n: (document.body.innerText || '').trim().length, title: document.title }));
  if (seen.n < 200 || /access denied|just a moment|attention required|verify you are human/i.test(seen.title)) {
    console.error(`[site] ${url}: no page to show ("${seen.title}", ${seen.n} characters)`);
  } else {
    mkdirSync(dirname(out), { recursive: true });
    await page.screenshot({ path: out, clip: { x: 0, y: 0, width: W, height: Hh } });
    ok = existsSync(out) && statSync(out).size > 20000;
    if (ok) console.log(JSON.stringify({ shot: out, title: seen.title }));
  }
} catch (e) {
  console.error(`[site] ${url}: ${e.message.split('\n')[0]}`);
} finally { await br.close(); }
process.exit(ok ? 0 : 1);
