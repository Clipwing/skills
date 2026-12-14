#!/usr/bin/env node
// shoot_page.mjs: the real article, as the site shows it. It opens the page in headless Chrome, hides cookie banners,
// ads and newsletter boxes, then screenshots the headline (h1) and the paragraph that holds the quote, the quoted
// words highlighted in yellow. The quote must be found on the page word for word; if it is not, nothing is written
// and the card goes (Lera's capture_page.py, 04.12: only real sources, quotes verbatim).
//
//   node scripts/shoot_page.mjs URL OUTDIR --quote "exact words from the page" [--find "words that locate the paragraph"]
//
// Writes OUTDIR/head.png, OUTDIR/quote.png and OUTDIR/top.png (the site's own top bar with its logo, when it has
// one) and prints a JSON line {head, quote, top, title, site}. Exit 1 when the page
// can't be opened or the quote is not on it.
import { execFileSync } from 'node:child_process';
import { mkdirSync, existsSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL, fileURLToPath } from 'node:url';
import os from 'node:os';

const HERE = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2), opt = k => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : null; };
const [url, outDir] = args;
const quote = opt('--quote'), find = opt('--find') || quote;
if (!url || !outDir || !quote) { console.error('usage: shoot_page.mjs URL OUTDIR --quote "..." [--find "..."]'); process.exit(2); }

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
const HIDE = `iframe,[class*="ad-"],[id*="ad-"],[class*="cookie"],[id*="cookie"],[class*="consent"],[id*="consent"],#onetrust-banner-sdk,
  .piano,[class*="newsletter"],[class*="paywall"],[class*="subscribe"],[aria-modal="true"],[class*="qc-cmp"],[id*="qc-cmp"],.fc-consent-root,[id^="sp_message"],[id*="didomi"],[class*="didomi"]{display:none!important}
  mark.cw-hl{background:#E9FF4F;color:inherit;padding:0 2px;border-radius:3px}`;

