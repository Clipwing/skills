// talking-head-auto-edit engine, part 4c: the `creator` look (styles/creator, Nerd 07.12: a creator reel where the
// presenter keeps the frame and the edit plays around her) and the overlays it brings. Measured off the reference
// reel (references/style-creator.md):
//   - a title lockup tucked behind the head: a heavy white line over a serif line on an accent band (`lockup`);
//   - one or two words floating beside the head instead of a caption bar (`captions.look: "float"`);
//   - a split for cards: the card on a dark stage on top, the presenter in a rounded window with an accent rim under it;
//   - the presenter pulled back into a rounded card under a lockup for a new part (`inset`);
//   - stickers and doodles over the presenter: a tombstone ("RIP ..."), a hand-drawn arrow with a word, a stamp
//     (`sticker`), usable in every style;
//   - a pixelated first frame that resolves into the hook (`vfx.intro: "pixel"`).
// Nothing here runs in `clean` unless a plan asks for one of the overlays: the default look renders as before.
'use strict';

const isSplitLook = () => typeof STYLE !== 'undefined' && STYLE && STYLE.layout === 'split';

// ------------------------------------------------------------------ the lockup: a heavy white line over a serif line on a band
// l1 (heavy sans, white with a soft shadow) and l2 (serif, white on the accent band that wipes in from the left); either
// may be empty. Returns its height. k1 / k2: how far each line is in (0..1).
function lockupSize(g, l1, l2, maxW, size) {
  const s1 = l1 ? fitFont(g, l1, maxW, size, 800) : 0;
  const s2 = l2 ? fitFont(g, l2, maxW * .92, l1 ? s1 * .74 : size * .8, 700, SERIF) : 0;
  return { s1, s2, h: (l1 ? s1 * .9 : 0) + (l2 ? s2 * 1.12 : 0) };
}
function drawLockup(g, l1, l2, cx, top, maxW, size, k1, k2, opt = {}) {
  const m = lockupSize(g, l1, l2, maxW, size);
  g.save(); g.textAlign = 'center'; g.textBaseline = 'middle';
  if (l1 && k1 > 0) {
    g.save(); const sc = 1 + .1 * (1 - eOut(k1)); g.translate(cx, top + m.s1 * .45); g.scale(sc, sc);
    withReveal(g, k1, () => {
      g.font = font(m.s1, 800); g.fillStyle = opt.ink || '#fff';
      if (opt.shadow !== false) { g.shadowColor = 'rgba(0,0,0,.42)'; g.shadowBlur = 26 * U; g.shadowOffsetY = 4 * U; }
      txt(g, l1, 0, m.s1 * .04);
    }, 12 * U);
    g.restore();
  }
  if (l2 && k2 > 0) {
    g.font = font(m.s2, 700, SERIF);
    const tw = g.measureText(l2).width, px = m.s2 * .28, bh = m.s2 * 1.12, by = top + (l1 ? m.s1 * .82 : 0), bw = tw + px * 2, bx = cx - bw / 2;
    g.save(); g.fillStyle = opt.band || C.accent; g.beginPath(); g.rect(bx, by, bw * eOut5(k2), bh); g.fill(); g.restore();
    g.save(); g.beginPath(); g.rect(bx, by, bw * eOut5(k2), bh); g.clip();
    g.fillStyle = opt.bandInk || '#fff'; txt(g, l2, cx, by + bh / 2 + m.s2 * .02); g.restore();
  }
  g.restore();
  return m.h;
}
const splitHead = s => { const p = String(s || '').split('|').map(x => x.trim()).filter(Boolean); return p.length > 1 ? [p[0], p.slice(1).join(' ')] : ['', p[0] || '']; };

// how far the camera is pulled wide for a lockup or a sticker above the head at time t (0..1): a quick move at its
// start and end, so the room over the head is there the whole time it is up
function overlayRoom(t) {
  let k = 0;
  for (const b of BEATS) {
    if (!((b.type === 'lockup' && b.behind !== false) || (b.type === 'sticker' && b.y == null)) || t < b.start - .2 || t > b.end + .2) continue;
    k = Math.max(k, eIO(prog(t, b.start - .18, .18)) * (1 - eIO(prog(t, b.end, .18))));
  }
  return k;
}
// the highest the head top gets over a beat's span (y on screen): a lockup or a sticker above it never jumps with the head
function headTopSpan(b) {
  if (b._htop != null) return b._htop;
  let top = H;
  for (let x = b.start; x <= b.end + 1e-6; x += .2) top = Math.min(top, headTopY(x, presenterXf(x)));
  return b._htop = top;
}

