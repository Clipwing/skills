// Interfaces at Lera's scale for the Clean 9:16 stack (Nerd 10.12: "why only text visualisations? where are the
// interfaces, the composite screens?"). Each is an app as it looks, wide (~92 % of the frame), with large type, and
// something lands every second on the word that says it: a message streams in, a line is typed, a notification
// drops, a timer runs, a row lands, a real page scrolls. Only in the clean stack (LERA()); 16:9 keeps its scenes.
const UIMONO = 'ui-monospace, "SF Mono", Menlo, monospace';
const UIW = () => CW * .92;

function appBar(c, w, title, logo, dark) {   // the window's title bar: traffic lights, the app's mark and name
  const h = 74 * U;
  c.fillStyle = dark ? '#1C1C1E' : '#F5F4F1'; roundRect(c, 0, 0, w, h, 26 * U); c.fill(); c.fillRect(0, h - 26 * U, w, 26 * U);
  ['#FF5F57', '#FEBC2E', '#28C840'].forEach((col, i) => { c.fillStyle = col; c.beginPath(); c.arc(36 * U + i * 30 * U, h / 2, 9 * U, 0, 7); c.fill(); });
  const lg = logo ? logoOf(logo) : null; c.font = font(28 * U, 700); const tw = c.measureText(title || '').width + (lg ? 46 * U : 0);
  let x = w / 2 - tw / 2;
  if (lg) { drawLogoTile(c, lg, x + 17 * U, h / 2, 34 * U, { flat: true }); x += 46 * U; }
  c.fillStyle = dark ? '#E8E6E1' : C.ink; c.textAlign = 'left'; c.textBaseline = 'alphabetic'; txt(c, title || '', x, midBase(c, h / 2));
  return h;
}

function wrapWords(c, text, maxW) {   // lines of words that fit maxW
  const out = []; let cur = '';
  for (const w of String(text || '').split(/\s+/).filter(Boolean)) { const tr = cur ? cur + ' ' + w : w; if (cur && c.measureText(tr).width > maxW) { out.push(cur); cur = w; } else cur = tr; }
  if (cur) out.push(cur); return out;
}

