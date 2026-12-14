// More cards in Lera's look (Nerd 11.12: "возвращаем в набор, можно ещё чего-нибудь добавить"): the scenes the
// Clean 9:16 stack drew in the old colours (stat, roadmap, cards, calendar, donut, search) and two new ones (poll,
// checklist), all on the same white card, in ink with the lime marker, as wide as the slot above the presenter.
const LM = { cw: () => CW * .9, pad: 44 * U };
const at0 = (b, x, i, step = .7) => x.at ?? (b.start + .3 + i * step);
function leraEnd(g, t, b, cw, ch) { gl3d(g, G => drawCard(G, L.card, cw, ch, pose(t, b, { flat: true }))); }
function leraTitle(c, text, x, y, w, size = 30) {
  if (!text) return;
  c.font = font(fitFont(c, text, w, size * U, 600), 600); c.fillStyle = C.mute; c.textAlign = 'left'; c.textBaseline = 'alphabetic';
  txt(c, text, x, midBase(c, y));
}

// ---------------------------------------------------------------- stat: the number counts up, its curve draws
function leraStat(g, t, b) {
  const cw = LM.cw(), pad = 44 * U, ch = 560 * U, c = clear(L.card);
  cardBase(c, cw, ch, { r: 22 * U });
  leraTitle(c, b.label, pad, pad + 16 * U, cw - pad * 2 - 160 * U, 32);
  const k = eOut(prog(t, b.start + .15, b.count ?? 1.4)), v = Number(b.value) || 0, d = b.decimals ?? (Math.abs(v) < 10 && v % 1 ? 1 : 0);
  const s = `${b.prefix || ''}${fmtNum(v * k, d)}${b.suffix || ''}`;
  c.font = font(fitFont(c, s, cw - pad * 2, 170 * U, 800), 800); c.fillStyle = C.ink; c.textAlign = 'left'; txt(c, s, pad, pad + 200 * U);
  if (b.delta) {
    const up = !String(b.delta).trim().startsWith('-'); c.font = font(34 * U, 800); const w = c.measureText(b.delta).width + 36 * U;
    c.fillStyle = up ? MARK() : '#F0EFEC'; roundRect(c, cw - pad - w, pad - 8 * U, w, 52 * U, 26 * U); c.fill();
    c.fillStyle = C.ink; c.textAlign = 'center'; txt(c, b.delta, cw - pad - w / 2, midBase(c, pad + 18 * U));
  }
  const shape = { up: x => x * x, down: x => 1 - x * .85, spike: x => x < .7 ? x * .25 : .17 + (x - .7) / .3 * .83, steady: x => .3 + x * .4, flat: () => .5 }[b.trend || 'up'] || (x => x * x);
  const x0 = pad, x1 = cw - pad, y0 = ch - pad - 10 * U, y1 = pad + 250 * U, n = 60, kk = eIO(prog(t, b.start + .2, 1.6)), pts = [];
  for (let i = 0; i <= n * kk; i++) { const x = i / n, wob = Math.sin(i * 1.7) * .025 * (1 - x * .5); pts.push([x0 + (x1 - x0) * x, y0 - (y0 - y1) * clamp(shape(x) + wob, 0, 1)]); }
  c.strokeStyle = '#EEEDEA'; c.lineWidth = 2 * U; [0, .5, 1].forEach(f => { c.beginPath(); c.moveTo(x0, y0 - (y0 - y1) * f); c.lineTo(x1, y0 - (y0 - y1) * f); c.stroke(); });
  if (pts.length > 1) {
    c.beginPath(); c.moveTo(pts[0][0], y0); pts.forEach(p => c.lineTo(p[0], p[1])); c.lineTo(pts[pts.length - 1][0], y0); c.closePath();
    c.fillStyle = hexA(MARK(), .55); c.fill();
    c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.strokeStyle = C.ink; c.lineWidth = 7 * U; c.lineJoin = 'round'; c.lineCap = 'round'; c.stroke();
    const e = pts[pts.length - 1]; c.fillStyle = C.ink; c.beginPath(); c.arc(e[0], e[1], 14 * U, 0, 7); c.fill();
    c.fillStyle = MARK(); c.beginPath(); c.arc(e[0], e[1], 7 * U, 0, 7); c.fill();
    if (b.note && kk > .95) {
      c.font = font(30 * U, 800); const w = c.measureText(b.note).width + 32 * U, nx = Math.min(e[0] - w / 2, cw - pad - w), ny = e[1] - 70 * U;
      c.fillStyle = C.ink; roundRect(c, nx, ny, w, 48 * U, 24 * U); c.fill(); c.fillStyle = '#FFFFFF'; c.textAlign = 'center'; txt(c, b.note, nx + w / 2, midBase(c, ny + 24 * U));
    }
  }
  leraEnd(g, t, b, cw, ch);
}