// lockup: {text (the white line), mark (the serif line on the band), at?, logo?, kicker?}. Over the full-frame
// presenter, above the head and tucked behind it (the matte puts her back on top), as the reference's "2027 / update".
// `behind: false` keeps it in front. Float captions stay on beside the head.
OVER.lockup = async function (g, t, b, xf) {
  const at = b.at ?? b.start, env = 1 - eIn(prog(t, b.end - .25, .25)), k1 = prog(t, at - .08, .32), k2 = prog(t, at + .1, .4);
  if (k1 <= 0 || env <= 0) return;
  const tmp = scratch('lockMeasure', 8, 8).getContext('2d'), maxW = V ? W * .88 : W * .62, size = (b.size || (V ? 190 : 170)) * U;
  const m = lockupSize(tmp, b.text || '', b.mark || '', maxW, size);
  const lg = b.logo ? logoOf(b.logo) : null, extra = (lg ? 140 * U : 0) + (b.kicker ? 60 * U : 0);
  const safe = H * (V ? .075 : .06), head = headTopSpan(b);
  // the band sinks a third of the way behind the head; under the platform's top bar it can't, so it sinks further
  const top = Math.max(safe + extra, Math.min(head - m.h * .7, H * .4 - m.h));
  g.save(); g.globalAlpha = env; g.translate(0, -(1 - env) * 20 * U);
  if (lg) {   // the product's real mark above the lockup, a small dark pill with its full name over it
    const k = eBack(prog(t, at - .2, .4)), ty = top - 82 * U;
    if (k > 0) { g.save(); g.translate(W / 2, ty); g.scale(k, k); drawLogoTile(g, lg, 0, 0, 112 * U); g.restore(); }
  }
  if (b.kicker) {
    const k = eOut(prog(t, at - .25, .3)), ky = top - (lg ? 166 : 40) * U;
    if (k > 0) { g.save(); g.globalAlpha *= k; g.font = font(26 * U, 700); const kw = g.measureText(b.kicker).width + 36 * U;
      g.fillStyle = 'rgba(20,20,20,.78)'; roundRect(g, W / 2 - kw / 2, ky - 22 * U, kw, 44 * U, 22 * U); g.fill();
      g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; txt(g, b.kicker, W / 2, ky + 1 * U); g.restore(); }
  }
  drawLockup(g, b.text || '', b.mark || '', W / 2, top, maxW, size, k1, k2);
  g.restore();
  // tucked behind the head only while the head leaves most of it readable (the white line at least); else in front
  if (b.behind !== false && top + m.h > head && head > top + m.h * .55 && await presenterCutout(t, xf)) g.drawImage(L.cut, 0, 0);
};

// ------------------------------------------------------------------ inset: the presenter pulled back into a card
// {head: "first line|band line", at?}: the frame pulls back into a rounded card on the dark stage, a lockup lands over
// its top (a new part: "Object removal"). Captions hide while it is up.
OVER.inset = async function (g, t, b) {
  const k = eOut5(prog(t, b.start - .05, .35)) * (1 - eIO(prog(t, b.end - .32, .32))); if (k <= 0) return;
  const snap = clear(L.tmp); snap.drawImage(g.canvas, 0, 0);
  const s = lerp(1, V ? .8 : .74, k), cw = W * s, ch = H * s, cx = W / 2, cy = lerp(H / 2, H * (V ? .555 : .56), k), r = lerp(0, 40 * U, k);
  g.save(); g.fillStyle = C.stage || '#121314'; g.fillRect(0, 0, W, H);
  shadow(g, 60 * U, 20 * U, .45 * k); g.fillStyle = '#000'; roundRect(g, cx - cw / 2, cy - ch / 2, cw, ch, r); g.fill(); noShadow(g);
  g.save(); roundRect(g, cx - cw / 2, cy - ch / 2, cw, ch, r); g.clip(); g.drawImage(L.tmp, cx - cw / 2, cy - ch / 2, cw, ch); g.restore();
  if (k > .05) { g.strokeStyle = hexA(C.accent, .9 * k); g.lineWidth = 5 * U; roundRect(g, cx - cw / 2, cy - ch / 2, cw, ch, r); g.stroke(); }
  const [l1, l2] = splitHead(b.head || b.text), tmp = scratch('lockMeasure', 8, 8).getContext('2d'), maxW = W * (V ? .8 : .56), size = (b.size || (V ? 170 : 150)) * U;
  const m = lockupSize(tmp, l1, l2, maxW, size), top = cy - ch / 2 - m.h * .45, at = b.at ?? b.start;
  drawLockup(g, l1, l2, W / 2, Math.max(H * .06, top), maxW, size, prog(t, at + .05, .32), prog(t, at + .2, .4));
  g.restore();
};

