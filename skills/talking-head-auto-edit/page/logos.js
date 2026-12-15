// talking-head-auto-edit engine: real app logos (Nerd 2026-12-02: "use their real logos, not text").
// page/logos.json holds ~250 brand marks from Simple Icons (CC0, simpleicons.org): {slug: {t: title, c: hex, p: path}}
// in a 24 x 24 box. A few brands Simple Icons doesn't carry (Slack, LinkedIn, Microsoft, OpenAI / ChatGPT) are drawn
// here. A logo is matched on a whole name ("Gmail", "Google Sheets", "X (Twitter)"), never inside a sentence.
'use strict';

let LOGOS = {}, LOGO_NAMES = {};
const LOGO_ALIASES = {
  twitter: 'x', 'x twitter': 'x', 'x (twitter)': 'x', chrome: 'googlechrome', drive: 'googledrive', 'google drive': 'googledrive',
  sheets: 'googlesheets', 'google sheets': 'googlesheets', docs: 'googledocs', 'google docs': 'googledocs', slides: 'googleslides',
  calendar: 'googlecalendar', 'google calendar': 'googlecalendar', meet: 'googlemeet', 'google meet': 'googlemeet', maps: 'googlemaps',
  gemini: 'googlegemini', 'google gemini': 'googlegemini', analytics: 'googleanalytics', 'google analytics': 'googleanalytics',
  'google ads': 'googleads', shorts: 'youtubeshorts', 'youtube shorts': 'youtubeshorts', reels: 'instagram', 'instagram reels': 'instagram',
  'next.js': 'nextdotjs', nextjs: 'nextdotjs', 'node.js': 'nodedotjs', node: 'nodedotjs', vue: 'vuedotjs', 'vue.js': 'vuedotjs',
  copilot: 'githubcopilot', 'github copilot': 'githubcopilot', 'claude code': 'claude', 'hugging face': 'huggingface', 'apple music': 'applemusic',
  'apple podcasts': 'applepodcasts', 'app store': 'appstore', 'product hunt': 'producthunt', 'y combinator': 'ycombinator', 'stack overflow': 'stackoverflow',
  'buy me a coffee': 'buymeacoffee', 'ko-fi': 'kofi', 'unreal engine': 'unrealengine', 'raspberry pi': 'raspberrypi', 'apple pay': 'applepay',
  'google pay': 'googlepay', 'google play': 'googleplay', 'american express': 'americanexpress', amex: 'americanexpress', 'youtube music': 'youtubemusic',
  'google cloud': 'googlecloud', 'google forms': 'googleforms', 'google translate': 'googletranslate', 'google search console': 'googlesearchconsole',
  'search console': 'googlesearchconsole', 'lemon squeezy': 'lemonsqueezy', 'digital ocean': 'digitalocean', 'github actions': 'githubactions',
  'intellij': 'intellijidea', 'ruby on rails': 'rubyonrails', rails: 'rubyonrails', 'post hog': 'posthog', 'mac': 'macos', 'mac os': 'macos',
  slack: '@slack', linkedin: '@linkedin', microsoft: '@microsoft', openai: '@openai', chatgpt: '@openai', 'chat gpt': '@openai', gpt: '@openai',
  grok: '@grok', xai: '@grok', 'x.ai': '@grok', 'grok build': 'cursor', 'cursor ide': 'cursor',   // Grok Build keeps the Cursor mark
  teams: '@teams', 'microsoft teams': '@teams', outlook: '@outlook', excel: '@excel', word: '@word', canva: '@canva', capcut: '@capcut',
};
async function loadLogos() {
  LOGOS = await loadJSON('logos.json', {});
  for (const [slug, l] of Object.entries(LOGOS)) { l.path = new Path2D(l.p); LOGO_NAMES[l.t.toLowerCase()] = slug; LOGO_NAMES[slug] = slug; }
}
const logoKey = s => String(s || '').toLowerCase().replace(/[’']/g, "'").replace(/\s+/g, ' ').trim();
// the logo of a whole name, or null: {slug, title, hex, path?, draw?}
// the real logos fetched for this video (scripts/fetch_logos.py: Google's favicon service), drawn as pictures in place
// of the built-in marks (Nerd 04.12)
let LOGO_IMG = {};
async function loadLogoPictures() {
  const idx = await loadJSON('/data/logos/index.json', {});
  for (const [k, path] of Object.entries(idx)) { try { LOGO_IMG[k] = await loadImage('/data/' + path); } catch { /* the built-in mark stays */ } }
}
function pictureLogo(k, title) {
  const im = LOGO_IMG[k]; if (!im) return null;
  // a wide official logo (a wordmark from Wikidata) keeps its shape, centred in the square
  return { slug: k, title, hex: '#000000', img: im, draw(g, s) { const f = Math.min(s / im.width, s / im.height); g.drawImage(im, (s - im.width * f) / 2, (s - im.height * f) / 2, im.width * f, im.height * f); } };
}
// the mark of a brand named inside a piece of text ("Cursor harness", "Claude Code setup"): the longest fetched name
// that stands as its own words (Nerd 10.12: rows named brands and showed no logo)
function brandIn(text) {
  const low = ` ${String(text || '').toLowerCase().replace(/[^a-z0-9.]+/g, ' ')} `;
  const k = Object.keys(LOGO_IMG).filter(n => low.includes(` ${n.replace(/[^a-z0-9.]+/g, ' ').trim()} `)).sort((a, b) => b.length - a.length)[0];
  return k ? pictureLogo(k, k) : null;
}
function logoOf(name) {
  const k = logoKey(name); if (!k) return null;
  const pic = pictureLogo(k, String(name).trim()); if (pic) return pic;
  const a = LOGO_ALIASES[k] || LOGO_ALIASES[k.replace(/[^a-z0-9 ]/g, '').trim()];
  const slug = a || LOGO_NAMES[k] || LOGO_NAMES[k.replace(/[^a-z0-9]/g, '')];
  if (!slug) return null;
  // a hand-drawn look-alike is never shown (Nerd 04.12: "why is the Slack icon not the real one?"): without a real
  // picture from Google these brands go without a logo; PLAN.drawnLogos brings the old marks back for an offline test
  if (slug.startsWith('@')) return (PLAN && PLAN.drawnLogos && DRAWN[slug.slice(1)]) || null;
  const l = LOGOS[slug]; return l ? { slug, title: l.t, hex: '#' + l.c, path: l.path } : null;
}
// brands Simple Icons leaves out, drawn in their own colours (simplified marks)
const DRAWN = {
  slack: { slug: 'slack', title: 'Slack', hex: '#4A154B', draw(g, s) {
    const u = s / 24, bar = (x, y, w, h, col) => { g.fillStyle = col; roundRect(g, x * u, y * u, w * u, h * u, Math.min(w, h) * u / 2); g.fill(); };
    bar(2, 9.5, 9, 3.6, '#E01E5A'); bar(9.5, 2, 3.6, 9, '#36C5F0'); bar(13, 11, 9, 3.6, '#2EB67D'); bar(11, 13, 3.6, 9, '#ECB22E');
    bar(13.3, 2.6, 3.6, 3.6, '#36C5F0'); bar(17.6, 9.7, 3.6, 3.6, '#2EB67D'); bar(7.2, 17.7, 3.6, 3.6, '#ECB22E'); bar(2.6, 13.3, 3.6, 3.6, '#E01E5A');
  } },
  linkedin: { slug: 'linkedin', title: 'LinkedIn', hex: '#0A66C2', draw(g, s) {
    g.fillStyle = '#0A66C2'; roundRect(g, 0, 0, s, s, s * .18); g.fill();
    g.fillStyle = '#fff'; g.font = `800 ${Math.round(s * .62)}px Inter, Helvetica, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillText('in', s * .5, s * .76);
  } },
  microsoft: { slug: 'microsoft', title: 'Microsoft', hex: '#737373', draw(g, s) {
    const q = s * .46, gap = s * .08; [['#F25022', 0, 0], ['#7FBA00', 1, 0], ['#00A4EF', 0, 1], ['#FFB900', 1, 1]].forEach(([c, x, y]) => { g.fillStyle = c; g.fillRect(x * (q + gap), y * (q + gap), q, q); });
  } },
  openai: { slug: 'openai', title: 'ChatGPT', hex: '#10A37F', draw(g, s) {
    // the knot, simplified: six rounded petals around the centre
    g.save(); g.translate(s / 2, s / 2); g.strokeStyle = '#111'; g.lineWidth = s * .09; g.lineCap = 'round';
    for (let i = 0; i < 6; i++) { g.rotate(Math.PI / 3); g.beginPath(); g.ellipse(0, -s * .2, s * .13, s * .26, 0, 0, Math.PI * 2); g.stroke(); }
    g.restore();
  } },
  grok: { slug: 'grok', title: 'Grok', hex: '#000000', draw(g, s) {
    // simplified: a ring cut by a diagonal stroke, white on black
    g.fillStyle = '#000'; roundRect(g, 0, 0, s, s, s * .2); g.fill();
    g.strokeStyle = '#fff'; g.lineCap = 'round'; g.lineWidth = s * .075;
    g.beginPath(); g.arc(s / 2, s / 2, s * .24, Math.PI * .95, Math.PI * 2.55); g.stroke();
    g.beginPath(); g.moveTo(s * .3, s * .74); g.lineTo(s * .74, s * .26); g.stroke();
  } },
  teams: { slug: 'teams', title: 'Microsoft Teams', hex: '#5059C9', draw: (g, s) => letterMark(g, s, 'T', '#5059C9') },
  outlook: { slug: 'outlook', title: 'Outlook', hex: '#0078D4', draw: (g, s) => letterMark(g, s, 'O', '#0078D4') },
  excel: { slug: 'excel', title: 'Excel', hex: '#217346', draw: (g, s) => letterMark(g, s, 'X', '#217346') },
  word: { slug: 'word', title: 'Word', hex: '#2B579A', draw: (g, s) => letterMark(g, s, 'W', '#2B579A') },
  canva: { slug: 'canva', title: 'Canva', hex: '#00C4CC', draw: (g, s) => letterMark(g, s, 'C', '#00C4CC', true) },
  capcut: { slug: 'capcut', title: 'CapCut', hex: '#000000', draw: (g, s) => letterMark(g, s, 'CC', '#000000') },
};
function letterMark(g, s, letters, col, round) {
  g.fillStyle = col; roundRect(g, 0, 0, s, s, round ? s / 2 : s * .2); g.fill();
  g.fillStyle = '#fff'; g.font = `800 ${Math.round(s * (letters.length > 1 ? .42 : .58))}px Inter, Helvetica, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(letters, s / 2, s * .54);
}
// the mark alone, s x s, at (x, y) top-left
function drawLogoMark(g, logo, x, y, s, col) {
  g.save(); g.translate(x, y);
  if (logo.draw) logo.draw(g, s);
  else { g.scale(s / 24, s / 24); g.fillStyle = col || logo.hex; g.fill(logo.path); }
  g.restore();
}
// an app tile: the mark on a white rounded square with a soft shadow (as apps sit on a phone or in Lera's diagrams)
function drawLogoTile(g, logo, cx, cy, size, opt = {}) {
  g.save();
  if (!opt.flat) shadow(g, size * .28, size * .1, .16);
  g.fillStyle = opt.fill || '#fff'; roundRect(g, cx - size / 2, cy - size / 2, size, size, size * .24); g.fill(); noShadow(g);
  g.strokeStyle = 'rgba(0,0,0,.06)'; g.lineWidth = Math.max(1, size * .015); g.stroke();
  const m = size * (logo.draw ? .62 : .56);
  drawLogoMark(g, logo, cx - m / 2, cy - m / 2, m);
  g.restore();
}