// ---------------------------------------------------------------- roadmap: numbered stops down a line, the one
// being said dark with the marker, the ones said ticked
function leraRoadmap(g, t, b) {
  const steps = (b.steps || []).slice(0, 6), n = steps.length || 1, cw = LM.cw(), pad = 44 * U, head = b.title ? 70 * U : 0;
  const rh = (n <= 3 ? 150 : n <= 4 ? 125 : 100) * U, ch = pad * 2 + head + n * rh - 20 * U, c = clear(L.card);
  cardBase(c, cw, ch, { r: 22 * U });
  leraTitle(c, b.title, pad, pad + 16 * U, cw - pad * 2);
  const cx = pad + 40 * U, top = pad + head + 40 * U, ats = steps.map((s, i) => at0(b, s, i, .9));
  const cur = ats.reduce((m, a, i) => (t >= a ? i : m), -1);
  const lineK = cur < 0 ? 0 : clamp((cur + eOut(prog(t, ats[cur], .5))) / Math.max(1, n - 1));
  c.strokeStyle = '#EEEDEA'; c.lineWidth = 10 * U; c.lineCap = 'round'; c.beginPath(); c.moveTo(cx, top); c.lineTo(cx, top + (n - 1) * rh); c.stroke();
  if (n > 1) { c.strokeStyle = C.ink; c.beginPath(); c.moveTo(cx, top); c.lineTo(cx, top + (n - 1) * rh * Math.min(lineK, cur / (n - 1) || 0)); c.stroke(); }
  steps.forEach((s, i) => {
    const k = eOut5(prog(t, ats[i] - .08, .35)), y = top + i * rh, now = i === cur, done = i < cur;
    c.save(); c.globalAlpha = .35 + .65 * k;
    c.fillStyle = now ? C.ink : done ? MARK() : '#FFFFFF'; c.beginPath(); c.arc(cx, y, 36 * U, 0, 7); c.fill();
    c.strokeStyle = now || done ? C.ink : '#DCD8D1'; c.lineWidth = 4 * U; c.stroke();
    if (done) drawTick(c, cx, y, 20 * U, 1, C.ink);
    else { c.font = font(32 * U, 800); c.fillStyle = now ? MARK() : C.mute; c.textAlign = 'center'; txt(c, String(i + 1), cx, midBase(c, y)); }
    const lg = s.logo ? logoOf(s.logo) : brandIn(s.text), tx = cx + 70 * U + (lg ? 70 * U : 0);
    if (lg) drawLogoTile(c, lg, cx + 70 * U + 28 * U, y, 56 * U, { flat: true });
    const f = fitWrap(c, s.text || '', cw - tx - pad, (n <= 3 ? 56 : 48) * U, 800, SANS, s.label ? 1 : 2, 26 * U);
    c.font = font(f.size, 800); c.fillStyle = k > 0 ? C.ink : C.mute; c.textAlign = 'left';
    const ly = s.label ? y - 14 * U : y - (f.lines.length - 1) * f.size * .55;
    f.lines.forEach((ln, j) => txt(c, ln, tx, midBase(c, ly + j * f.size * 1.1)));
    if (s.label) { c.font = font(30 * U, 600); c.fillStyle = C.mute; txt(c, s.label, tx, midBase(c, y + 34 * U)); }
    c.restore();
  });
  leraEnd(g, t, b, cw, ch);
}