// ------------------------------------------------------------------ stickers and doodles over the presenter
// sticker: {kind: "rip" | "arrow" | "stamp", text, sub?, at?, side?: left/right, y?}
//   rip   : a tombstone sticker ("RIP" / text / sub, e.g. "2015 - 2026"): something that is over
//   arrow : a word with a hand-drawn arrow curving down to the head ("no", "this one")
//   stamp : a rubber stamp slammed on ("NEW", "FREE", "DONE")
// Above the head (the zone a plate or a lockup takes), never on the face.
function stickerZone(b) {
  const head = headTopSpan(b), top = H * (V ? .085 : .07);
  return { top, bottom: Math.max(top + 160 * U, head - 12 * U) };
}
OVER.sticker = function (g, t, b, xf) {
  const at = b.at ?? b.start, k = prog(t, at - .05, .45), env = 1 - eIn(prog(t, b.end - .22, .22)); if (k <= 0 || env <= 0) return;
  const kind = b.kind || 'rip', z = stickerZone(b), side = b.side === 'left' ? -1 : b.side === 'right' ? 1 : 0;
  g.save(); g.globalAlpha = env;
  if (kind === 'arrow') { doodleArrow(g, t, b, at, xf, z); g.restore(); return; }
  const zh = z.bottom - z.top, size = Math.min(kind === 'rip' ? W * (V ? .42 : .2) : W * (V ? .56 : .3), (kind === 'rip' ? zh / 1.18 : zh * 1.6));
  const cx = W / 2 + side * W * (V ? .2 : .26), cy = b.y != null ? H * b.y : (z.top + z.bottom) / 2;
  if (kind === 'stamp') {   // slams down from big to its size, a small kick at the landing
    const kk = eOut5(clamp(k * 2.2)), s = lerp(1.9, 1, kk), rot = (b.rot ?? -8) * DEG + (1 - kk) * .12;
    g.translate(cx, cy); g.rotate(rot); g.scale(s, s); g.globalAlpha *= clamp(k * 4);
    g.font = font(size * .2, 800); const tx = String(b.text || 'NEW').toUpperCase(), tw = Math.min(size * .9, g.measureText(tx).width), sc = Math.min(1, size * .9 / g.measureText(tx).width);
    const bw = tw + size * .16, bh = size * .3;
    shadow(g, 24 * U, 8 * U, .35); g.fillStyle = '#fff'; roundRect(g, -bw / 2, -bh / 2, bw, bh, 18 * U); g.fill(); noShadow(g);
    g.strokeStyle = C.accent; g.lineWidth = 9 * U; roundRect(g, -bw / 2, -bh / 2, bw, bh, 18 * U); g.stroke();
    g.lineWidth = 3 * U; roundRect(g, -bw / 2 + 14 * U, -bh / 2 + 14 * U, bw - 28 * U, bh - 28 * U, 10 * U); g.stroke();
    g.fillStyle = C.accent; g.textAlign = 'center'; g.textBaseline = 'middle'; g.scale(sc, 1); txt(g, tx, 0, size * .01);
    g.restore(); return;
  }
  // rip: a tombstone with a white sticker rim, landing with a bounce and a small turn
  const w = size, h = size * 1.18, s = eBack(clamp(k)), rot = ((b.rot ?? (side < 0 ? 5 : -5)) + (1 - eOut(k)) * -10) * DEG;
  g.translate(cx, cy); g.rotate(rot); g.scale(s, s); g.globalAlpha *= clamp(k * 3);
  const stone = () => { g.beginPath(); g.moveTo(-w / 2, h / 2); g.lineTo(-w / 2, -h / 2 + w / 2); g.arc(0, -h / 2 + w / 2, w / 2, Math.PI, 0); g.lineTo(w / 2, h / 2); g.closePath(); };
  shadow(g, 30 * U, 10 * U, .35); stone(); g.strokeStyle = '#fff'; g.lineWidth = 26 * U; g.lineJoin = 'round'; g.stroke(); noShadow(g);
  stone(); g.fillStyle = '#D6D5D0'; g.fill(); g.strokeStyle = '#1E1E1E'; g.lineWidth = 6 * U; g.stroke();
  g.strokeStyle = 'rgba(30,30,30,.55)'; g.lineWidth = 3.5 * U; g.beginPath(); g.moveTo(w * .18, -h / 2 + w * .1); g.lineTo(w * .1, -h / 2 + w * .2); g.lineTo(w * .2, -h / 2 + w * .27); g.stroke();
  g.fillStyle = '#1E1E1E'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = font(w * .3, 700, SERIF); txt(g, 'RIP', 0, -h * .18);
  const f = fitWrap(g, String(b.text || ''), w * .8, w * .13, 700, SERIF, 2, 18 * U); g.font = font(f.size, 700, SERIF);
  f.lines.forEach((ln, i) => txt(g, ln, 0, h * .02 + (i - (f.lines.length - 1) / 2) * f.size * 1.05));
  if (b.sub) { g.font = font(w * .095, 700, SERIF); txt(g, b.sub, 0, h * .2 + (f.lines.length - 1) * f.size * .5); }
  // a doodled flower at the foot
  const fx = 0, fy = h * .39, pr = w * .045; g.strokeStyle = '#1E1E1E'; g.lineWidth = 3 * U; g.fillStyle = '#fff';
  for (let i = 0; i < 5; i++) { const a = i * Math.PI * 2 / 5 - Math.PI / 2; g.beginPath(); g.arc(fx + Math.cos(a) * pr * 1.2, fy + Math.sin(a) * pr * 1.2, pr, 0, Math.PI * 2); g.fill(); g.stroke(); }
  g.beginPath(); g.arc(fx, fy, pr * .7, 0, Math.PI * 2); g.fillStyle = '#1E1E1E'; g.fill();
  g.restore();
};
// a word up beside the head and a hand-drawn arrow that draws itself down to the top of the head
function doodleArrow(g, t, b, at, xf, z) {
  const hb = headBox(at, presenterXf(at)), head = headTopY(at, presenterXf(at)), side = b.side === 'left' ? -1 : 1;
  const fs = (b.size || 110) * U, word = String(b.text || '');
  g.font = font(fs, 800); const tw = g.measureText(word).width;
  const tx = clamp(hb.cx + side * Math.max(hb.w * 1.1, tw * .7), tw / 2 + 50 * U, W - tw / 2 - 50 * U), ty = clamp(z.top + fs * .6, z.top + fs * .5, head - fs * 1.3);
  const kw = eOut(prog(t, at - .05, .25));
  g.save(); g.translate(tx, ty + (1 - kw) * 14 * U); g.globalAlpha *= kw; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = 22 * U; g.shadowOffsetY = 3 * U; g.fillStyle = '#fff'; txt(g, word, 0, 0); g.restore();
  // the line: from the word's inner side, out and over, down onto the head (a slight wobble: drawn by hand)
  const x0 = tx - side * tw * .55 - side * 10 * U, y0 = ty, x3 = hb.cx + side * hb.w * .15, y3 = head - 18 * U;
  const x1 = x0 - side * 120 * U, y1 = y0 - 40 * U, x2 = x3 + side * 60 * U, y2 = (y0 + y3) / 2 - 30 * U;
  const pts = []; for (let i = 0; i <= 40; i++) { const u = i / 40, v = 1 - u; pts.push([v * v * v * x0 + 3 * v * v * u * x1 + 3 * v * u * u * x2 + u * u * u * x3 + noise1(u * 6, 3) * 3 * U, v * v * v * y0 + 3 * v * v * u * y1 + 3 * v * u * u * y2 + u * u * u * y3 + noise1(u * 6, 9) * 3 * U]); }
  const ka = eIO(prog(t, at + .05, .45)), n = Math.max(1, Math.round(ka * 40));
  g.save(); g.strokeStyle = '#fff'; g.lineWidth = 7 * U; g.lineCap = 'round'; g.lineJoin = 'round'; g.shadowColor = 'rgba(0,0,0,.4)'; g.shadowBlur = 14 * U;
  g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i <= n; i++) g.lineTo(pts[i][0], pts[i][1]); g.stroke();
  if (ka > .97) { const [ex, ey] = pts[40], [px, py] = pts[36], a = Math.atan2(ey - py, ex - px), al = 34 * U;
    g.beginPath(); g.moveTo(ex - Math.cos(a - .5) * al, ey - Math.sin(a - .5) * al); g.lineTo(ex, ey); g.lineTo(ex - Math.cos(a + .5) * al, ey - Math.sin(a + .5) * al); g.stroke(); }
  g.restore();
}