// ---------------------------------------------------------------- chat: an AI app, the prompt lands, the answer streams
function uiChat(g, t, b) {
  const w = UIW(), pad = 34 * U, fs = 38 * U, lh = fs * 1.32, c = clear(L.card), brand = b.assistant || 'Claude';
  const msgs = (b.messages || []).map((m, i) => ({ ...m, at: m.at ?? (b.start + .3 + i * 1.4) }));
  c.font = font(fs, 500);
  const lay = msgs.map(m => { const me = m.from === 'me', lines = wrapWords(c, m.text, (me ? w * .66 : w - pad * 2 - 30 * U)); return { ...m, me, lines, h: lines.length * lh + 34 * U }; });
  const barH = 74 * U, inputH = 96 * U, gap = 22 * U, body = lay.reduce((a, m) => a + m.h + gap, 0), ch = barH + 26 * U + body + inputH;
  cardBase(c, w, ch, { r: 26 * U });
  appBar(c, w, brand, brand, false);
  let y = barH + 26 * U;
  lay.forEach(m => {
    const k = eOut5(prog(t, m.at - .05, .3)); if (k <= 0) { y += m.h + gap; return; }
    c.save(); c.globalAlpha = k; c.translate(0, (1 - k) * 14 * U); c.font = font(fs, 500);
    if (m.me) {
      const bw = Math.max(...m.lines.map(l => c.measureText(l).width)) + 44 * U, x = w - pad - bw;
      c.fillStyle = '#EDEBE6'; roundRect(c, x, y, bw, m.h, 24 * U); c.fill();
      c.fillStyle = C.ink; c.textAlign = 'left'; m.lines.forEach((l, i) => txt(c, l, x + 22 * U, y + 17 * U + lh * i + fs * .95));
    } else {   // the answer: word by word over its dur, under the assistant's mark
      const words = m.text.split(/\s+/).filter(Boolean), dur = m.dur ?? Math.min(2.6, words.length * .09), shown = Math.ceil(words.length * clamp((t - m.at) / dur));
      const lg = logoOf(brand); if (lg) drawLogoTile(c, lg, pad + 14 * U, y + 26 * U, 30 * U, { flat: true });
      c.fillStyle = C.ink; c.textAlign = 'left'; let n = 0;
      m.lines.forEach((l, i) => { const ws = l.split(' '), vis = ws.slice(0, Math.max(0, shown - n)); n += ws.length; if (vis.length) txt(c, vis.join(' '), pad + 44 * U, y + 17 * U + lh * i + fs * .95); });
    }
    c.restore(); y += m.h + gap;
  });
  // the input bar: typed text if the plan gives `input`, else its placeholder
  const iy = ch - inputH + 14 * U; c.fillStyle = '#F5F4F1'; roundRect(c, pad, iy, w - pad * 2, inputH - 34 * U, 31 * U); c.fill();
  c.font = font(30 * U, 500); c.fillStyle = b.input ? C.ink : C.mute; c.textAlign = 'left';
  const it = b.input ? String(b.input).slice(0, Math.floor(clamp((t - (b.input_at ?? b.start)) / 1.2) * String(b.input).length)) : 'Ask anything';
  txt(c, it, pad + 28 * U, midBase(c, iy + (inputH - 34 * U) / 2));
  c.fillStyle = C.ink; c.beginPath(); c.arc(w - pad - 32 * U, iy + (inputH - 34 * U) / 2, 22 * U, 0, 7); c.fill();
  gl3d(g, G => drawCard(G, L.card, w, ch, pose(t, b, { flat: true })));
}