// ---------------------------------------------------------------- cards: a deck, each new card lands on top
// ("2 / 3"), the ones under it peek out as a fan of edges
function leraDeck(g, t, b) {
  const items = (b.items || []).slice(0, 6), n = items.length || 1, cw = LM.cw(), ch = 520 * U, c = clear(L.card);
  const ats = items.map((it, i) => at0(b, it, i, 1)), top = ats.reduce((m, a, i) => (t >= a - .05 ? i : m), 0);
  const fan = 22 * U, w = cw - fan * 2, h = ch - fan * 2;
  for (let i = 0; i <= top; i++) {
    const it = items[i] || {}, k = eOut5(prog(t, ats[i] - .05, .4)), depth = top - i;
    if (depth > 2) continue;
    const dx = fan * (2 - depth) * .5 + fan * .5, dy = fan * depth;
    c.save(); c.translate(0, (1 - k) * 60 * U); c.globalAlpha = i === top ? k : 1;
    shadow(c, 24 * U, 8 * U, .08); c.fillStyle = depth ? ['#FFFFFF', '#F7F6F3', '#EFEEEA'][depth] : '#FFFFFF';
    roundRect(c, dx, dy + fan, w, h, 26 * U); c.fill(); noShadow(c);
    c.strokeStyle = 'rgba(0,0,0,.07)'; c.lineWidth = 2 * U; roundRect(c, dx + 1, dy + fan + 1, w - 2, h - 2, 26 * U); c.stroke();
    if (depth === 0) {
      const px = dx + 48 * U, py = dy + fan + 48 * U;
      c.font = font(28 * U, 800); const lab = `${i + 1} / ${n}`, lw = c.measureText(lab).width + 34 * U;
      c.fillStyle = C.ink; roundRect(c, px, py, lw, 50 * U, 25 * U); c.fill(); c.fillStyle = MARK(); c.textAlign = 'center'; txt(c, lab, px + lw / 2, midBase(c, py + 25 * U));
      drawTick(c, dx + w - 70 * U, py + 25 * U, 24 * U, eOut(prog(t, ats[i] + .35, .3)), C.ink);
      const lg = it.logo ? logoOf(it.logo) : brandIn(it.title || it.text);
      if (lg) drawLogoTile(c, lg, px + 50 * U, py + 150 * U, 90 * U, { flat: true });
      const ty = py + (lg ? 270 : 170) * U, f = fitWrap(c, it.title || it.text || '', w - 96 * U, 78 * U, 800, SANS, lg ? 1 : 2, 32 * U);
      c.font = font(f.size, 800); c.fillStyle = C.ink; c.textAlign = 'left'; f.lines.forEach((ln, j) => txt(c, ln, px, ty + j * f.size * 1.1));
      if (it.sub) { c.font = font(fitFont(c, it.sub, w - 96 * U, 36 * U, 600), 600); c.fillStyle = C.mute; txt(c, it.sub, px, ty + f.lines.length * f.size * 1.1 + 20 * U); }
    }
    c.restore();
  }
  leraEnd(g, t, b, cw, ch);
}

// ---------------------------------------------------------------- calendar: a month of weeks, the days named get
// the marker (or their app's logo) on their word
function leraCalendar(g, t, b) {
  const weeks = clamp(b.weeks || Math.max(2, ...(b.marks || []).map(m => m.week || 1)), 1, 5), cw = LM.cw(), pad = 40 * U;
  const head = (b.title ? 60 : 0) * U + 50 * U, cell = (cw - pad * 2) / 7, rowH = Math.min(cell, (440 * U) / weeks), ch = pad * 2 + head + weeks * rowH, c = clear(L.card);
  cardBase(c, cw, ch, { r: 22 * U });
  leraTitle(c, b.title, pad, pad + 14 * U, cw - pad * 2);
  const days = b.days || ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], hy = pad + (b.title ? 60 : 0) * U + 20 * U;
  c.font = font(28 * U, 700); c.fillStyle = C.mute; c.textAlign = 'center';
  days.forEach((d, i) => txt(c, d, pad + cell * (i + .5), midBase(c, hy)));
  for (let w = 0; w < weeks; w++) for (let d = 0; d < 7; d++) {
    const x = pad + d * cell + 6 * U, y = pad + head + w * rowH + 6 * U;
    c.fillStyle = '#F4F3F0'; roundRect(c, x, y, cell - 12 * U, rowH - 12 * U, 14 * U); c.fill();
  }
  (b.marks || []).forEach((m, i) => {
    const k = eBack(clamp(prog(t, at0(b, m, i, .5) - .05, .35))); if (k <= 0) return;
    const d = clamp((m.day || 1) - 1, 0, 6), w = clamp((m.week || 1) - 1, 0, weeks - 1);
    const x = pad + d * cell + cell / 2, y = pad + head + w * rowH + rowH / 2, s = (Math.min(cell, rowH) - 12 * U) * k;
    c.save(); c.translate(x, y);
    c.fillStyle = m.color || MARK(); roundRect(c, -s / 2, -s / 2, s, s, 14 * U); c.fill();
    const lg = m.logo ? logoOf(m.logo) : (m.text ? brandIn(m.text) : null);
    if (lg && k > .6) drawLogoTile(c, lg, 0, 0, s * .62, { flat: true });
    else if (m.text && k > .6) { c.font = font(fitFont(c, m.text, s - 10 * U, 28 * U, 800), 800); c.fillStyle = C.ink; c.textAlign = 'center'; txt(c, m.text, 0, midBase(c, 0)); }
    else drawTick(c, 0, 0, s * .26, k, C.ink);
    c.restore();
  });
  leraEnd(g, t, b, cw, ch);
}