// ------------------------------------------------------------------ float captions: words beside the head
// captions.look "float": the 1-2 words of a chunk stand beside the head, one under the other, each popping in as it is
// said; chunks alternate sides; a key word (captions.marks) on the mark colour. Where neither side has room they go
// under the chin. Hidden while an inset is up.
function floatCaptions(g, t, c) {
  if (BEATS.some(b => b.type === 'inset' && t >= b.start - .1 && t < b.end)) return;
  const i = CHUNKS.indexOf(c), xf = presenterXf(c.s), hb = headBox(c.s, xf), size = (PLAN.captions?.size || 64) * U;
  const words = c.words.map(w => clean(w.w));
  g.save(); g.font = font(size, 800);
  const ws = words.map(w => g.measureText(w).width), bw = Math.max(...ws), lh = size * 1.02, bh = lh * words.length;
  const gap = hb.w * .62, roomL = hb.cx - gap - 50 * U, roomR = W - 50 * U - (hb.cx + gap);
  // stickers above the head take a side: the words go the other way
  const st = BEATS.find(b => b.type === 'sticker' && b.side && t >= b.start && t < b.end), want = st ? (st.side === 'left' ? 1 : -1) : (i % 2 ? 1 : -1);
  let side = want, sc = 1;
  if ((side < 0 ? roomL : roomR) < bw) side = -side;
  if ((side < 0 ? roomL : roomR) < bw) { const best = Math.max(roomL, roomR); if (best >= bw * .72) { side = roomL > roomR ? -1 : 1; sc = best / bw; } else side = 0; }
  const fs = size * sc;
  let x, y, align;
  if (side) { align = side < 0 ? 'right' : 'left'; x = side < 0 ? hb.cx - gap : hb.cx + gap; y = clamp(hb.cy + hb.h * .3 - bh * sc / 2, H * .16, H - 400 * U - bh * sc); }
  else { align = 'center'; x = W / 2; y = clamp(capY(t, fs, PLAN.captions?.y || .66) - bh * sc / 2, H * .5, H - 400 * U - bh * sc); }
  g.font = font(fs, 800); g.textAlign = align; g.textBaseline = 'top';
  words.forEach((w, j) => {
    const k = eOut(prog(t, c.words[j].s - .04, .16)); if (k <= 0) return;
    const yy = y + j * lh * sc, mark = markedWord(c.words[j]);
    g.save(); g.globalAlpha = clamp(k * 1.6); g.translate(x, yy + (1 - k) * 12 * U);
    if (mark) { const wd = ws[j] * sc, x0 = align === 'right' ? -wd : align === 'center' ? -wd / 2 : 0;
      g.fillStyle = PLAN.captions?.mark || C.accent; roundRect(g, x0 - fs * .12, -fs * .06, wd + fs * .24, fs * 1.08, fs * .1); g.fill(); g.fillStyle = PLAN.captions?.markInk || '#fff'; }
    else { g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 20 * U; g.shadowOffsetY = 3 * U; g.fillStyle = '#fff'; }
    txt(g, w, 0, 0); g.restore();
  });
  g.restore();
}

