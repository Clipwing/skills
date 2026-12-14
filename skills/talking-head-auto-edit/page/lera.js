// Lera's look for the Clean stack (Nerd 09.12, her video "Claude just cracked abc", strong on every platform):
// wide white cards with few, large words that build on the words that say them.
//  - list: numbered rows, one white pill each, landing on their word; the hero row turns dark with its note
//  - article: the real quote set as text (source mark, name, date), highlighted word by word as it is read aloud
//  - big: a number with its picture (pages, people...), the unit beside it, a source line and a stamp
//  - meter with values: false: an illustration in ink, never red, marked "illustrative"
//  - heads: [{at, head}] on any stacked beat changes the header while the card stays (the story moves on, the card
//    keeps building)
// two limes (Nerd 11.12): the cards' marker (colors.mark, deeper, with the ink outline below) and the captions' own
// (captions.mark, the light lime they always had, no outline)
const MARK = () => (typeof STYLE !== 'undefined' && STYLE?.colors?.mark) || '#C6EE2B';
const CAP_MARK = () => (typeof PLAN !== 'undefined' && PLAN.captions?.mark) || (typeof STYLE !== 'undefined' && STYLE?.captions?.mark) || '#D9F45B';
function lerpColor(a, b, k) {
  const h = x => [1, 3, 5].map(i => parseInt(x.slice(i, i + 2), 16)), A = h(a), B = h(b);
  return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * clamp(k)).toString(16).padStart(2, '0')).join('');
}

// the marker's edge (Nerd 11.12, option D): in Lera's look every fill in the marker colour gets a thin ink outline, so
// the lime reads on white and grey
(() => { const P = CanvasRenderingContext2D.prototype, f0 = P.fill;
  const isMark = g => typeof g.fillStyle === 'string' && g.fillStyle.toLowerCase() === MARK().toLowerCase()
    && typeof PLAN !== 'undefined' && (PLAN.style || 'clean') === 'clean' && typeof V !== 'undefined' && V;
  P.fill = function (...a) {
    f0.apply(this, a);
    if (isMark(this)) { this.save(); this.strokeStyle = '#121212'; this.lineWidth = 2.5 * U; this.shadowColor = 'transparent'; this.setLineDash([]); this.stroke(...a.filter(x => typeof x !== 'string')); this.restore(); }
  };
})();
const LERA = () => STK() && V && !(typeof isSplitLook === 'function' && isSplitLook());

// ---------------------------------------------------------------- list as rows
function leraList(g, t, b) {
  const items = b.items || [], cw = CW * .88, rh = 104 * U, gap = 20 * U, fs = 44 * U, n = items.length;
  const hero = typeof b.highlight === 'number' ? b.highlight : items.findIndex(it => it.hero);
  const at = (it, i) => it.at ?? (b.start + .3 + i * .8), ch = n * rh + (n - 1) * gap + 8 * U, c = clear(L.card);
  items.forEach((it, i) => {
    const a = at(it, i), k = eOut5(prog(t, a - .08, .32)); if (k <= 0) return;
    const y = i * (rh + gap), dark = i === hero, hk = dark ? eOut(prog(t, a, .35)) : 0;
    c.save(); c.globalAlpha = k; c.translate(0, (1 - k) * 18 * U);
    shadow(c, 18 * U, 6 * U, .07); c.fillStyle = dark ? lerpColor('#FFFFFF', C.ink, hk) : '#FFFFFF'; roundRect(c, 0, y, cw, rh, 18 * U); c.fill(); noShadow(c);
    if (!dark) { c.strokeStyle = 'rgba(0,0,0,.06)'; c.lineWidth = 2 * U; roundRect(c, 1, y + 1, cw - 2, rh - 2, 18 * U); c.stroke(); }
    const bx = 34 * U + 26 * U, by = y + rh / 2;
    c.fillStyle = dark ? lerpColor('#EFEEEB', C.yellow, hk) : '#EFEEEB'; roundRect(c, bx - 26 * U, by - 26 * U, 52 * U, 52 * U, 12 * U); c.fill();
    c.fillStyle = dark && hk > .5 ? C.ink : C.ink2; c.font = font(26 * U, 800); c.textAlign = 'center'; c.textBaseline = 'alphabetic';
    txt(c, dark && it.mark !== false ? (it.badge || '+') : String(i + 1), bx, midBase(c, by));
    const lg = it.logo ? logoOf(it.logo) : brandIn(it.text), lx = lg ? 66 * U : 0;
    if (lg) drawLogoTile(c, lg, bx + 26 * U + 30 * U + 25 * U, by, 50 * U, { flat: true });
    let noteW = 0;
    if (it.note) { c.font = font(26 * U, 600); noteW = c.measureText(it.note).width + 30 * U; }
    const tx = bx + 26 * U + 30 * U + lx, f = fitWrap(c, it.text || '', cw - tx - 30 * U - noteW, fs, 700, SANS, 1, 24 * U);
    c.font = font(f.size, 700); c.fillStyle = dark ? lerpColor(C.ink, '#FFFFFF', hk) : C.ink; c.textAlign = 'left'; txt(c, f.lines[0], tx, midBase(c, by));
    if (it.note) { c.globalAlpha = k * eOut(prog(t, a + .3, .4)); c.font = font(26 * U, 600); c.fillStyle = dark ? 'rgba(255,255,255,.75)' : C.mute; c.textAlign = 'right'; txt(c, it.note, cw - 30 * U, midBase(c, by)); }
    c.restore();
  });
  gl3d(g, G => drawCard(G, L.card, cw, ch, { ...pose(t, b, { flat: true }), shadow: 0 }));
}