// ---------------------------------------------------------------- donut: a ring in ink, lime and greys, the parts
// growing on their words, the legend in big type with the share
function leraDonut(g, t, b) {
  const parts = (b.parts || []).slice(0, 5), cw = LM.cw(), pad = 44 * U, ch = 540 * U, c = clear(L.card);
  cardBase(c, cw, ch, { r: 22 * U });
  leraTitle(c, b.title, pad, pad + 14 * U, cw - pad * 2);
  const tot = parts.reduce((s, p) => s + (Number(p.value) || 0), 0) || 1, cols = [C.ink, MARK(), '#BDBAB4', '#DCD9D3', '#EDEBE7'];
  const r = 170 * U, cx = pad + r + 10 * U, cy = ch / 2 + (b.title ? 30 : 0) * U;
  c.lineWidth = 78 * U; c.strokeStyle = '#F2F1EE'; c.beginPath(); c.arc(cx, cy, r - 39 * U, 0, 7); c.stroke();
  let a0 = -Math.PI / 2;
  parts.forEach((p, i) => {
    const k = eIO(prog(t, at0(b, p, i, .6) - .05, .6)), sw = (Number(p.value) || 0) / tot * Math.PI * 2;
    if (k > 0) { c.strokeStyle = p.color || cols[i % cols.length]; c.beginPath(); c.arc(cx, cy, r - 39 * U, a0, a0 + sw * k); c.stroke(); }
    a0 += sw;
  });
  if (b.center) { c.font = font(fitFont(c, b.center, r * 1.1, 56 * U, 800), 800); c.fillStyle = C.ink; c.textAlign = 'center'; txt(c, b.center, cx, midBase(c, cy)); }
  const lx = cx + r + 50 * U, lw = cw - lx - pad, lh = Math.min(96 * U, (ch - pad * 2) / Math.max(1, parts.length)), ly = cy - lh * (parts.length - 1) / 2;
  parts.forEach((p, i) => {
    const k = eOut(prog(t, at0(b, p, i, .6), .35)), y = ly + i * lh; if (k <= 0) return;
    c.save(); c.globalAlpha = k;
    c.fillStyle = p.color || cols[i % cols.length]; roundRect(c, lx, y - 14 * U, 28 * U, 28 * U, 8 * U); c.fill();
    if (i === 2 || i === 3) { c.strokeStyle = 'rgba(0,0,0,.12)'; c.lineWidth = 2 * U; roundRect(c, lx, y - 14 * U, 28 * U, 28 * U, 8 * U); c.stroke(); }
    const pct = `${Math.round((Number(p.value) || 0) / tot * 100)}%`;
    c.font = font(46 * U, 800); const pw = c.measureText(pct).width;
    c.fillStyle = C.ink; c.textAlign = 'right'; txt(c, pct, lx + lw, midBase(c, y));
    c.font = font(fitFont(c, p.label || '', lw - pw - 70 * U, 40 * U, 700), 700); c.textAlign = 'left'; txt(c, p.label || '', lx + 46 * U, midBase(c, y));
    c.restore();
  });
  leraEnd(g, t, b, cw, ch);
}