const pw = await playwright();
const br = await pw.chromium.launch({ executablePath: findChrome() || undefined, headless: true });
let result = null;
try {
  // a narrow window (the site's phone layout): its type is big next to the card's width, so the quote reads in the 9:16 stack
  const page = await br.newPage({ viewport: { width: 430, height: 1400 }, deviceScaleFactor: 3, locale: 'en-US', isMobile: true });
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForTimeout(3500);
  await page.addStyleTag({ content: HIDE });
  mkdirSync(outDir, { recursive: true });
  // the site's own top bar (its logo) as its phone layout shows it, shot before sticky bars are cleared below, so the card shows where the words come from
  // (Lera 12.12: "we should see the site it's from, with its header and logo"); none when no logo sits up there
  const tp = join(outDir, 'top.png');
  try {
    const bar = await page.evaluate(() => {
      const vis = x => { const b = x.getBoundingClientRect(), cs = getComputedStyle(x); return b.width > 16 && b.height > 10 && b.top >= 0 && b.top < 140 && cs.visibility !== 'hidden' && cs.opacity !== '0'; };
      const logo = [...document.querySelectorAll('header a[href] img, header a[href] svg, a[href="/"] img, a[href="/"] svg, a[href="/"], [class*="logo" i] img, [class*="logo" i] svg, [class*="logo" i]')].find(vis);
      if (!logo) return null;
      let el = logo; while (el.parentElement && el.parentElement !== document.body && el.parentElement.getBoundingClientRect().height < 130) el = el.parentElement;
      const r = el.getBoundingClientRect(); return { y: Math.max(0, r.top), h: Math.min(130, r.bottom) - Math.max(0, r.top) };
    });
    if (bar && bar.h >= 30) await page.screenshot({ path: tp, clip: { x: 0, y: bar.y, width: 430, height: bar.h } });
  } catch { /* the card goes without the site's bar */ }
  // anything floating over the page (a consent dialog's dimmed backdrop, a sticky bar) would be in the shot: gone,
  // and the page itself un-dimmed (04.12: a TNW overlay greyed the quote)
  await page.evaluate(() => {
    for (const el of document.querySelectorAll('body *')) { const cs = getComputedStyle(el);
      // a consent dialog holds paragraphs too (12.12: guru3d's "We Care About Your Privacy" was shot in place of the quote)
      const floats = cs.position === 'fixed' || cs.position === 'sticky';
      const consent = floats && /cookie|consent|privacy|personal data|partners|we care about/i.test((el.textContent || '').slice(0, 3000)) && !el.querySelector('article, main');   // its own h1 too (12.12: Google's fc-consent-root on Wccftech)
      if (floats && (consent || !el.querySelector('p, h1'))) el.style.setProperty('display', 'none', 'important'); }
    for (const el of [document.documentElement, document.body]) { el.style.setProperty('filter', 'none', 'important'); el.style.setProperty('opacity', '1', 'important');
      el.style.setProperty('overflow', 'visible', 'important'); }
    document.body.style.setProperty('background', '#fff', 'important');
  });
  mkdirSync(outDir, { recursive: true });
  // the paragraph with the quote, the words found as written (spaces and curly quotes evened out)
  const found = await page.evaluate(([find, quote]) => {
    const norm = s => s.replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, ' ').trim().toLowerCase();
    const ps = [...document.querySelectorAll('p, li, blockquote')];
    let p = ps.find(x => norm(x.textContent).includes(norm(find))), real = null;
    if (!p || !norm(p.textContent).includes(norm(quote))) {
      // the searcher's copy is often a word or a mark off: take the page's own sentence that has 80 %+ of its words in
      // order, and that sentence (never the searcher's) becomes the quote (09.12: a Scientific American quote missed)
      const toks = s => norm(s).replace(/[^a-z0-9' ]/g, ' ').split(' ').filter(Boolean), want = toks(quote);
      let best = null;
      for (const el of ps) for (const sent of (el.textContent.match(/[^.!?]+[.!?]+["”’]?/g) || [el.textContent])) {
        const have = toks(sent); if (have.length < 6 || have.length > want.length * 1.6 + 4) continue;
        let i = 0, hit = 0; for (const w of have) { const j = want.indexOf(w, i); if (j >= 0) { hit++; i = j + 1; } }
        const score = hit / Math.max(want.length, have.length);
        if (score >= .65 && (!best || score > best.score)) best = { el, text: sent.trim(), score };   // 12.12: Gizmodo's own sentence at ~70 % was dropped at .8
      }
      if (!best) return null;
      p = best.el; real = best.text; quote = real;
    }
    const words = norm(quote);
    // highlight: walk the text nodes and wrap the quote where it sits in one node; else highlight the whole paragraph
    const walker = document.createTreeWalker(p, NodeFilter.SHOW_TEXT); let n, done = false;
    while ((n = walker.nextNode())) {
      const i = norm(n.textContent).indexOf(words);
      if (i >= 0) { const raw = n.textContent, start = raw.toLowerCase().indexOf(quote.toLowerCase().slice(0, 12));
        // the marker starts and ends on whole words (job 411, 12.12: Wccftech's stopped at "whe|ther")
        let a0 = start, a1 = Math.min(raw.length, start + quote.length);
        while (a0 > 0 && /[\w'’]/.test(raw[a0 - 1])) a0--; while (a1 < raw.length && /[\w'’]/.test(raw[a1])) a1++;
        if (start >= 0) { const r = document.createRange(); r.setStart(n, a0); r.setEnd(n, a1);
          const m = document.createElement('mark'); m.className = 'cw-hl'; r.surroundContents(m); done = true; break; } }
    }
    if (!done) { const m = document.createElement('mark'); m.className = 'cw-hl'; while (p.firstChild) m.appendChild(p.firstChild); p.appendChild(m); }
    p.id = 'cw-quote'; p.scrollIntoView({ block: 'center' });
    // the article's headline: the heading that matches the page's own title (og:title), else the longest visible h1
    // (some sites keep a section name in their first h1)
    const og = norm((document.querySelector('meta[property="og:title"]') || {}).content || document.title || '');
    const heads = [...document.querySelectorAll('h1, h2')].filter(x => x.getBoundingClientRect().height > 24 && x.textContent.trim().length > 15);
    const h = heads.find(x => og && (og.includes(norm(x.textContent)) || norm(x.textContent).includes(og.slice(0, 40))))
      || heads.filter(x => x.tagName === 'H1').sort((a, b) => b.textContent.length - a.textContent.length)[0] || null;
    if (h) h.id = 'cw-head';
    const site = (document.querySelector('meta[property="og:site_name"]') || {}).content || location.hostname.replace(/^www\./, '');
    // the date the page says it was published (its own metadata, never guessed), shown as "Dec 8, 2026"
    let when = (document.querySelector('meta[property="article:published_time"], meta[name="date"], meta[itemprop="datePublished"]') || {}).content
      || (document.querySelector('time[datetime]') || {}).dateTime || '';
    if (!when) for (const sc of document.querySelectorAll('script[type="application/ld+json"]')) { const m = /"datePublished"\s*:\s*"([^"]+)"/.exec(sc.textContent || ''); if (m) { when = m[1]; break; } }
    const d = when ? new Date(when) : null, date = d && !isNaN(d) ? d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '';
    return { title: h ? h.textContent.trim() : document.title, site, date, quote_text: real };
  }, [find, quote]);
  if (found) {
    const q = join(outDir, 'quote.png'), hd = join(outDir, 'head.png');
    // an element's shot waits for the page to settle; a page that never does (a font or an ad still loading: 12.12,
    // unchainedcrypto timed out after 30 s on every Mac) is shot as the part of the screen the element covers
    const shot = async (sel, path) => {
      const el = page.locator(sel); await el.scrollIntoViewIfNeeded({ timeout: 8000 }).catch(() => {});
      try { await el.screenshot({ path, timeout: 12000, animations: 'disabled' }); return; } catch {}
      const box = await el.boundingBox(); if (!box) return;
      await page.screenshot({ path, timeout: 15000, animations: 'disabled', clip: { x: Math.max(0, box.x), y: Math.max(0, box.y), width: Math.min(box.width, 430), height: Math.min(box.height, 1400) } });
    };
    await shot('#cw-quote', q);
    if (await page.locator('#cw-head').count()) await shot('#cw-head', hd).catch(() => {});
    if (existsSync(q) && statSync(q).size > 2000) result = { quote: q, head: existsSync(hd) ? hd : null, top: existsSync(tp) ? tp : null, ...found };
  } else {   // what the page showed instead, so the log says why (09.12: Scientific American and Yahoo failed with no reason)
    const seen = await page.evaluate(() => ({ n: (document.body.innerText || '').length, head: (document.body.innerText || '').replace(/\s+/g, ' ').slice(0, 140), title: document.title }));
    console.error(`[page] the quote is not on ${url} (the page shows ${seen.n} characters: "${seen.title}" ${seen.head})`);
  }
} catch (e) {
  console.error(`[page] ${url}: ${e.message.split('\n')[0]}`);
} finally {
  await br.close();
}
if (result) console.log(JSON.stringify(result));
process.exit(result ? 0 : 1);