// ---------------------------------------------------------------- the quote of a real article, as text
const norm = w => String(w).toLowerCase().replace(/[’']/g, "'").replace(/[^a-z0-9а-яё'%$.+-]/gi, '').replace(/^[.'-]+|[.'-]+$/g, '');
function quoteTimes(b, toks) {   // when each word of the quote is said, if the presenter reads it (else null)
  if (b._qt !== undefined) return b._qt;
  const said = (typeof WORDS !== 'undefined' ? WORDS : []).filter(w => w.s >= b.start - .3 && w.s < b.end + .3), out = toks.map(() => null);
  let j = 0, hit = 0;
  for (const w of said) {
    const n = norm(w.w); if (!n) continue;
    for (let k = j; k < Math.min(toks.length, j + 4); k++) if (norm(toks[k]) === n) { out[k] = w.s; j = k + 1; hit++; break; }
  }
  if (hit < Math.max(3, toks.length * .35)) return (b._qt = null);
  for (let i = 0; i < out.length; i++) if (out[i] == null) out[i] = out[i - 1] ?? b.start;   // words between take the last time
  return (b._qt = out);
}
function leraArticle(g, t, b) {
  const text = String(b.quote_text || '').trim(), cw = CW * .9, pad = 44 * U, iw = cw - pad * 2, c = clear(L.card);
  const quoted = !!b.quoted,   // curly quotes only on words checked verbatim; her retelling reads as "… says X."
        body = quoted ? `“${text}”` : text, toks = body.split(/\s+/).filter(Boolean);
  // the type as large as fits five lines
  let fs = 50 * U, lines;
  for (;;) {
    c.font = font(fs, 500); lines = []; let cur = [];
    toks.forEach((w, i) => { const tryW = c.measureText([...cur.map(x => toks[x]), w].join(' ')).width; if (cur.length && tryW > iw) { lines.push(cur); cur = []; } cur.push(i); });
    if (cur.length) lines.push(cur);
    if (lines.length <= 5 || fs <= 30 * U) break; fs *= .94;
  }
  // the page's own headline as it looks on the site (shoot_page.mjs head.png), between the source line and the quote:
  // the article reads as the real page, not as text we typed (Nerd 10.12: "beautifully made articles")
  const hi = b.head_img && !blankImg(IMG[b.head_img]) && IMG[b.head_img], hdH = hi ? Math.min(iw * hi.height / hi.width, 300 * U) + 26 * U : 0;
  const ti = b.top_img && !blankImg(IMG[b.top_img]) && IMG[b.top_img], tiH = ti ? iw * ti.height / ti.width : 0;   // the site's own bar (its logo)
  const lh = fs * 1.36, topH = (ti ? tiH + 24 * U : (b.site || b.date) ? 58 * U : 8 * U) + hdH, sayH = b.speaker ? lh : 0, ch = pad + topH + lines.length * lh + sayH + pad * .8;
  cardBase(c, cw, ch, { r: 22 * U });
  // the source: its mark, its name, the date
  const lg = b.site && !ti ? logoOf(b.site) : null; let x = pad;
  if (ti) { c.save(); roundRect(c, pad, pad, iw, tiH, 12 * U); c.clip(); c.drawImage(ti, pad, pad, iw, tiH); c.restore(); }   // the site as it shows itself: its bar instead of our row
  else if (lg) { drawLogoTile(c, lg, pad + 17 * U, pad + 17 * U, 34 * U, { flat: true }); x += 48 * U; }
  if (!ti) c.font = font(26 * U, 700), c.fillStyle = C.ink, c.textAlign = 'left', c.textBaseline = 'alphabetic', txt(c, b.site || '', x, midBase(c, pad + 17 * U));
  if (b.date && !ti) { const sw = c.measureText(b.site || '').width; c.font = font(26 * U, 500); c.fillStyle = C.mute; txt(c, ` · ${b.date}`, x + sw, midBase(c, pad + 17 * U)); }
  if (hi) {
    const ih = hdH - 26 * U, iy = pad + (ti ? tiH + 24 * U : 50 * U), hk = eOut(prog(t, b.start - .02, .35));
    c.save(); c.globalAlpha = hk; roundRect(c, pad, iy, iw, ih, 12 * U); c.clip();
    const sc = iw / hi.width; c.drawImage(hi, pad, iy, iw, hi.height * sc); c.restore();
    c.fillStyle = '#ECEAE5'; c.fillRect(pad, iy + ih + 12 * U, iw, 2 * U);
  }
  // the highlight follows her voice when she reads the quote; otherwise it sweeps over the marked words once
  // `mark` lights the phrase where it stands, never each of its words wherever it comes (Lera 12.12: every "to" was lit)
  const times = quoteTimes(b, toks), mw = String(b.mark || '').split(/\s+/).map(norm).filter(Boolean);
  let m0 = -1; if (mw.length) for (let i = 0; i + mw.length <= toks.length && m0 < 0; i++) if (mw.every((w, k) => norm(toks[i + k]) === w)) m0 = i;
  if (m0 < 0) mw.length = 0;   // a phrase not in the quote: the whole quote sweeps, as with no mark
  const inMark = i => !mw.length || (i >= m0 && i < m0 + mw.length);
  const lit = i => times ? eOut(prog(t, times[i] - .05, .18)) : (inMark(i) ? eIO(prog(t, b.start + (mw.length ? .6 : .8) + i * (mw.length ? .04 : .05), mw.length ? .3 : .25)) : 0);
  c.font = font(fs, 500); const sp = c.measureText(' ').width;
  lines.forEach((ln, li) => {
    let lx = pad; const y = pad + topH + li * lh + lh / 2;
    ln.forEach(i => {
      const w = toks[i], ww = c.measureText(w).width, k = lit(i);
      if (k > 0) { c.save(); c.fillStyle = MARK(); const ext = (i !== ln[ln.length - 1] && lit(i + 1) > .5) ? sp : 0; c.fillRect(lx - 3 * U, y - fs * .62, (ww + 6 * U + ext) * k, fs * 1.18); c.restore(); }
      c.fillStyle = C.ink; c.textAlign = 'left'; c.textBaseline = 'alphabetic'; txt(c, w, lx, midBase(c, y)); lx += ww + sp;
    });
  });
  if (b.speaker) { c.font = font(fs * .78, 500); c.fillStyle = C.ink2; c.textAlign = 'left'; txt(c, `— ${b.speaker}`, pad, midBase(c, pad + topH + lines.length * lh + lh * .45)); }
  gl3d(g, G => drawCard(G, L.card, cw, ch, pose(t, b, { flat: true })));
}

// ---------------------------------------------------------------- a number with its picture, unit, source and stamp
function drawIcon(c, kind, x, y, s, k) {   // simple line pictures, drawn in ink
  c.save(); c.strokeStyle = C.ink2; c.fillStyle = '#fff'; c.lineWidth = 3 * U; c.lineJoin = 'round';
  if (kind === 'pages' || kind === 'doc') {
    const n = kind === 'doc' ? 1 : 1 + Math.round(4 * k), w = s * .72, h = s;
    for (let i = n - 1; i >= 0; i--) { const o = i * 9 * U; c.beginPath(); c.rect(x + o, y + o, w, h); c.fill(); c.stroke(); }
    c.strokeStyle = '#C9C6C0'; c.lineWidth = 2.5 * U; for (let l = 0; l < 5; l++) { c.beginPath(); c.moveTo(x + w * .18, y + h * (.22 + l * .13)); c.lineTo(x + w * (l === 4 ? .55 : .82), y + h * (.22 + l * .13)); c.stroke(); }
  } else if (kind === 'people') {
    const n = 1 + Math.round(2 * k);
    for (let i = n - 1; i >= 0; i--) { const cx = x + s * .35 + i * s * .28; c.beginPath(); c.arc(cx, y + s * .32, s * .17, 0, 7); c.fill(); c.stroke(); c.beginPath(); c.arc(cx, y + s * .95, s * .32, Math.PI, 0); c.fill(); c.stroke(); }
  } else if (kind === 'clock') {
    c.beginPath(); c.arc(x + s / 2, y + s / 2, s * .45, 0, 7); c.fill(); c.stroke(); const a = -Math.PI / 2 + k * Math.PI * 2;
    c.beginPath(); c.moveTo(x + s / 2, y + s / 2); c.lineTo(x + s / 2 + Math.cos(a) * s * .32, y + s / 2 + Math.sin(a) * s * .32); c.moveTo(x + s / 2, y + s / 2); c.lineTo(x + s / 2, y + s * .25); c.stroke();
  } else if (kind === 'money') {
    for (let i = Math.round(3 * k); i >= 0; i--) { c.beginPath(); c.ellipse(x + s / 2, y + s * .8 - i * s * .16, s * .42, s * .13, 0, 0, 7); c.fill(); c.stroke(); }
  }
  c.restore();
}
function leraBig(g, t, b) {
  if (b.kicker) return leraHook(g, t, b);
  const cw = CW * .9, pad = 44 * U, c = clear(L.card), src = b.source ? 60 * U : 0, ch = pad + src + 400 * U + pad * .9;   // as tall as the stack's slot (Nerd 10.12: no thin strips on an empty sheet)
  cardBase(c, cw, ch, { r: 22 * U });
  if (b.source) { c.font = font(32 * U, 600); c.fillStyle = C.mute; c.textAlign = 'left'; c.textBaseline = 'alphabetic'; txt(c, b.source, pad, midBase(c, pad + 16 * U)); }
  const k = eOut(prog(t, b.start + .15, b.count ?? 1.4)), y0 = pad + src, icon = b.icon && b.icon !== 'none';
  if (icon) drawIcon(c, b.icon, pad + 4 * U, y0 + 40 * U, 260 * U, k);
  const v = b.value != null && isYear(b) ? String(b.value) : b.value != null ? (b.prefix || '') + fmtNum((b.from ?? 0) + (b.value - (b.from ?? 0)) * k, b.decimals || 0) + (b.suffix || '') : (b.text || '');
  const nx = pad + (icon ? 300 * U : 0), room = cw - nx - pad;
  c.font = font(64 * U, 700); const uw = b.unit ? c.measureText(b.unit).width + 18 * U : 0;
  const s = fitFont(c, v, room - uw, 270 * U, 800); c.font = font(s, 800); c.fillStyle = b.color || C.ink; c.textAlign = 'left'; c.textBaseline = 'alphabetic';
  const ny = y0 + 250 * U; txt(c, v, nx, ny);
  if (b.unit) { const vw = c.measureText(v).width; c.font = font(64 * U, 700); c.fillStyle = C.ink; txt(c, b.unit, nx + vw + 18 * U, ny); }
  if (b.label) { c.font = font(fitFont(c, b.label, cw - nx - pad, 44 * U, 600), 600); c.fillStyle = C.mute; txt(c, b.label, nx, ny + 84 * U); }
  if (b.strike && t > b.strike) { const sk = eIO(prog(t, b.strike, .3)); c.font = font(s, 800); const w = c.measureText(v).width; c.strokeStyle = C.red; c.lineWidth = 12 * U; c.lineCap = 'round'; c.beginPath(); c.moveTo(nx, ny - s * .32); c.lineTo(nx + w * sk, ny - s * .32); c.stroke(); }
  const st = b.stamp && (typeof b.stamp === 'string' ? { text: b.stamp } : b.stamp);
  if (st && st.text) {   // a rubber stamp thumps on at its word
    const a = st.at ?? (b.start + 1.6), sk = prog(t, a, .22); if (sk > 0) {
      const sc = 1 + (1 - eOut(sk)) * .6; c.save(); c.translate(cw - pad - 170 * U, ch - pad - 6 * U); c.rotate(-.1); c.scale(sc, sc); c.globalAlpha = eOut(sk);
      c.font = font(40 * U, 900); const tw = c.measureText(st.text.toUpperCase()).width; c.strokeStyle = st.color || C.red; c.fillStyle = st.color || C.red; c.lineWidth = 5 * U;
      roundRect(c, -tw / 2 - 18 * U, -32 * U, tw + 36 * U, 62 * U, 8 * U); c.stroke(); c.textAlign = 'center'; c.textBaseline = 'middle'; txt(c, st.text.toUpperCase(), 0, 2 * U); c.restore();
    }
  }
  gl3d(g, G => drawCard(G, L.card, cw, ch, pose(t, b, { flat: true })));
}

// ---------------------------------------------------------------- an illustration in bars: ink, never red
function leraMeter(g, t, b) {
  const bars = b.bars || [], cw = CW * .9, pad = 44 * U, rowH = (bars.length <= 2 ? 200 : bars.length <= 3 ? 170 : 140) * U, head = 76 * U, ch = pad + head + bars.length * rowH, c = clear(L.card);
  cardBase(c, cw, ch, { r: 22 * U });
  c.font = font(30 * U, 600); c.fillStyle = C.mute; c.textBaseline = 'alphabetic'; c.textAlign = 'left'; txt(c, b.title || '', pad, midBase(c, pad + 16 * U));
  c.textAlign = 'right'; txt(c, b.tag || 'illustrative', cw - pad, midBase(c, pad + 16 * U));
  const hero = typeof b.hero === 'number' ? b.hero : 0;
  bars.forEach((x, i) => {
    const a = x.at ?? (b.start + .3 + i * .8), k = eIO(prog(t, a - .1, x.dur || 1.2)), v = clamp(x.value ?? 1) * k, y = pad + head + i * rowH + 20 * U;
    const lf = rowH / U >= 170 ? 54 : 46; c.font = font(fitFont(c, x.label || '', cw - pad * 2 - (x.note ? 220 * U : 0), lf * U, 700), 700); c.fillStyle = C.ink; c.textAlign = 'left'; txt(c, x.label || '', pad, midBase(c, y + 6 * U));
    if (x.note) { c.font = font(32 * U, 600); c.fillStyle = C.mute; c.textAlign = 'right'; txt(c, x.note, cw - pad, midBase(c, y)); }
    const by = y + 50 * U, bw = cw - pad * 2, bh = Math.min(64 * U, rowH * .34);
    c.fillStyle = '#F0EFEC'; roundRect(c, pad, by, bw, bh, 14 * U); c.fill();
    if (k > 0) { c.fillStyle = x.color || (i === hero ? C.ink : MARK()); roundRect(c, pad, by, Math.max(14 * U, bw * v), bh, 10 * U); c.fill(); }
  });
  gl3d(g, G => drawCard(G, L.card, cw, ch, pose(t, b, { flat: true })));
}

// ---------------------------------------------------------------- a chain of 4+ steps as rows (a tall arrow chain
// shrank into small print in the stack, 09.12): the step being said is dark, the ones said stay white with a tick
function leraFlow(g, t, b) {
  const steps = b.steps || [], n = steps.length, cw = CW * .88, rh = (n > 5 ? 84 : 96) * U, gap = (n > 5 ? 14 : 18) * U, fs = (n > 5 ? 38 : 42) * U;
  const at = (s, i) => s.at ?? (b.start + .3 + i * .8), ch = n * rh + (n - 1) * gap + 8 * U, c = clear(L.card);
  steps.forEach((s, i) => {
    const a = at(s, i), k = eOut5(prog(t, a - .08, .3)); if (k <= 0) return;
    const nextAt = i < n - 1 ? at(steps[i + 1], i + 1) : Infinity, on = t < nextAt - .08, hk = on ? eOut(prog(t, a, .25)) : 1 - eOut(prog(t, nextAt - .08, .25));
    const y = i * (rh + gap), by = y + rh / 2;
    c.save(); c.globalAlpha = k; c.translate(0, (1 - k) * 16 * U);
    shadow(c, 16 * U, 6 * U, .07); c.fillStyle = lerpColor('#FFFFFF', C.ink, hk); roundRect(c, 0, y, cw, rh, 18 * U); c.fill(); noShadow(c);
    const bx = 60 * U;
    c.fillStyle = lerpColor('#EFEEEB', MARK(), hk); roundRect(c, bx - 24 * U, by - 24 * U, 48 * U, 48 * U, 12 * U); c.fill();
    if (!on) drawTick(c, bx, by, 11 * U, 1, C.green, false);
    else { c.fillStyle = C.ink; c.font = font(24 * U, 800); c.textAlign = 'center'; c.textBaseline = 'alphabetic'; txt(c, String(i + 1), bx, midBase(c, by)); }
    const lg = s.logo ? logoOf(s.logo) : brandIn(s.text), lx = lg ? 62 * U : 0;
    if (lg) drawLogoTile(c, lg, bx + 24 * U + 28 * U + 23 * U, by, 46 * U, { flat: true });
    const tx = bx + 24 * U + 28 * U + lx, f = fitWrap(c, s.text || '', cw - tx - 30 * U, fs, 700, SANS, 1, 22 * U);
    c.font = font(f.size, 700); c.fillStyle = lerpColor(C.ink, '#FFFFFF', hk); c.textAlign = 'left'; txt(c, f.lines[0], tx, midBase(c, by));
    c.restore();
  });
  gl3d(g, G => drawCard(G, L.card, cw, ch, { ...pose(t, b, { flat: true }), shadow: 0 }));
}

// ---------------------------------------------------------------- say: a short line back on the presenter
// (Lera 09.12: "And nobody can check.", "But there are no proofs out yet.", "It's checking them."): 0.7-2 s between
// two cards, the line big over the full-frame presenter, each word lighting up as it is said, the `mark` word(s) on
// the lime band. The captions hide under it. Never a blur under it (Nerd 03.12) unless the plan says vfx.saysBlur.
OVER.say = function (g, t, b) {
  if (t < b.start - .05 || t > b.end + .05) return;
  const ws0 = (typeof WORDS !== 'undefined' ? WORDS : []).filter(w => w.s >= b.start - .15 && w.s < b.end - .05);
  const words = ws0.length ? ws0.map(w => ({ w: String(w.w).trim(), s: w.s })) : String(b.text || '').split(/\s+/).filter(Boolean).map((w, i) => ({ w, s: b.start + i * .25 }));
  if (!words.length) return;
  const marks = String(b.mark || '').toLowerCase().split(/\s+/).map(norm).filter(Boolean), isMark = w => marks.includes(norm(w));
  const size = (b.size || 92) * U, maxW = W * .86, lh = size * 1.16;
  g.save(); g.font = font(size, 800); const sp = g.measureText(' ').width;
  const lines = []; let cur = [], cw = 0;
  words.forEach(x => { const ww = g.measureText(x.w).width, end = cur.length && /[.!?]$/.test(cur[cur.length - 1].w);   // a new sentence starts a new line
    if (cur.length && (end || cw + sp + ww > maxW)) { lines.push(cur); cur = []; cw = 0; } cur.push({ ...x, ww }); cw += (cw ? sp : 0) + ww; });
  if (cur.length) lines.push(cur);
  // one line at a time (Lera 11.12: "сабы должны быть в одну строку", a `say` wrapped to three): the line being said
  const li = Math.max(0, lines.reduce((m, ln, i) => (t >= ln[0].s - .06 ? i : m), 0)), shown = [lines[li]];
  const env = 1 - eIn(prog(t, b.end - .12, .12)) * (li === lines.length - 1 ? 1 : 0);
  let y = b.y ? H * b.y : (typeof capY === 'function' ? capY(t, size * 1.2, .66) : H * .66);
  y = Math.min(y, H * .9);
  g.textBaseline = 'middle'; g.textAlign = 'left';
  shown.forEach(ln => {
    let x = W / 2 - (ln.reduce((a, q) => a + q.ww, 0) + sp * (ln.length - 1)) / 2;
    ln.forEach(q => {
      const on = eOut(prog(t, q.s - .06, .14)), mk = isMark(q.w);
      g.save(); g.globalAlpha = env * (.45 + .55 * on);
      if (mk && on > 0) { g.fillStyle = CAP_MARK(); roundRect(g, x - size * .1, y - size * .6, (q.ww + size * .2) * on, size * 1.16, size * .1); g.fill(); }
      if (mk && on > .5) g.fillStyle = C.ink;
      else { g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = 18 * U; g.shadowOffsetY = 3 * U; g.fillStyle = '#fff'; }
      txt(g, q.w, x, y + size * .03); g.restore(); x += q.ww + sp;
    });
    y += lh;
  });
  g.restore();
};

// ---------------------------------------------------------------- the hook card (Lera's "Claude just cracked")
// `big` with `kicker` ({text, logo} or a string): the kicker line with the brand's mark, a white tile with the thing
// itself in big serif ("a + b = c"), `crack: t` splits the tile on its word, `label` lands on the lime band under it.
function leraHook(g, t, b) {
  const kk = typeof b.kicker === 'string' ? { text: b.kicker } : (b.kicker || {}), cw = CW * .9, c = clear(L.card);
  const tileW = cw * .86, tileH = 250 * U, top = 80 * U, labH = b.label ? 90 * U : 0, ch = top + tileH + labH + 30 * U;
  // kicker: the mark and the line, bold name, the rest grey ("Claude just cracked")
  const lg = kk.logo ? logoOf(kk.logo) : brandIn(kk.text), kt = String(kk.text || ''), first = kk.bold || (kk.logo ? String(kk.logo) : '');
  c.font = font(34 * U, 700); const rest = first && kt.toLowerCase().startsWith(first.toLowerCase()) ? kt.slice(first.length) : kt, bw = first && rest !== kt ? c.measureText(first).width : 0;
  c.font = font(34 * U, 500); const rw = c.measureText(rest).width, total = (lg ? 52 * U : 0) + bw + rw;
  let x = cw / 2 - total / 2; const ky = 30 * U, kv = eOut(prog(t, b.start - .05, .35));
  c.save(); c.globalAlpha = kv;
  if (lg) { drawLogoTile(c, lg, x + 18 * U, ky, 38 * U, { flat: true, bare: true }); x += 52 * U; }
  c.textBaseline = 'alphabetic'; c.textAlign = 'left';
  if (bw) { c.font = font(34 * U, 700); c.fillStyle = C.ink; txt(c, first, x, midBase(c, ky)); x += bw; }
  c.font = font(34 * U, 500); c.fillStyle = C.mute; txt(c, rest, x, midBase(c, ky)); c.restore();
  // the tile, landing; on `crack` it splits along a zigzag and the halves tilt apart
  const tk = eOut5(prog(t, b.start + .1, .4)), cr = b.crack != null ? eOut(prog(t, b.crack, .35)) : 0;
  const tx = (cw - tileW) / 2, ty = top, text = String(b.text || b.value || '');
  const drawTile = (clipFn, dx, rot) => {
    c.save(); c.globalAlpha = tk; c.translate(tx + tileW / 2 + dx, ty + tileH / 2 + (1 - tk) * 24 * U); c.rotate(rot); c.translate(-tileW / 2, -tileH / 2);
    if (clipFn) { c.beginPath(); clipFn(); c.clip(); }
    shadow(c, 30 * U, 10 * U, .12); c.fillStyle = '#fff'; roundRect(c, 0, 0, tileW, tileH, 22 * U); c.fill(); noShadow(c);
    const s = fitFont(c, text, tileW - 80 * U, 150 * U, 700, SERIF); c.font = `italic 700 ${s}px ${SERIF}`; c.fillStyle = C.ink; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(text, tileW / 2, tileH / 2 + s * .04); c.restore();
  };
  if (cr <= 0) drawTile(null, 0, 0);
  else {
    const zig = [[.52, -.05], [.47, .3], [.56, .55], [.49, 1.05]].map(([px, py]) => [px * tileW, py * tileH]);
    const left = () => { c.moveTo(-20 * U, -20 * U); zig.forEach(([px, py]) => c.lineTo(px, py)); c.lineTo(-20 * U, tileH + 20 * U); c.closePath(); };
    const right = () => { c.moveTo(tileW + 20 * U, -20 * U); zig.forEach(([px, py]) => c.lineTo(px, py)); c.lineTo(tileW + 20 * U, tileH + 20 * U); c.closePath(); };
    drawTile(left, -14 * U * cr, -.035 * cr); drawTile(right, 14 * U * cr, .03 * cr);
  }
  if (b.label) {   // the lime band under the tile
    const lk = eOut(prog(t, b.label_at ?? (b.start + .7), .3)); c.font = font(36 * U, 700); const lw = c.measureText(b.label).width + 36 * U, ly = top + tileH + 54 * U;
    c.save(); c.globalAlpha = lk; c.fillStyle = MARK(); roundRect(c, cw / 2 - lw / 2, ly - 30 * U, lw * eOut(lk), 60 * U, 8 * U); c.fill();
    c.fillStyle = C.ink; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; txt(c, b.label, cw / 2, midBase(c, ly)); c.restore();
  }
  gl3d(g, G => drawCard(G, L.card, cw, ch, { ...pose(t, b, { flat: true }), shadow: 0 }));
}

// ---------------------------------------------------------------- compare: two columns of rows under their titles
// (09.12: the two stacked compare cards read small in the stack): each side a title pill with its tone, then its
// points as white rows landing on their words; the bad side's rows grey, the good side's ink
function leraCompare(g, t, b) {
  const sides = [b.left || {}, b.right || {}], cw = CW * .9, gap = 24 * U, colW = (cw - gap) / 2, rh = 140 * U, rg = 18 * U, fs = 50 * U;
  const n = Math.max(1, ...sides.map(s => (s.items || []).length)), headH = 110 * U, ch = headH + 18 * U + n * rh + (n - 1) * rg + 8 * U, c = clear(L.card);
  const tone = (s, i) => s.tone || (b.neutral ? 'neutral' : i ? 'bad' : 'good');
  sides.forEach((s, i) => {
    const x = i * (colW + gap), tn = tone(s, i), col = tn === 'good' ? C.green : tn === 'bad' ? C.red : C.ink, hk = eOut(prog(t, s.at ?? (b.start + i * .5), .3));
    c.save(); c.globalAlpha = hk;
    c.fillStyle = tn === 'good' ? C.ink : '#FFFFFF'; roundRect(c, x, 0, colW, headH, 18 * U); c.fill();
    if (tn !== 'good') { c.strokeStyle = 'rgba(0,0,0,.08)'; c.lineWidth = 2 * U; roundRect(c, x + 1, 1, colW - 2, headH - 2, 18 * U); c.stroke(); }
    const lg = s.logo ? logoOf(s.logo) : brandIn(s.title); let tx = x + 28 * U;
    if (lg) { drawLogoTile(c, lg, tx + 28 * U, headH / 2, 56 * U, { flat: true }); tx += 72 * U; }
    else { c.fillStyle = tn === 'good' ? MARK() : col; c.beginPath(); c.arc(tx + 8 * U, headH / 2, 8 * U, 0, 7); c.fill(); tx += 28 * U; }
    const f = fitWrap(c, s.title || '', x + colW - 24 * U - tx, 50 * U, 800, SANS, 1, 28 * U); c.font = font(f.size, 800);
    c.fillStyle = tn === 'good' ? '#fff' : C.ink; c.textAlign = 'left'; c.textBaseline = 'alphabetic'; txt(c, f.lines[0], tx, midBase(c, headH / 2)); c.restore();
    (s.items || []).forEach((it, j) => {
      const k = eOut5(prog(t, (it.at ?? (b.start + .6 + j * .7)) - .08, .3)); if (k <= 0) return;
      const y = headH + 18 * U + j * (rh + rg);
      c.save(); c.globalAlpha = k; c.translate(0, (1 - k) * 14 * U);
      shadow(c, 14 * U, 5 * U, .06); c.fillStyle = '#fff'; roundRect(c, x, y, colW, rh, 16 * U); c.fill(); noShadow(c);
      const f2 = fitWrap(c, it.text || '', colW - 48 * U, fs, 700, SANS, 2, 30 * U); c.font = font(f2.size, 700); c.fillStyle = tn === 'bad' ? C.ink2 : C.ink; c.textAlign = 'left';
      f2.lines.forEach((ln, li) => txt(c, ln, x + 24 * U, midBase(c, y + rh / 2 + (li - (f2.lines.length - 1) / 2) * f2.size * 1.12)));
      c.restore();
    });
  });
  gl3d(g, G => drawCard(G, L.card, cw, ch, { ...pose(t, b, { flat: true }), shadow: 0 }));
}

// ---------------------------------------------------------------- before / after as two wide rows
// the before row white, its words struck through when the after row lands dark under it with its lime tag
function leraBA(g, t, b) {
  const bf = b.before || {}, af = b.after || {}, cw = CW * .9, rh = 230 * U, gap = 26 * U, ch = rh * 2 + gap + 8 * U, c = clear(L.card);
  // the before row is struck through only when the words call for it (`cue_word`: "replaced", "dead"), Nerd 10.12
  const aAt = af.at ?? (b.start + Math.min(2, (b.end - b.start) / 2)), ak = eOut5(prog(t, aAt - .08, .32)), bk = eOut5(prog(t, b.start, .3)), st = b.cue_word ? eIO(prog(t, aAt + .1, .35)) : 0;
  const row = (sd, y, dark, k, strike) => {
    if (k <= 0) return;
    c.save(); c.globalAlpha = k; c.translate(0, (1 - k) * 16 * U);
    shadow(c, 16 * U, 6 * U, .07); c.fillStyle = dark ? C.ink : '#fff'; roundRect(c, 0, y, cw, rh, 20 * U); c.fill(); noShadow(c);
    const lab = String(sd.label || (dark ? 'After' : 'Before')).toUpperCase(); c.font = font(32 * U, 800); const lw = c.measureText(lab).width + 40 * U;
    c.fillStyle = dark ? MARK() : '#EFEEEB'; roundRect(c, 36 * U, y + 30 * U, lw, 54 * U, 27 * U); c.fill();
    c.fillStyle = C.ink; c.textAlign = 'left'; c.textBaseline = 'alphabetic'; txt(c, lab, 56 * U, midBase(c, y + 57 * U));
    const lg = sd.logo ? logoOf(sd.logo) : brandIn(sd.text); let tx = 36 * U;
    if (lg) { drawLogoTile(c, lg, cw - 80 * U, y + rh / 2, 92 * U, { flat: true }); }
    // the value the row is about ("four", "$20", "3 s") big on its right: it was never drawn, and a row said only
    // "Model counted" / "Reference said" (Lera 12.12: "strange slides: said what?")
    const val = sd.value != null && String(sd.value).trim() ? String(sd.value).trim() : '';
    let vw = 0; if (val && !lg) { const vf = fitWrap(c, val, cw * .42, 110 * U, 800, SANS, 1, 40 * U); c.font = font(vf.size, 800); vw = c.measureText(vf.lines[0]).width + 40 * U;
      c.fillStyle = dark ? MARK() : C.ink; c.textAlign = 'right'; txt(c, vf.lines[0], cw - 40 * U, midBase(c, y + rh * .62)); c.textAlign = 'left'; }
    const f = fitWrap(c, sd.text || '', cw - 72 * U - (lg ? 130 * U : 0) - vw, 76 * U, 800, SANS, 1, 30 * U); c.font = font(f.size, 800);
    c.fillStyle = dark ? '#fff' : (strike > 0 ? lerpColor(C.ink, '#9A968F', strike) : C.ink); const ty = y + rh * .7; txt(c, f.lines[0], tx, midBase(c, ty));
    if (strike > 0) { const w = c.measureText(f.lines[0]).width; c.strokeStyle = C.red; c.lineWidth = 9 * U; c.lineCap = 'round'; c.beginPath(); c.moveTo(tx, ty); c.lineTo(tx + w * strike, ty); c.stroke(); }
    c.restore();
  };
  row(bf, 0, false, bk, st); row(af, rh + gap, true, ak, 0);
  gl3d(g, G => drawCard(G, L.card, cw, ch, { ...pose(t, b, { flat: true }), shadow: 0 }));
}