// ---------------------------------------------------------------- search: the query typed into a search bar, the
// suggestions drop in under it with the typed part plain and the rest bold, the one she means marked
function leraSearch(g, t, b) {
  const q = String(b.query || ''), sug = (b.suggestions || []).slice(0, 4), cw = LM.cw(), pad = 36 * U, barH = 116 * U;
  const rowH = 96 * U, ch = pad * 2 + barH + 26 * U + Math.max(1, sug.length) * rowH, c = clear(L.card);
  cardBase(c, cw, ch, { r: 26 * U });
  const cps = b.cps || 16, typed = Math.floor(clamp((t - b.start - .2) * cps, 0, q.length)), done = typed >= q.length;
  c.fillStyle = '#F4F3F0'; roundRect(c, pad, pad, cw - pad * 2, barH, barH / 2); c.fill();
  const eng = logoOf(b.engine || 'google');
  if (eng) drawLogoTile(c, eng, pad + 62 * U, pad + barH / 2, 56 * U, { flat: true });
  else { c.strokeStyle = C.ink; c.lineWidth = 7 * U; c.beginPath(); c.arc(pad + 58 * U, pad + barH / 2 - 6 * U, 20 * U, 0, 7); c.moveTo(pad + 72 * U, pad + barH / 2 + 8 * U); c.lineTo(pad + 86 * U, pad + barH / 2 + 22 * U); c.stroke(); }
  const tx = pad + 112 * U, shown = q.slice(0, typed), fs = fitFont(c, q, cw - tx - pad - 40 * U, 50 * U, 700);
  c.font = font(fs, 700); c.fillStyle = C.ink; c.textAlign = 'left'; c.textBaseline = 'alphabetic'; txt(c, shown, tx, midBase(c, pad + barH / 2));
  if (!done || Math.floor(t * 2.2) % 2) { const x = tx + c.measureText(shown).width + 4 * U; c.fillRect(x, pad + barH / 2 - fs * .55, 4 * U, fs * 1.1); }
  const hero = typeof b.highlight === 'number' ? b.highlight : 0, d0 = b.start + .2 + q.length / cps + .15;
  sug.forEach((s, i) => {
    const k = eOut5(prog(t, d0 + i * .12, .3)); if (k <= 0) return;
    const y = pad + barH + 26 * U + i * rowH, full = String(s).toLowerCase().startsWith(q.toLowerCase()) ? String(s) : `${q} ${s}`;
    c.save(); c.globalAlpha = k; c.translate(0, (1 - k) * 14 * U);
    if (i === hero) { c.fillStyle = hexA(MARK(), .6); roundRect(c, pad, y + 6 * U, cw - pad * 2, rowH - 12 * U, 18 * U); c.fill(); }
    c.strokeStyle = C.mute; c.lineWidth = 5 * U; c.beginPath(); c.arc(pad + 50 * U, y + rowH / 2 - 4 * U, 13 * U, 0, 7); c.moveTo(pad + 60 * U, y + rowH / 2 + 6 * U); c.lineTo(pad + 70 * U, y + rowH / 2 + 16 * U); c.stroke();
    const base = full.slice(0, q.length), rest = full.slice(q.length), f = fitFont(c, full, cw - tx - pad - 20 * U, 42 * U, 800);
    c.font = font(f, 500); c.fillStyle = C.ink2; txt(c, base, tx, midBase(c, y + rowH / 2));
    const bw = c.measureText(base).width; c.font = font(f, 800); c.fillStyle = C.ink; txt(c, rest, tx + bw, midBase(c, y + rowH / 2));
    c.restore();
  });
  leraEnd(g, t, b, cw, ch);
}