// ---------------------------------------------------------------- code / terminal: lines typed on their words
const KW = /\b(const|let|var|await|async|for|of|in|return|function|import|from|if|else|def|class|new|export)\b/g;
function uiCode(g, t, b) {
  const w = UIW(), pad = 36 * U, fs = 31 * U, lh = fs * 1.55, c = clear(L.card), term = !!b.terminal;
  const lines = (b.lines || []).map((l, i) => ({ text: String(l.text ?? l), at: l.del ? b.start : (l.at ?? (b.start + .3 + i * .7)), out: !!l.out, del: !!l.del, add: !!l.add }));
  const addAt = (lines.find(l => l.add) || {}).at;
  c.font = `600 ${Math.round(fs)}px ${UIMONO}`;
  const maxW = w - pad * 2 - (term ? 30 * U : 56 * U), rows = lines.map(l => ({ ...l, parts: wrapWords(c, l.text, maxW) }));
  const barH = 74 * U, runH = b.run ? 76 * U : 0, nRows = rows.reduce((a, r) => a + r.parts.length, 0), ch = barH + 30 * U + nRows * lh + runH + 30 * U;
  c.fillStyle = '#121214'; roundRect(c, 0, 0, w, ch, 26 * U); c.fill();
  appBar(c, w, b.title || (term ? 'Terminal' : 'main.ts'), b.logo, true);
  let y = barH + 30 * U, ln = 0;
  rows.forEach(r => {
    const dur = Math.min(1.1, r.text.length * .03), typed = r.del ? r.text.length : Math.floor(r.text.length * clamp((t - r.at) / dur));   // a removed line was there already
    r.parts.forEach(part => {
      ln++;
      const from = r.parts.slice(0, r.parts.indexOf(part)).join(' ').length + (r.parts.indexOf(part) ? 1 : 0), vis = part.slice(0, Math.max(0, typed - from));
      c.font = `600 ${Math.round(fs)}px ${UIMONO}`; c.textBaseline = 'alphabetic';
      // a change, as a diff shows it (Lera 12.12: a wording change as a picture, not two lines of text): the removed
      // line on red, struck once the new one lands; the added line on green
      if (r.del || (r.add && t >= r.at - .05)) { c.fillStyle = r.del ? 'rgba(255,95,87,.22)' : 'rgba(40,200,64,.22)'; c.fillRect(pad * .4, y - lh * .12, w - pad * .8, lh); }
      if (!term && !(r.add && t < r.at - .05)) { c.fillStyle = r.del ? '#FF8A84' : r.add ? '#7EE08F' : 'rgba(255,255,255,.22)'; c.textAlign = 'right'; txt(c, r.del ? '−' : r.add ? '+' : String(ln), pad + 30 * U, y + fs); }
      const x0 = pad + (term ? 0 : 56 * U);
      if (term && part === r.parts[0] && !r.out && t >= r.at - .05) { c.fillStyle = MARK(); c.textAlign = 'left'; txt(c, '$', x0, y + fs); }
      const tx = x0 + (term ? 30 * U : 0);
      if (vis) {   // keywords in lime, strings warm, the rest light
        let x = tx; c.textAlign = 'left';
        for (const tok of vis.split(/(\s+|"[^"]*"?|'[^']*'?)/).filter(s => s !== undefined && s !== '')) {
          c.fillStyle = r.del ? '#FFB3AE' : r.add ? '#BFF5C8' : r.out ? '#9BE39B' : /^["']/.test(tok) ? '#F7B267' : KW.test(tok) ? MARK() : '#E8E6E1'; KW.lastIndex = 0;
          txt(c, tok, x, y + fs); x += c.measureText(tok).width;
        }
      }
      if (t >= r.at && typed < r.text.length && typed >= from && typed <= from + part.length) {   // the caret
        const cx = tx + c.measureText(vis).width + 3 * U; c.fillStyle = MARK(); c.fillRect(cx, y + fs * .1, 4 * U, fs * 1.05);
      }
      if (r.del && addAt != null && vis) { const k = eIO(prog(t, addAt - .1, .35)); if (k > 0) { c.fillStyle = '#FF8A84'; c.fillRect(tx, y + fs * .62, c.measureText(vis).width * k, 3 * U); } }
      y += lh;
    });
  });
  if (b.run) {   // run: a bar fills, the result lands green
    const rk = eIO(prog(t, b.run.at, b.run.dur || 1.2)), ry = ch - runH - 6 * U;
    if (t >= b.run.at - .1) {
      const lbl = '▶ ' + (b.run.label || 'Run'); c.font = font(26 * U, 800); const rw = c.measureText(lbl).width + 40 * U;
      c.fillStyle = MARK(); roundRect(c, pad, ry + 12 * U, rw, 50 * U, 25 * U); c.fill(); c.fillStyle = C.ink; c.textAlign = 'center'; txt(c, lbl, pad + rw / 2, midBase(c, ry + 37 * U));
      const resAt = b.result ? (b.result.at ?? b.run.at + 1.3) : Infinity;
      if (t < resAt) {   // the bar runs until the result takes its place
        c.fillStyle = 'rgba(255,255,255,.12)'; roundRect(c, pad + rw + 22 * U, ry + 31 * U, w - pad * 2 - rw - 22 * U, 12 * U, 6 * U); c.fill();
        c.fillStyle = MARK(); roundRect(c, pad + rw + 22 * U, ry + 31 * U, Math.max(12 * U, (w - pad * 2 - rw - 22 * U) * rk), 12 * U, 6 * U); c.fill();
      }
    }
  }
  if (b.result) {   // the result toast under the editor
    const rk = eOut5(prog(t, b.result.at ?? (b.run ? b.run.at + 1.3 : b.end - 1.2), .3));
    if (rk > 0) { c.save(); c.globalAlpha = rk; c.font = font(30 * U, 700); const tw = c.measureText(b.result.text).width + 90 * U, y2 = ch - 70 * U;
      c.fillStyle = '#1E3A24'; roundRect(c, w - pad - tw, y2 - 32 * U, tw, 60 * U, 30 * U); c.fill(); drawTick(c, w - pad - tw + 32 * U, y2 - 2 * U, 13 * U, 1, '#5BE37A', false);
      c.fillStyle = '#C9F5D2'; c.textAlign = 'left'; txt(c, b.result.text, w - pad - tw + 58 * U, midBase(c, y2 - 2 * U)); c.restore(); }
  }
  gl3d(g, G => drawCard(G, L.card, w, ch, pose(t, b, { flat: true })));
}

// ---------------------------------------------------------------- notifications on a lock screen, dropping on their words
function uiNotify(g, t, b) {
  const w = UIW(), pad = 30 * U, c = clear(L.card), items = (b.items || []).map((it, i) => ({ ...it, at: it.at ?? (b.start + .3 + i * .9) }));
  const nh = 132 * U, gap = 18 * U, top = 170 * U, ch = top + items.length * (nh + gap) + 20 * U;
  const gr = c.createLinearGradient(0, 0, w, ch); gr.addColorStop(0, '#2B2A35'); gr.addColorStop(1, '#4A3F5C');
  c.fillStyle = gr; roundRect(c, 0, 0, w, ch, 30 * U); c.fill();
  c.fillStyle = 'rgba(255,255,255,.92)'; c.font = `300 ${Math.round(96 * U)}px ${SANS}`; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; txt(c, b.time || '9:41', w / 2, 112 * U);
  c.font = font(24 * U, 600); c.fillStyle = 'rgba(255,255,255,.7)'; txt(c, b.date || 'Monday', w / 2, 148 * U);
  // newest on top: each landing pushes the rest down
  const landed = items.filter(it => t >= it.at - .05).sort((a, b2) => b2.at - a.at);
  landed.forEach((it, j) => {
    const k = eOut5(prog(t, it.at - .05, .32)), y = top + j * (nh + gap) - (j === 0 ? (1 - k) * 60 * U : 0);
    c.save(); c.globalAlpha = j === 0 ? k : 1;
    c.fillStyle = 'rgba(255,255,255,.88)'; roundRect(c, pad, y, w - pad * 2, nh, 28 * U); c.fill();
    const lg = logoOf(it.app || ''); if (lg) drawLogoTile(c, lg, pad + 52 * U, y + nh / 2, 62 * U, { flat: true });
    const tx = pad + 100 * U; c.textAlign = 'left';
    c.font = font(24 * U, 700); c.fillStyle = C.mute; txt(c, String(it.app || '').toUpperCase(), tx, y + 44 * U);
    c.textAlign = 'right'; c.font = font(22 * U, 500); txt(c, it.when || 'now', w - pad - 26 * U, y + 44 * U);
    const f = fitWrap(c, it.text || '', w - pad * 2 - 130 * U, 34 * U, 700, SANS, 2, 22 * U); c.font = font(f.size, 700); c.fillStyle = C.ink; c.textAlign = 'left';
    f.lines.forEach((l, i) => txt(c, l, tx, y + 84 * U + i * f.size * 1.15));
    c.restore();
  });
  gl3d(g, G => drawCard(G, L.card, w, ch, pose(t, b, { flat: true })));
}

// ---------------------------------------------------------------- timers racing: big clocks, bars, the winner ticked
function uiTimer(g, t, b) {
  const rows = b.rows || [{ label: b.label, from: b.from || 0, to: b.to || 60, at: b.start + .2 }], w = UIW(), pad = 44 * U, rh = (rows.length === 1 ? 250 : rows.length === 2 ? 190 : 150) * U, big = rows.length === 1, c = clear(L.card), ch = pad + rows.length * rh;
  cardBase(c, w, ch, { r: 26 * U });
  const span = Math.max(...rows.map(r => (r.to ?? 60) - (r.from ?? 0))), run = Math.max(1.2, (b.end - b.start) - 1.2);
  rows.forEach((r, i) => {
    const y = pad + i * rh, a = r.at ?? (b.start + .2), d = r.dur ?? run * ((r.to - (r.from || 0)) / span), k = clamp((t - a) / d), sec = (r.from || 0) + ((r.to ?? 60) - (r.from || 0)) * k, done = k >= 1;
    c.font = font(fitFont(c, r.label || '', w * .55, (big ? 50 : 40) * U, 700), 700); c.fillStyle = C.ink; c.textAlign = 'left'; c.textBaseline = 'alphabetic'; txt(c, r.label || '', pad, y + (big ? 80 : 50) * U);
    const lbl = r.unit ? `${Math.round(sec)} ${r.unit}` : `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, '0')}`;
    c.font = `800 ${Math.round((big ? 120 : 76) * U)}px ${UIMONO}`; c.textAlign = 'right'; c.fillStyle = done && r.done ? C.green : C.ink; txt(c, lbl, w - pad - (done && r.done ? 70 * U : 0), y + (big ? 110 : 66) * U);
    if (done && r.done) drawTick(c, w - pad - 26 * U, y + (big ? 70 : 40) * U, 24 * U, eOut(prog(t, a + d, .3)), C.green, false);
    const bh = (big ? 52 : 36) * U, by = y + (big ? 160 : 100) * U, bw = w - pad * 2;
    c.fillStyle = '#F0EFEC'; roundRect(c, pad, by, bw, bh, bh / 2); c.fill();
    c.fillStyle = r.done ? MARK() : C.ink; roundRect(c, pad, by, Math.max(bh, bw * k * ((r.to - (r.from || 0)) / span)), bh, bh / 2); c.fill();
  });
  gl3d(g, G => drawCard(G, L.card, w, ch, pose(t, b, { flat: true })));
}

// ---------------------------------------------------------------- table: big rows landing, ✓ / ✗ as marks, a column lit
function uiTable(g, t, b) {
  const cols = b.columns || [], rows = (b.rows || []).map((r, i) => ({ ...r, at: r.at ?? (b.start + .4 + i * .7) })), w = UIW(), pad = 34 * U, rh = 88 * U, hh = 84 * U, c = clear(L.card);
  const ch = pad + hh + rows.length * rh + pad * .4, first = w * .4, cw2 = (w - pad * 2 - first) / Math.max(1, cols.length - 1), hl = b.highlightCol;
  cardBase(c, w, ch, { r: 26 * U });
  if (hl != null && hl > 0) { const hk = eIO(prog(t, b.highlightAt ?? (b.start + 1), .4)); c.fillStyle = hexA(MARK(), .45 * hk); roundRect(c, pad + first + cw2 * (hl - 1), pad - 6 * U, cw2, hh + rows.length * rh + 6 * U, 18 * U); c.fill(); }
  c.font = font(30 * U, 800); c.fillStyle = C.ink; c.textBaseline = 'alphabetic';
  cols.forEach((h, j) => { c.textAlign = j ? 'center' : 'left'; txt(c, h, j ? pad + first + cw2 * (j - .5) : pad, midBase(c, pad + hh / 2)); });
  c.fillStyle = '#E7E4DE'; c.fillRect(pad, pad + hh - 2 * U, w - pad * 2, 3 * U);
  rows.forEach((r, i) => {
    const k = eOut5(prog(t, r.at - .05, .3)); if (k <= 0) return; const y = pad + hh + i * rh + rh / 2;
    c.save(); c.globalAlpha = k;
    (r.cells || []).forEach((v, j) => {
      const x0 = j ? pad + first + cw2 * (j - .5) : pad, s = String(v), blg = j ? null : brandIn(s);
      if (blg) drawLogoTile(c, blg, x0 + 20 * U, y, 40 * U, { flat: true });
      const x = x0 + (blg ? 54 * U : 0);
      if (j && (s === '✓' || s === '✗')) { drawTick(c, x, y, 18 * U, k, s === '✓' ? C.green : C.red, s === '✗'); return; }
      const f = fitFont(c, s, j ? cw2 - 16 * U : first - 20 * U, 32 * U, j ? 800 : 600); c.font = font(f, j ? 800 : 600); c.fillStyle = C.ink; c.textAlign = j ? 'center' : 'left'; txt(c, s, x, midBase(c, y));
    });
    if (i < rows.length - 1) { c.fillStyle = '#F0EEEA'; c.fillRect(pad, y + rh / 2 - 1, w - pad * 2, 2 * U); }
    c.restore();
  });
  gl3d(g, G => drawCard(G, L.card, w, ch, pose(t, b, { flat: true })));
}

// ---------------------------------------------------------------- browser: the address typed, the REAL page lands
// `shot` (site_shots.py: the site's own page, shot on the Mac) scrolls slowly under the bar; with no shot the page's
// headline and sub are drawn large instead
function uiBrowser(g, t, b) {
  const w = UIW(), c = clear(L.card), im = b.shot && IMG[b.shot], barH = 92 * U, viewH = im ? Math.min(w * (STK() ? 1.05 : .72), im.height * (w / im.width)) : 420 * U, ch = barH + viewH;   // full screen: clear of the captions
  c.fillStyle = '#fff'; roundRect(c, 0, 0, w, ch, 26 * U); c.fill();
  c.fillStyle = '#F2F1EE'; roundRect(c, 0, 0, w, barH, 26 * U); c.fill(); c.fillRect(0, barH - 26 * U, w, 26 * U);
  ['#FF5F57', '#FEBC2E', '#28C840'].forEach((col, i) => { c.fillStyle = col; c.beginPath(); c.arc(34 * U + i * 28 * U, barH / 2, 8 * U, 0, 7); c.fill(); });
  const url = String(b.url || '').replace(/^https?:\/\//, ''), typed = url.slice(0, Math.ceil(url.length * clamp((t - b.start - .1) / .7)));
  c.fillStyle = '#fff'; roundRect(c, 128 * U, 18 * U, w - 158 * U, barH - 36 * U, (barH - 36 * U) / 2); c.fill();
  const lg = logoOf(b.site || url.split('/')[0]); if (lg) drawLogoTile(c, lg, 160 * U, barH / 2, 30 * U, { flat: true });
  c.font = font(28 * U, 600); c.fillStyle = C.ink; c.textAlign = 'left'; c.textBaseline = 'alphabetic'; txt(c, typed, 186 * U, midBase(c, barH / 2));
  const pk = eOut(prog(t, b.start + .8, .45));
  c.save(); roundRect(c, 0, barH, w, viewH, 0); c.clip();
  if (im && pk > 0) {   // the page lands, then drifts down a little (the page being read)
    const s = w / im.width, total = im.height * s, scroll = Math.max(0, total - viewH) * .25 * eIO(clamp((t - b.start - 1.4) / Math.max(1, b.end - b.start - 1.6)));
    c.globalAlpha = pk; c.drawImage(im, 0, barH - scroll + (1 - pk) * 30 * U, w, total);
  } else if (pk > 0) {
    c.globalAlpha = pk; const hf = fitWrap(c, b.headline || '', w - 90 * U, 64 * U, 800, SANS, 3, 32 * U); c.font = font(hf.size, 800); c.fillStyle = C.ink; c.textAlign = 'left';
    hf.lines.forEach((l, i) => txt(c, l, 46 * U, barH + 110 * U + i * hf.size * 1.12));
    if (b.sub) { const sf = fitWrap(c, b.sub, w - 90 * U, 34 * U, 500, SANS, 2, 22 * U); c.font = font(sf.size, 500); c.fillStyle = C.ink2; sf.lines.forEach((l, i) => txt(c, l, 46 * U, barH + 130 * U + hf.lines.length * hf.size * 1.12 + i * sf.size * 1.25)); }
    if (b.button) { c.font = font(30 * U, 700); const bw = c.measureText(b.button).width + 64 * U, by = barH + viewH - 110 * U; c.fillStyle = C.ink; roundRect(c, 46 * U, by, bw, 66 * U, 33 * U); c.fill(); c.fillStyle = '#fff'; txt(c, b.button, 78 * U, midBase(c, by + 33 * U)); }
  }
  c.restore();
  gl3d(g, G => drawCard(G, L.card, w, ch, pose(t, b, { flat: true })));
}

// ---------------------------------------------------------------- sounds of the clean look's events (real-sfx kinds)
// a sound where something happens on screen, at a level under the voice: the stamp thumps, the crack shatters, the
// marker swipes, the phone chimes, the answer types, the run clicks and succeeds, the timer ticks, the page lands
function leraCues(b, add) {
  if (!V || !['clean', 'links'].includes(PLAN.style || 'clean')) return;   // links: the same cards, the same sounds
  for (const h of b.heads || []) if (h && h.at != null) add(h.at, 'tick', { g: .35 });
  if (typeof LERA_MORE_CUES !== 'undefined' && LERA_MORE_CUES[b.type])
    for (const [at, kind] of LERA_MORE_CUES[b.type](b)) add(at, kind, { g: .35 });
  if (b.type === 'big') {
    if (b.crack != null) add(b.crack, 'shatter', { g: .45 });
    const st = b.stamp && (typeof b.stamp === 'string' ? { text: b.stamp } : b.stamp); if (st && st.text) add(st.at ?? (b.start + 1.6), 'hit', { g: .55 });
    if (b.kicker && b.label) add(b.label_at ?? (b.start + .7), 'paper', { g: .35 });
  }
  if (b.type === 'list' && typeof b.highlight === 'number') { const it = (b.items || [])[b.highlight]; if (it) add((it.at ?? b.start) + .05, 'hit', { g: .35 }); }
  if (b.type === 'article' || (b.type === 'quote' && (LERA_STACK() || (typeof LINKS === 'function' && LINKS())))) { add(b.start + .05, 'paper', { g: .45 }); add(b.start + .7, 'paper', { g: .3 }); }
  if (b.type === 'tweet') for (const p of (b.posts && b.posts.length ? b.posts : [b])) if (p.shot_mark) add(p.mark_at ?? ((p.at ?? b.start) + 1.5), 'paper', { g: .35 });
  if (b.type === 'beforeafter' && b.cue_word) add((b.after?.at ?? (b.start + 1.6)) + .1, 'wipe', { g: .4 });
  if (b.type === 'notify') (b.items || []).forEach((x, i) => add(x.at ?? (b.start + .3 + i * .9), 'chime', { g: .45 }));
  if (b.type === 'chat') (b.messages || []).forEach((m, i) => { if (m.from !== 'me') { const n = String(m.text || '').split(/\s+/).length; add((m.at ?? (b.start + .3 + i * 1.4)) + .1, 'key', { len: m.dur ?? Math.min(2.6, n * .09), n, g: .3 }); } });
  if (b.type === 'code') { if (b.run) add(b.run.at, 'click', { g: .5 }); if (b.result) add(b.result.at ?? (b.run ? b.run.at + 1.3 : b.end - 1.2), 'success', { g: .5 }); }
  if (b.type === 'timer') (b.rows || []).forEach(r => { const a = r.at ?? b.start + .2; add(a, 'tock', { len: Math.min(3, b.end - a - .3), g: .3 }); if (r.done) add(Math.min(b.end - .3, a + 1.4), 'success', { g: .45 }); });
  if (b.type === 'browser') add(b.start + .8, 'whoosh', { len: .4, g: .35 });
}
function LERA_STACK() { return V && !(typeof isSplitLook === 'function' && isSplitLook()); }
