#!/usr/bin/env node
// shoot_post.mjs: a picture of the real post, exactly as X itself draws it. It opens X's own embed of the post
// (platform.twitter.com/embed/Tweet.html?id=..., the page every site uses to embed a post) in headless Chrome and
// screenshots the post: the account's picture and badge, the text, the photo or the video's first frame, the counts.
// Nothing on it is drawn by us: the tweet card puts this picture on screen as it is (Nerd 03.12: real posts, not
// posts that look like them).
//
//   node scripts/shoot_post.mjs URL OUT.png [--width 360] [--scale 3] [--mark "words of the post"]
//
// --mark: a second shot, OUT-mark.png, with those words of the post on the lime marker (Lera 09.12: the important
// words of a post or an article are highlighted); the card fades to it on the word. Only words that are in the post.
//
// --theme dark|light (or POST_THEME): X's own dark or light embed; the links look shows the dark one (Lera 12.12: "the
// real tweet", as on X). A long post (X cuts it at "Show more" in the embed) is shot with its whole text: the embed's
// own data (the tweet-result X loads) holds it, and it replaces the cut text in the embed before the shot.
//
// 360 px wide is the embed's narrowest layout: its type is big next to the card's width, so the post stays readable in
// the 9:16 stack (Lera's capture, 04.12; at 550 the text came out too small to read). 470 for a post on its own screen.
//
// Exit 0 with OUT.png when X drew the post; exit 1 otherwise (deleted or protected post, no network): then there is
// no tweet card.
import { execFileSync } from 'node:child_process';
import { mkdirSync, existsSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL, fileURLToPath } from 'node:url';
import os from 'node:os';

const HERE = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2), opt = k => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : null; };
const [url, out] = args.filter((a, i) => !a.startsWith('--') && !(i > 0 && args[i - 1].startsWith('--')));
const id = (String(url || '').match(/status(?:es)?\/(\d+)/) || [])[1];
if (!id || !out) { console.error('usage: shoot_post.mjs https://x.com/<handle>/status/<id> OUT.png'); process.exit(2); }
const width = Number(opt('--width') || 360), scale = Number(opt('--scale') || 3), mark = opt('--mark');
const theme = (opt('--theme') || process.env.POST_THEME || 'light') === 'dark' ? 'dark' : 'light';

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

const pw = await playwright();
const br = await pw.chromium.launch({ executablePath: findChrome() || undefined, headless: true });
let ok = false;
try {
  const page = await br.newPage({ viewport: { width: width + 40, height: 1400 }, deviceScaleFactor: scale, locale: 'en-US' });
  const embed = `https://platform.twitter.com/embed/Tweet.html?id=${id}&theme=${theme}&dnt=true&hideThread=true&lang=en`;
  let full = '';   // the whole text of a long post, from the data the embed itself loads
  page.on('response', async r => {
    if (!/tweet-result|TweetResultByRestId/.test(r.url())) return;
    try { const j = await r.json(), t = j?.note_tweet?.note_tweet_results?.result?.text || j?.data?.tweetResult?.result?.note_tweet?.note_tweet_results?.result?.text; if (t) full = t; } catch {}
  });
  await page.goto(embed, { waitUntil: 'networkidle', timeout: 60000 });
  const post = page.locator('article').first();
  await post.waitFor({ state: 'visible', timeout: 30000 });
  const cut = await page.evaluate(() => [...document.querySelectorAll('article a, article span')].some(e => /^\s*show more\s*$/i.test(e.textContent || '')));
  if (cut && !full) {   // the embed's data had only the cut text: FxTwitter's open API serves a long post's whole text
    try {
      const r = await fetch(`https://api.fxtwitter.com/status/${id}`, { headers: { 'user-agent': 'clipwing-shoot-post' }, signal: AbortSignal.timeout(20000) });
      const j = r.ok ? await r.json() : null, t = j?.tweet?.raw_text?.text || j?.tweet?.text || '';
      if (t.length > 40) full = t.replace(/\s*https:\/\/t\.co\/\S+\s*$/, '');
    } catch {}
  }
  if (cut && !full) console.error('[shoot] a long post, cut at "Show more": its whole text was not found');
  if (full) {   // the embed cut the post at "Show more": put its whole text in, as X shows it on the post's page
    const done = await page.evaluate((text) => {
      const box = document.querySelector('[data-testid="tweetText"]'); if (!box) return false;
      const more = [...document.querySelectorAll('article a, article span')].find(e => /^\s*show more\s*$/i.test(e.textContent || ''));
      if (!more) return false;
      more.remove(); box.style.whiteSpace = 'pre-wrap'; box.textContent = text; return true;
    }, full);
    if (done) console.log('[shoot] the whole text of a long post');
  }
  // the pictures (avatar, photo, the video's poster) must have arrived before the shot
  await page.waitForFunction(() => [...document.images].every(i => i.complete && i.naturalWidth > 0), null, { timeout: 20000 }).catch(() => {});
  await page.waitForTimeout(800);
  mkdirSync(dirname(out), { recursive: true });
  await post.screenshot({ path: out, animations: 'disabled' });
  ok = existsSync(out) && statSync(out).size > 5000;
  if (ok && mark) {   // the same post with the words on the marker: wrapped where they are, across links and line breaks
    const hit = await page.evaluate((want) => {
      const norm = s => s.replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, ' ').toLowerCase();
      const root = document.querySelector('[data-testid="tweetText"]') || document.querySelector('article');
      const nodes = [], walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let n, all = '';
      while ((n = walker.nextNode())) { nodes.push({ n, from: all.length }); all += n.textContent; }
      const at = norm(all).indexOf(norm(want).trim()); if (at < 0) return false;
      const end = at + norm(want).trim().length;
      for (const { n, from } of nodes) {
        const a = Math.max(at, from), b = Math.min(end, from + n.textContent.length); if (a >= b) continue;
        const r = document.createRange(); r.setStart(n, a - from); r.setEnd(n, b - from);
        const m = document.createElement('mark'); m.style.cssText = 'background:#C6EE2B;color:#121212;box-shadow:0 0 0 2px #C6EE2B;border-radius:2px'; r.surroundContents(m);   // ink on lime, also on the dark post
      }
      return true;
    }, mark);
    const mo = out.replace(/\.png$/i, '') + '-mark.png';
    if (hit) { await post.screenshot({ path: mo, animations: 'disabled' }); console.log(`[shoot] ${mo}`); }
    else console.error(`[shoot] ${url}: the words to mark are not in the post: ${mark}`);
  }
} catch (e) {
  console.error(`[shoot] ${url}: ${e.message.split('\n')[0]}`);
} finally {
  await br.close();
}
if (ok) console.log(`[shoot] ${out}`);
process.exit(ok ? 0 : 1);