// ---------------------------------------------------------------- poll (new): a social poll, the shares fill on
// their words, the winner dark with the marker, the vote count under it
function leraPoll(g, t, b) {
  const opts = (b.options || []).slice(0, 4), cw = LM.cw(), pad = 44 * U, rowH = 118 * U, qH = 120 * U;
  const foot = [b.votes, b.source].filter(Boolean).join(' · '), ch = pad * 2 + qH + opts.length * rowH + (foot ? 50 * U : 0), c = clear(L.card);
  cardBase(c, cw, ch, { r: 22 * U });
  const f = fitWrap(c, b.question || '', cw - pad * 2, 50 * U, 800, SANS, 2, 30 * U);
  c.font = font(f.size, 800); c.fillStyle = C.ink; c.textAlign = 'left'; c.textBaseline = 'alphabetic';
  f.lines.forEach((ln, j) => txt(c, ln, pad, pad + f.size * .9 + j * f.size * 1.12));
  const tot = opts.reduce((s, o) => s + (Number(o.value) || 0), 0) || 1, win = opts.reduce((m, o, i) => ((Number(o.value) || 0) > (Number(opts[m]?.value) || 0) ? i : m), 0);
  const reveal = typeof b.reveal === 'number' ? b.reveal : b.start + .6;   // reveal: false crashed the render (12.12)
  opts.forEach((o, i) => {
    const y = pad + qH + i * rowH, k = eIO(prog(t, o.at ?? reveal, 1.1)), share = (Number(o.value) || 0) / tot, bw = cw - pad * 2, bh = rowH - 22 * U;
    c.fillStyle = '#F4F3F0'; roundRect(c, pad, y, bw, bh, bh / 2); c.fill();
    if (k > 0) { c.fillStyle = i === win ? C.ink : MARK(); roundRect(c, pad, y, Math.max(bh, bw * share * k), bh, bh / 2); c.fill(); }
    const pct = `${Math.round(share * 100 * k)}%`; c.font = font(44 * U, 800);
    const inside = bw * share * k > c.measureText(o.text || '').width + 200 * U;
    c.fillStyle = i === win && inside ? '#FFFFFF' : C.ink; c.textAlign = 'left';
    c.font = font(fitFont(c, o.text || '', bw - 200 * U, 42 * U, 700), 700); txt(c, o.text || '', pad + 34 * U, midBase(c, y + bh / 2));
    c.font = font(44 * U, 800); c.textAlign = 'right'; c.fillStyle = C.ink; txt(c, pct, pad + bw - 30 * U, midBase(c, y + bh / 2));
  });
  if (foot) { c.font = font(fitFont(c, foot, cw - pad * 2, 30 * U, 600), 600); c.fillStyle = C.mute; c.textAlign = 'left'; txt(c, foot, pad, ch - pad + 4 * U); }
  leraEnd(g, t, b, cw, ch);
}

// ---------------------------------------------------------------- checklist (new): boxes ticked (or crossed out)
// on their words, a done row's text goes grey and struck, the last one left open dark
function leraChecklist(g, t, b) {
  const items = (b.items || []).slice(0, 6), n = items.length || 1, cw = LM.cw(), pad = 44 * U, head = b.title ? 70 * U : 0;
  const rowH = (n <= 3 ? 130 : n <= 4 ? 112 : 92) * U, ch = pad * 2 + head + n * rowH - 16 * U, c = clear(L.card);
  cardBase(c, cw, ch, { r: 22 * U });
  leraTitle(c, b.title, pad, pad + 16 * U, cw - pad * 2);
  items.forEach((it, i) => {
    const a = at0(b, it, i, .8), k = eOut(prog(t, a, .3)), y = pad + head + i * rowH + rowH / 2 - 8 * U, bad = it.done === false || it.bad;
    const box = (n <= 3 ? 64 : 54) * U;
    c.fillStyle = k > .5 ? (bad ? '#F0EFEC' : MARK()) : '#FFFFFF'; roundRect(c, pad, y - box / 2, box, box, 14 * U); c.fill();
    c.strokeStyle = k > .5 ? C.ink : '#CFCBC4'; c.lineWidth = 4 * U; roundRect(c, pad, y - box / 2, box, box, 14 * U); c.stroke();
    drawTick(c, pad + box / 2, y, box * .34, k, bad ? C.red : C.ink, bad);
    const tx = pad + box + 34 * U, f = fitFont(c, it.text || '', cw - tx - pad, (n <= 3 ? 54 : 46) * U, 800);
    c.font = font(f, 800); c.fillStyle = k >= 1 && bad ? C.mute : C.ink; c.textAlign = 'left'; c.textBaseline = 'alphabetic';
    txt(c, it.text || '', tx, midBase(c, y));
    if (k > 0 && bad && it.strike !== false) {   // only a crossed-out row is struck (abc r6: a ticked "ABC conjecture" read as disproved)
      const w = c.measureText(it.text || '').width * eOut(prog(t, a + .15, .35));
      c.strokeStyle = C.mute; c.lineWidth = 5 * U; c.beginPath(); c.moveTo(tx, y); c.lineTo(tx + w, y); c.stroke();
    }
  });
  leraEnd(g, t, b, cw, ch);
}