// ------------------------------------------------------------------ the split: card on a dark stage, the presenter under it
// The creator look's 9:16 stack (stack.js hands over here): the header as a small lockup at the top, the card in the
// upper half filling its width, the presenter in a rounded window with an accent rim in the lower half, the words of
// the caption small in the window's top-left corner (as the reference's "effects", "clip").
const SP = (() => {
  // the card's half is the larger one (Nerd 07.12: no empty stage around the cards); the window still shows head and shoulders
  const wx = W * .035, ww = W - wx * 2, wy = H * .565, wh = H * .41;
  return { top: H * .15, bottom: H * .55, h: H * .085, win: { x: wx, y: wy, w: ww, h: wh, r: 40 * U } };
})();
async function drawSplit(g, t, b) {
  const prev = BEATS.filter(x => x._full && x !== b && touching(x, b)).pop(), next = BEATS.find(x => x._full && x !== b && touching(b, x));
  g.fillStyle = C.stage || '#121314'; g.fillRect(0, 0, W, H);
  const tz = b.toast ? 130 * U : 0, box = await stackBox(b), sv = clear(L.st), zw = W * .95, zh = SP.bottom - SP.top - tz;
  STACKING = true;
  try { await SCENES[b.type](sv, t, b); } finally { STACKING = false; }
  const tall = b.type === "tweet", s = tall ? Math.min(W * .95 / box.w, 1.4) : Math.min(zw / box.w, zh / box.h, b.scale || 1.6), dw = box.w * s, dh = box.h * s;
  const out = next && isStack(next) ? eIn(prog(t, b.end - .22, .22)) : 0, cy = (SP.top + SP.bottom - tz) / 2;
  g.save(); g.globalAlpha = 1 - out; if (out > .02) g.filter = `blur(${(out * 10 * U).toFixed(1)}px)`;
  if (tall && dh > zh) {
    const shown = zh / s; blit(g, L.st, box.x, box.y, box.w, shown, W / 2 - dw / 2, SP.top, dw, zh);
    const fade = 110 * U, gr = g.createLinearGradient(0, SP.top + zh - fade, 0, SP.top + zh), stc = C.stage || '#121314';
    gr.addColorStop(0, hexA(stc, 0)); gr.addColorStop(1, stc); g.fillStyle = gr; g.fillRect(0, SP.top + zh - fade, W, fade);
  } else blit(g, L.st, box.x, box.y, box.w, box.h, W / 2 - dw / 2, cy - dh / 2, dw, dh);
  if (b.toast) drawToast(g, t, b.toast, Math.min(cy + dh / 2 + 70 * U, SP.bottom - 50 * U), b);
  g.restore();
  // the header: a small lockup, kept still when the card before had the same one
  const [l1, l2] = headOf(b), same = prev && isStack(prev) && headOf(prev).join('|') === [l1, l2].join('|'), from = b.start - .05;
  const tmp = scratch('lockMeasure', 8, 8).getContext('2d'), m = lockupSize(tmp, l1, l2, W * .9, 92 * U);
  drawLockup(g, l1, l2, W / 2, Math.max(H * .075, SP.top - 24 * U - m.h), W * .9, 92 * U, same ? 1 : prog(t, from, .3), same ? 1 : prog(t, from + .12, .4), { shadow: false });
  await drawWindow(g, t, SP.win);
  g.save(); g.strokeStyle = C.accent; g.lineWidth = 5 * U; roundRect(g, SP.win.x, SP.win.y, SP.win.w, SP.win.h, SP.win.r); g.stroke(); g.restore();
  windowWords(g, t);
}
function windowWords(g, t) {
  const c = CHUNKS.find(x => t >= x.s - .02 && t < x.until); if (!c) return;
  const size = 50 * U, x0 = SP.win.x + 44 * U, y0 = SP.win.y + 52 * U;
  g.save(); g.font = font(size, 800); g.textAlign = 'left'; g.textBaseline = 'top';
  let x = x0;
  c.words.forEach((w, j) => {
    const k = eOut(prog(t, w.s - .04, .14)), word = clean(w.w), ww = g.measureText(word).width; if (k <= 0) { x += ww + size * .28; return; }
    g.save(); g.globalAlpha = clamp(k * 1.6); g.shadowColor = 'rgba(0,0,0,.65)'; g.shadowBlur = 16 * U; g.shadowOffsetY = 2 * U;
    g.fillStyle = markedWord(w) ? (PLAN.captions?.mark || C.accent) : '#fff'; txt(g, word, x, y0 + (1 - k) * 8 * U); g.restore();
    x += ww + size * .28;
  });
  g.restore();
}

// ------------------------------------------------------------------ the opening: a pixelated frame resolving into the hook
function pixelIntro(g, t) {
  const d = PLAN.vfx?.introDur || .5, k = 1 - prog(t, 0, d); if (k <= 0) return;
  const n = Math.round(lerp(1, 54, eIn(k)) * U); if (n < 2) return;
  const sw = Math.ceil(W / n), sh = Math.ceil(H / n), sc = scratch('pixel', sw, sh), x = sc.getContext('2d');
  x.setTransform(1, 0, 0, 1, 0, 0); x.imageSmoothingEnabled = true; x.clearRect(0, 0, sw, sh); x.drawImage(g.canvas, 0, 0, W, H, 0, 0, sw, sh);
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = false; g.drawImage(sc, 0, 0, sw, sh, 0, 0, W, H); g.restore();
}