// the cue each new card sounds (leraCues reads it; the others already sound in engine.js)
const LERA_MORE_CUES = {
  poll: b => { const r = typeof b.reveal === 'number' ? b.reveal : b.start + .6; return [[r, 'whoosh'], [r + 1.2, 'success']]; },
  checklist: b => (b.items || []).map((it, i) => [at0(b, it, i, .8), it.done === false || it.bad ? 'thump' : 'tick']),
};

// the two new types: drawn the same way wherever they land
SCENES.poll = function (g, t, b) { stage(g, t, b); return leraPoll(g, t, b); };
SCENES.checklist = function (g, t, b) { stage(g, t, b); return leraChecklist(g, t, b); };

// apps whose nodes are ideas, not apps (abc r5 11.12: "Number theory" with three names in tiny print under it): the hub
// on top, the parts as wide white rows hanging off a spine, each landing on its word, a known brand with its logo
function leraHub(g, t, b) {
  const nodes = (b.nodes || []).slice(0, 6), n = nodes.length || 1, cw = LM.cw(), pad = 40 * U;
  const hubH = 110 * U, rh = (n <= 3 ? 120 : 100) * U, gap = 18 * U, ch = pad + hubH + 40 * U + n * (rh + gap), c = clear(L.card);
  const k0 = eOut(prog(t, b.start, .4)), sx = 70 * U;
  c.font = font(fitFont(c, b.center || '', cw - 160 * U, 54 * U, 800), 800); const hw = Math.min(cw, c.measureText(b.center || '').width + 90 * U);
  c.save(); c.globalAlpha = k0; c.fillStyle = C.ink; roundRect(c, 0, pad, hw, hubH, hubH / 2); c.fill();
  c.fillStyle = '#FFFFFF'; c.textAlign = 'left'; c.textBaseline = 'alphabetic'; txt(c, b.center || '', 45 * U, midBase(c, pad + hubH / 2)); c.restore();
  const top = pad + hubH, ats = nodes.map((x, i) => at0(b, x, i, .6)), last = ats.reduce((m, a, i) => (t >= a - .25 ? i : m), -1);
  if (last >= 0) {
    const y1 = top + 40 * U + last * (rh + gap) + rh / 2;
    c.strokeStyle = C.ink; c.lineWidth = 7 * U; c.lineCap = 'round'; c.beginPath(); c.moveTo(sx, top); c.lineTo(sx, top + (y1 - top) * eOut(prog(t, ats[0] - .25, .3))); c.stroke();
  }
  nodes.forEach((x, i) => {
    const k = eOut5(prog(t, ats[i] - .08, .32)); if (k <= 0) return;
    const y = top + 40 * U + i * (rh + gap), bx = sx + 50 * U, bw = cw - bx;
    c.save(); c.globalAlpha = k; c.translate((1 - k) * 30 * U, 0);
    c.strokeStyle = C.ink; c.lineWidth = 7 * U; c.beginPath(); c.moveTo(sx, y + rh / 2); c.lineTo(bx, y + rh / 2); c.stroke();
    shadow(c, 16 * U, 5 * U, .07); c.fillStyle = '#FFFFFF'; roundRect(c, bx, y, bw, rh, 18 * U); c.fill(); noShadow(c);
    const lg = x.logo ? logoOf(x.logo) : (logoOf(x.text) || brandIn(x.text)), tx = bx + 32 * U + (lg ? 74 * U : 0);
    if (lg) drawLogoTile(c, lg, bx + 32 * U + 28 * U, y + rh / 2, 56 * U, { flat: true });
    c.font = font(fitFont(c, x.text || '', bw - (tx - bx) - 30 * U, (n <= 3 ? 50 : 44) * U, 800), 800); c.fillStyle = C.ink; c.textAlign = 'left';
    txt(c, x.text || '', tx, midBase(c, y + rh / 2));
    c.restore();
  });
  leraEnd(g, t, b, cw, ch);
}
