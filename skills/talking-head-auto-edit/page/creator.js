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
  if (typeof LINKS === 'function' && LINKS()) return linksLockup(g, l1, l2, cx, top, maxW, size, k1, k2);   // links.js
  const m = lockupSize(g, l1, l2, maxW, size);
  g.save(); g.textAlign = 'center'; g.textBaseline = 'middle';
  if (l1 && k1 > 0) {
    g.save(); const sc = opt.slam ? 1 + .22 * (1 - eOut5(clamp(k1 * 1.4))) : 1 + .1 * (1 - eOut(k1)); g.translate(cx, top + m.s1 * .45); g.scale(sc, sc);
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
  const [sx, sy] = PLAN.vfx?.punch === true ? shakeAt(t, at + .14, 12) : [0, 0];   // no shake by default (Nerd 08.12)
  g.save(); g.globalAlpha = env; g.translate(sx, sy - (1 - env) * 20 * U);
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
  drawLockup(g, b.text || '', b.mark || '', W / 2, top, maxW, size, k1, k2, { slam: isSplitLook() });
  g.restore();
  // tucked behind the head only while the head leaves most of it readable (the white line at least); else in front
  const now = headTopY(t, xf);   // the head right now (a punch-in lifts it): it may cover only the band's lower part
  if (b.behind !== false && top + m.h > now && now > top + m.h * .8 && await presenterCutout(t, xf)) g.drawImage(L.cut, 0, 0);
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

// ------------------------------------------------------------------ stickers and doodles (Nerd 07.12: "many of them")
// sticker: {kind, text?, sub?, at?, pos?: top / left / right, side?: left/right (top only), y?, rot?, size?, value?, emoji?}
// Every sticker is flat art with a white die-cut rim and a soft shadow; it lands with a bounce and keeps a slight sway.
//   rip     : a tombstone ("RIP" / text / sub "2015 - 2026"): something is over, replaced, dead
//   stamp   : a rubber stamp slammed on (NEW, FREE, DONE): a verdict
//   burst   : a starburst ("10x!", "NEW!", "WOW"): a number or a big claim
//   bubble  : a speech bubble ("wait, what?"): a reaction, what someone thinks
//   warning : a warning sign over a label ("Memory full"): a risk, a problem
//   loading : a loading panel stuck at value (0.07) with its label ("Agent thinking..."): slowness, waiting
//   error   : a system error dialog (text = title, sub = message): something breaks, fails, crashes
//   check / cross : a big tick or cross in a circle, a label under it: right / wrong, yes / no
//   sticky  : a yellow sticky note, taped (a reminder, a tip, a to-do)
//   tag     : a price tag ("$0", "Free", "-90%"): a price, a cost, a saving
//   emoji   : one emoji (`emoji`), a label under it optional: a feeling (🔥 💀 🤯 🐌 🚀 👀)
//   arrow   : a word with a hand-drawn arrow curving down to the head ("no", "this one")
// Placement: `pos: "top"` (default) the zone above the head; "left" / "right" beside the body at shoulder height.
// Never on the face. On a stacked card a `sticker` field draws one on the card's top corner (drawSplit / drawStack).
const STICKER_KINDS = ['marks', 'rip', 'stamp', 'burst', 'bubble', 'warning', 'loading', 'error', 'check', 'cross', 'sticky', 'tag', 'emoji', 'arrow'];
function stickerZone(b) {
  const head = headTopSpan(b), top = H * (V ? .085 : .07);
  return { top, bottom: Math.max(top + 160 * U, head - 12 * U) };
}
// the art of a sticker, centred on (0, 0), about s wide; t for the kinds that move
function stickerArt(g, t, b, s, at) {
  const kind = b.kind || 'rip', ink = '#1E1E1E', text = String(b.text || '');
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineCap = 'round';
  const fitText = (str, w, size, weight = 800, fam = SANS, lines = 2) => { const f = fitWrap(g, str, w, size, weight, fam, lines, 14 * U); g.font = font(f.size, weight, fam); return f; };
  const lines = (f, y, lh = 1.04) => f.lines.forEach((ln, i) => txt(g, ln, 0, y + (i - (f.lines.length - 1) / 2) * f.size * lh));
  if (kind === 'rip') {
    const w = s, h = s * 1.18;
    g.beginPath(); g.moveTo(-w / 2, h / 2); g.lineTo(-w / 2, -h / 2 + w / 2); g.arc(0, -h / 2 + w / 2, w / 2, Math.PI, 0); g.lineTo(w / 2, h / 2); g.closePath();
    g.fillStyle = '#D6D5D0'; g.fill(); g.strokeStyle = ink; g.lineWidth = 6 * U; g.stroke();
    g.strokeStyle = 'rgba(30,30,30,.55)'; g.lineWidth = 3.5 * U; g.beginPath(); g.moveTo(w * .18, -h / 2 + w * .1); g.lineTo(w * .1, -h / 2 + w * .2); g.lineTo(w * .2, -h / 2 + w * .27); g.stroke();
    g.fillStyle = ink; g.font = font(w * .3, 700, SERIF); txt(g, 'RIP', 0, -h * .18);
    const f = fitText(text, w * .8, w * .13, 700, SERIF); lines(f, h * .02, 1.05);
    if (b.sub) { g.font = font(w * .095, 700, SERIF); txt(g, b.sub, 0, h * .2 + (f.lines.length - 1) * f.size * .5); }
    const fy = h * .39, pr = w * .045; g.strokeStyle = ink; g.lineWidth = 3 * U; g.fillStyle = '#fff';
    for (let i = 0; i < 5; i++) { const a = i * Math.PI * 2 / 5 - Math.PI / 2; g.beginPath(); g.arc(Math.cos(a) * pr * 1.2, fy + Math.sin(a) * pr * 1.2, pr, 0, Math.PI * 2); g.fill(); g.stroke(); }
    g.beginPath(); g.arc(0, fy, pr * .7, 0, Math.PI * 2); g.fillStyle = ink; g.fill();
  } else if (kind === 'stamp') {
    const tx = (text || 'NEW').toUpperCase(); g.font = font(s * .22, 800); const sc = Math.min(1, s * .86 / g.measureText(tx).width), bw = s, bh = s * .34;
    g.fillStyle = '#fff'; roundRect(g, -bw / 2, -bh / 2, bw, bh, 18 * U); g.fill();
    g.strokeStyle = C.accent; g.lineWidth = 9 * U; g.stroke(); g.lineWidth = 3 * U; roundRect(g, -bw / 2 + 14 * U, -bh / 2 + 14 * U, bw - 28 * U, bh - 28 * U, 10 * U); g.stroke();
    g.fillStyle = C.accent; g.save(); g.scale(sc, 1); txt(g, tx, 0, s * .01); g.restore();
  } else if (kind === 'burst') {
    const n = 14, r0 = s * .5, r1 = s * .38; g.beginPath();
    for (let i = 0; i < n * 2; i++) { const a = i * Math.PI / n - Math.PI / 2, r = i % 2 ? r1 : r0; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
    g.closePath(); g.fillStyle = b.color || C.yellow; g.fill(); g.strokeStyle = ink; g.lineWidth = 5 * U; g.stroke();
    g.fillStyle = ink; const f = fitText(text || 'WOW', s * .56, s * .24, 800, SANS, 2); lines(f, s * .01, .98);
  } else if (kind === 'bubble') {
    g.font = font(s * .14, 800); const f = fitWrap(g, text, s * .82, s * .14, 800, SANS, 3, 14 * U), w = s, h = Math.max(s * .42, f.lines.length * f.size * 1.1 + s * .18);
    g.beginPath(); g.ellipse(0, 0, w / 2, h / 2, 0, 0, Math.PI * 2); g.fillStyle = '#fff'; g.fill();
    g.beginPath(); const tl = b.side === 'left' ? 1 : -1; g.moveTo(tl * w * .12, h * .4); g.lineTo(tl * w * .3, h * .78); g.lineTo(tl * w * .28, h * .36); g.closePath(); g.fill();
    g.strokeStyle = ink; g.lineWidth = 5 * U; g.beginPath(); g.ellipse(0, 0, w / 2, h / 2, 0, 0, Math.PI * 2); g.stroke();
    g.font = font(f.size, 800); g.fillStyle = ink; lines(f, 0, 1.06);
  } else if (kind === 'warning') {
    const r = s * .36, cy = -s * .12;
    g.beginPath(); g.moveTo(0, cy - r); g.lineTo(r * 1.05, cy + r * .78); g.lineTo(-r * 1.05, cy + r * .78); g.closePath(); g.fillStyle = '#FFC400'; g.fill(); g.strokeStyle = ink; g.lineWidth = 9 * U; g.stroke();
    g.fillStyle = ink; g.font = font(r * .95, 800); txt(g, '!', 0, cy + r * .2);
    if (text) { g.font = font(s * .12, 800); const f = fitWrap(g, text.toUpperCase(), s * .92, s * .12, 800, SANS, 1, 14 * U), pw = Math.min(s, g.measureText(f.lines[0]).width + s * .14), py = cy + r * .78 + s * .16;
      g.fillStyle = ink; roundRect(g, -pw / 2, py - s * .09, pw, s * .18, 10 * U); g.fill(); g.font = font(f.size, 800); g.fillStyle = '#FFC400'; txt(g, f.lines[0], 0, py + 2 * U); }
  } else if (kind === 'loading') {
    const w = s, h = s * .42, v = clamp(b.value ?? .07) * eOut(prog(t, at, 1.2)) + .01 * Math.sin(t * 3);
    g.fillStyle = '#17181C'; roundRect(g, -w / 2, -h / 2, w, h, 22 * U); g.fill();
    g.save(); g.translate(-w / 2 + h * .32, -h * .12); g.rotate(t * 5); g.strokeStyle = '#fff'; g.lineWidth = 6 * U; g.beginPath(); g.arc(0, 0, h * .14, 0, Math.PI * 1.4); g.stroke(); g.restore();
    g.textAlign = 'left'; g.fillStyle = '#fff'; const f = fitText(text || 'Loading...', w - h * .65, h * .2, 700, SANS, 1); txt(g, f.lines[0], -w / 2 + h * .55, -h * .12);
    g.textAlign = 'right'; g.font = font(h * .17, 700); g.fillStyle = 'rgba(255,255,255,.6)'; txt(g, `${Math.round(clamp(v) * 100)}%`, w / 2 - h * .2, h * .22);
    const bx = -w / 2 + h * .2, bw = w - h * .8, by = h * .17; g.fillStyle = 'rgba(255,255,255,.14)'; roundRect(g, bx, by, bw, h * .1, h * .05); g.fill();
    g.fillStyle = C.accent; roundRect(g, bx, by, Math.max(h * .1, bw * clamp(v)), h * .1, h * .05); g.fill();
  } else if (kind === 'error') {
    const w = s, h = s * .56; g.fillStyle = '#F6F6F6'; roundRect(g, -w / 2, -h / 2, w, h, 20 * U); g.fill(); g.strokeStyle = 'rgba(0,0,0,.15)'; g.lineWidth = 2 * U; g.stroke();
    const ix = -w / 2 + h * .26, iy = -h * .17; g.fillStyle = C.red; g.beginPath(); g.arc(ix, iy, h * .14, 0, Math.PI * 2); g.fill(); g.fillStyle = '#fff'; g.font = font(h * .2, 800); txt(g, '!', ix, iy + 2 * U);
    g.textAlign = 'left'; g.fillStyle = ink; const f = fitText(text || 'Error', w - h * .6, h * .14, 800, SANS, 1); txt(g, f.lines[0], ix + h * .22, iy - (b.sub ? h * .06 : 0));
    if (b.sub) { const f2 = fitText(b.sub, w - h * .6, h * .1, 500, SANS, 1); g.fillStyle = C.ink2; txt(g, f2.lines[0], ix + h * .22, iy + h * .1); }
    const bw = h * .62, bh = h * .2; g.fillStyle = '#2F6BFF'; roundRect(g, w / 2 - bw - h * .14, h / 2 - bh - h * .12, bw, bh, bh / 2); g.fill();
    g.textAlign = 'center'; g.fillStyle = '#fff'; g.font = font(bh * .5, 700); txt(g, 'OK', w / 2 - bw / 2 - h * .14, h / 2 - bh / 2 - h * .12 + 1 * U);
  } else if (kind === 'check' || kind === 'cross') {
    const r = s * .32, cy = text ? -s * .1 : 0; g.fillStyle = kind === 'check' ? C.green : C.red; g.beginPath(); g.arc(0, cy, r, 0, Math.PI * 2); g.fill();
    drawTick(g, 0, cy, r * .62, prog(t, at + .1, .3), '#fff', kind === 'cross');
    if (text) { g.fillStyle = ink; const f = fitText(text, s * .95, s * .14, 800, SANS, 1); g.fillStyle = '#fff'; const pw = g.measureText(f.lines[0]).width + s * .12;
      g.fillStyle = ink; roundRect(g, -pw / 2, cy + r + s * .04, pw, s * .2, 10 * U); g.fill(); g.fillStyle = '#fff'; txt(g, f.lines[0], 0, cy + r + s * .14 + 1 * U); }
  } else if (kind === 'sticky') {
    const w = s * .9; g.fillStyle = '#FFE066'; g.fillRect(-w / 2, -w / 2, w, w); g.fillStyle = 'rgba(0,0,0,.06)'; g.fillRect(-w / 2, w * .3, w, w * .2);
    g.fillStyle = 'rgba(255,255,255,.55)'; g.save(); g.rotate(-.08); g.fillRect(-w * .2, -w / 2 - w * .07, w * .4, w * .14); g.restore();
    g.fillStyle = ink; const f = fitText(text, w * .8, w * .17, 700, SANS, 4); lines(f, 0, 1.12);
  } else if (kind === 'tag') {
    const w = s, h = s * .46; g.beginPath(); g.moveTo(-w / 2 + h * .45, -h / 2); g.lineTo(w / 2, -h / 2); g.lineTo(w / 2, h / 2); g.lineTo(-w / 2 + h * .45, h / 2); g.lineTo(-w / 2, 0); g.closePath();
    g.fillStyle = b.color || C.accent; g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(-w / 2 + h * .38, 0, h * .09, 0, Math.PI * 2); g.fill();
    const f = fitText(text || '$0', w - h * .9, h * .5, 800, SANS, 1); txt(g, f.lines[0], h * .2, 2 * U);
  } else if (kind === 'emoji') {
    g.font = `${Math.round(s * .72)}px "Apple Color Emoji", "Noto Color Emoji", "Segoe UI Emoji", sans-serif`; txt(g, b.emoji || '🔥', 0, text ? -s * .1 : s * .02);
    if (text) { const f = fitText(text, s * 1.1, s * .17, 800, SANS, 1); const pw = g.measureText(f.lines[0]).width + s * .14; g.fillStyle = ink; roundRect(g, -pw / 2, s * .3, pw, s * .23, 12 * U); g.fill(); g.fillStyle = '#fff'; txt(g, f.lines[0], 0, s * .415 + 1 * U); }
  }
}
// a sticker at (cx, cy), about s wide: the art with a white die-cut rim (the art's silhouette grown by `rim`) and a
// shadow, landing with a bounce (a stamp slams down) and swaying a little while it is up
function drawSticker(g, t, b, cx, cy, s, at, env = 1) {
  const k = prog(t, at - .05, .45); if (k <= 0 || env <= 0) return;
  const pad = s * .55, cw = s + pad * 2, ch = s * 1.6 + pad * 2, key = 'stk' + (b.i ?? '') + (b.kind || '') + Math.round(s);
  const art = scratch(key + 'a', cw, ch), a = clear(art); a.save(); a.translate(cw / 2, ch / 2); stickerArt(a, t, b, s, at); a.restore();
  const rim = clear(scratch(key + 'r', cw, ch)), r = Math.max(8, s * .045);
  for (let i = 0; i < 16; i++) { const an = i * Math.PI / 8; rim.drawImage(art, Math.cos(an) * r, Math.sin(an) * r); }
  rim.globalCompositeOperation = 'source-in'; rim.fillStyle = '#fff'; rim.fillRect(0, 0, cw, ch); rim.globalCompositeOperation = 'source-over'; rim.drawImage(art, 0, 0);
  const stamp = b.kind === 'stamp', kk = stamp ? eOut5(clamp(k * 2.2)) : eBack(clamp(k));
  const sc = stamp ? lerp(1.9, 1, kk) : kk, rot = ((b.rot ?? (b.kind === 'stamp' ? -8 : ((b.i ?? 0) % 2 ? 6 : -6))) + (stamp ? 0 : (1 - eOut(k)) * -12) + Math.sin((t - at) * 1.6) * 1.2) * DEG;
  g.save(); g.globalAlpha *= env * clamp(k * (stamp ? 4 : 3)); g.translate(cx, cy); g.rotate(rot); g.scale(sc, sc);
  shadow(g, 28 * U, 10 * U, .38); g.drawImage(rim.canvas || scratch(key + 'r', cw, ch), -cw / 2, -ch / 2); noShadow(g);
  g.restore();
}
OVER.sticker = function (g, t, b, xf) {
  const at = b.at ?? b.start, env = 1 - eIn(prog(t, b.end - .22, .22)); if (t < at - .05 || env <= 0) return;
  const kind = b.kind || 'rip', z = stickerZone(b);
  if (kind === 'arrow') { g.save(); g.globalAlpha = env; doodleArrow(g, t, b, at, xf, z); g.restore(); return; }
  if (kind === 'marks') { g.save(); g.globalAlpha = env; doodleMarks(g, t, b, at); g.restore(); return; }
  const wide = ['loading', 'error', 'tag', 'stamp', 'bubble'].includes(kind), tall = kind === 'rip' ? 1.2 : ['sticky', 'burst', 'emoji', 'check', 'cross', 'warning'].includes(kind) ? 1 : .6;
  // above the head unless the head leaves too little room there: then beside the body
  let pos = b.pos || 'top';
  if (pos === 'top' && b.y == null && (z.bottom - z.top) / tall < W * (V ? .3 : .14)) pos = b.side === 'left' ? 'left' : 'right';
  let cx, cy, s;
  if (pos === 'left' || pos === 'right') {   // beside the body, at shoulder height
    const sd = pos === 'left' ? -1 : 1, hb = headBox(at, presenterXf(at)); s = (b.size || (wide ? .4 : .3)) * W; cx = W / 2 + sd * (W / 2 - s * .62);
    // under the jaw line, so it never touches the face, and above the platforms' bottom bar
    cy = b.y != null ? H * b.y : clamp(Math.max(H * (V ? .6 : .62), hb.cy + hb.h * .75 + s * .45), H * .3, H - 400 * U - s * .2);
  } else {
    const zh = z.bottom - z.top, side = b.side === 'left' ? -1 : b.side === 'right' ? 1 : 0;
    s = Math.min((b.size || (wide ? .56 : .42)) * W * (V ? 1 : .5), zh / tall); cx = W / 2 + side * W * (V ? .2 : .26); cy = b.y != null ? H * b.y : (z.top + z.bottom) / 2;
  }
  drawSticker(g, t, b, cx, cy, s, at, env);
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
  const pts = []; for (let i = 0; i <= 40; i++) { const u = i / 40, v = 1 - u; pts.push([v * v * v * x0 + 3 * v * v * u * x1 + 3 * v * u * u * x2 + u * u * u * x3 + noise1(u * 6, 3) * 3 * U + boil(t, i, 2), v * v * v * y0 + 3 * v * v * u * y1 + 3 * v * u * u * y2 + u * u * u * y3 + noise1(u * 6, 9) * 3 * U + boil(t, i + 50, 2)]); }
  const ka = eIO(prog(t, at + .05, .45)), n = Math.max(1, Math.round(ka * 40));
  g.save(); g.strokeStyle = '#fff'; g.lineWidth = 7 * U; g.lineCap = 'round'; g.lineJoin = 'round'; g.shadowColor = 'rgba(0,0,0,.4)'; g.shadowBlur = 14 * U;
  g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i <= n; i++) g.lineTo(pts[i][0], pts[i][1]); g.stroke();
  if (ka > .97) { const [ex, ey] = pts[40], [px, py] = pts[36], a = Math.atan2(ey - py, ex - px), al = 34 * U;
    g.beginPath(); g.moveTo(ex - Math.cos(a - .5) * al, ey - Math.sin(a - .5) * al); g.lineTo(ex, ey); g.lineTo(ex - Math.cos(a + .5) * al, ey - Math.sin(a + .5) * al); g.stroke(); }
  g.restore();
}

// ------------------------------------------------------------------ hand-drawn marks around the head
// (Lera 08.12: clean vector stickers "smell of AI"; an editor's marker doodles don't) sticker kind "marks", `mark`:
//   shock    : anime lines bursting from both sides of the head (surprise, "wait what")
//   question : two scribbled question marks over a shoulder (confusion, "why?")
//   exclaim  : "!!" by the head (alarm, a big point)
//   sparkle  : three twinkling stars around the head (something great, new, shiny)
//   sweat    : a drop at the temple (awkward, too hard, too slow)
//   hearts   : two hearts floating up (love it)
// White marker strokes with a dark soft shadow, drawn on in ~0.3 s and "boiling" (re-jittered every 3 frames) like
// hand animation.
function boil(t, i, amp = 3) { const f = Math.floor(t * FPS / 3); return noise1(f * 1.7 + i * 3.1, 41 + i) * amp * U; }
function marker(g, pts, k, t, seed, w = 9) {
  const n = Math.max(1, Math.round(clamp(k) * (pts.length - 1))); if (k <= 0) return;
  g.beginPath(); g.moveTo(pts[0][0] + boil(t, seed), pts[0][1] + boil(t, seed + 1));
  for (let i = 1; i <= n; i++) g.lineTo(pts[i][0] + boil(t, seed + i * 2), pts[i][1] + boil(t, seed + i * 2 + 1));
  // a dark rim under the white line: it reads on a white wall and on a busy painting alike
  const white = g.strokeStyle; g.save(); g.shadowColor = 'transparent'; g.strokeStyle = 'rgba(20,20,20,.75)'; g.lineWidth = (w + 7) * U; g.stroke(); g.restore();
  g.strokeStyle = white; g.lineWidth = w * U; g.stroke();
}
function doodleMarks(g, t, b, at) {
  const hb = headBox(at, presenterXf(at)), top = headTopY(at, presenterXf(at)), r = hb.w * .5, kind = b.mark || 'shock', side = b.side === 'left' ? -1 : 1;
  g.save(); g.strokeStyle = '#fff'; g.fillStyle = '#fff'; g.lineCap = 'round'; g.lineJoin = 'round'; g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = 14 * U; g.shadowOffsetY = 2 * U;
  const k = i => eOut(prog(t, at + i * .06, .22));
  if (kind === 'shock') {
    [-1, 1].forEach((sd, si) => [-.55, -.1, .35].forEach((a, i) => {
      const ang = (sd > 0 ? 0 : Math.PI) + sd * a - (sd > 0 ? .55 : -.55), r0 = r * 1.35, r1 = r * 1.85 + (i === 1 ? 20 * U : 0);
      const cx = hb.cx, cy = hb.cy - hb.h * .15;
      marker(g, [[cx + Math.cos(ang) * r0, cy + Math.sin(ang) * r0], [cx + Math.cos(ang) * r1, cy + Math.sin(ang) * r1]], k(si * 3 + i), t, 10 + si * 9 + i * 3, 10);
    }));
  } else if (kind === 'question' || kind === 'exclaim') {
    [[1.25, -.2, 1], [1.7, .05, .7]].forEach(([dx, dy, sc], i) => {
      const x = hb.cx + side * r * dx, y = Math.max(H * .12, top + hb.h * dy), s = 70 * U * sc, kk = k(i * 2);
      if (kind === 'question') { const pts = []; for (let j = 0; j <= 14; j++) { const a = Math.PI * (1.05 + j / 14 * 1.35); pts.push([x + Math.cos(a) * s * .45, y - s * .35 + Math.sin(a) * s * .45]); } pts.push([x, y + s * .1], [x, y + s * .3]);
        marker(g, pts, kk, t, 30 + i * 20, 10 * sc + 2); if (kk > .95) { g.beginPath(); g.arc(x + boil(t, 60 + i), y + s * .62, 7 * U * sc + 2 * U, 0, Math.PI * 2); g.lineWidth = 4 * U; g.strokeStyle = 'rgba(20,20,20,.75)'; g.stroke(); g.strokeStyle = '#fff'; g.fill(); } }
      else { marker(g, [[x, y - s * .6], [x + 4 * U, y + s * .2]], kk, t, 30 + i * 20, 12 * sc + 2); if (kk > .95) { g.beginPath(); g.arc(x + 4 * U + boil(t, 61 + i), y + s * .55, 8 * U * sc + 2 * U, 0, Math.PI * 2); g.fill(); } }
    });
  } else if (kind === 'sparkle') {
    [[-1.5, -.1, 1], [1.45, -.4, .8], [1.2, .55, .6]].forEach(([dx, dy, sc], i) => {
      const x = hb.cx + r * dx, y = Math.max(H * .12, hb.cy + hb.h * dy), tw = .75 + .25 * Math.sin(t * 7 + i * 2), s = 72 * U * sc * tw * eBack(k(i));
      if (s <= 0) return; g.beginPath(); g.moveTo(x, y - s); g.quadraticCurveTo(x, y, x + s, y); g.quadraticCurveTo(x, y, x, y + s); g.quadraticCurveTo(x, y, x - s, y); g.quadraticCurveTo(x, y, x, y - s); g.lineWidth = 5 * U; g.strokeStyle = 'rgba(20,20,20,.75)'; g.stroke(); g.fill(); g.strokeStyle = '#fff';
    });
  } else if (kind === 'sweat') {
    const x = hb.cx + side * r * 1.05, y = hb.cy - hb.h * .3 + eIn(prog(t, at + .3, 1.2)) * 40 * U, s = 58 * U * eBack(k(0));
    if (s > 0) { g.beginPath(); g.moveTo(x, y - s * 1.3); g.quadraticCurveTo(x + s, y, x, y + s * .7); g.quadraticCurveTo(x - s, y, x, y - s * 1.3); g.fillStyle = 'rgba(150,210,255,.85)'; g.fill(); g.lineWidth = 8 * U; g.stroke(); }
  } else if (kind === 'hearts') {
    [[1.4, 0, 1], [1.8, -.5, .7]].forEach(([dx, dy, sc], i) => {
      const x = hb.cx + side * r * dx, y = hb.cy + hb.h * dy - eOut(prog(t, at, 1.6)) * 60 * U, s = 40 * U * sc * eBack(k(i));
      if (s <= 0) return; g.beginPath(); g.moveTo(x, y + s * .9); g.bezierCurveTo(x - s * 1.4, y - s * .1, x - s * .6, y - s * 1.1, x, y - s * .35); g.bezierCurveTo(x + s * .6, y - s * 1.1, x + s * 1.4, y - s * .1, x, y + s * .9); g.lineWidth = 8 * U; g.stroke();
    });
  }
  g.restore();
}

// ------------------------------------------------------------------ float captions: words beside the head
// captions.look "float": the 1-2 words of a chunk stand beside the head, one under the other, each popping in as it is
// said; chunks alternate sides; a key word (captions.marks) on the mark colour. Where neither side has room they go
// under the chin. Hidden while an inset is up.
function floatCaptions(g, t, c) {
  // one line (Lera 08.12: captions in one line by default), under the chin: each word lands as it is said with a small
  // bounce, a key word (captions.marks) on the accent band
  if (BEATS.some(b => b.type === 'inset' && t >= b.start - .1 && t < b.end)) return;
  const size = (PLAN.captions?.size || 70) * U, words = c.words.map(w => clean(w.w));
  g.save(); g.font = font(size, 800);
  const sp = g.measureText(' ').width * 1.1, ws = words.map(w => g.measureText(w).width), total = ws.reduce((x, y) => x + y, 0) + sp * (words.length - 1);
  const sc = Math.min(1, W * .86 / total), y = clamp(capY(c.s, size, PLAN.captions?.y || .66), H * .45, H - 400 * U);
  g.translate(W / 2, y); g.scale(sc, sc); g.textAlign = 'left'; g.textBaseline = 'middle';
  let x = -total / 2;
  words.forEach((w, j) => {
    const k = prog(t, c.words[j].s - .05, .2), mark = markedWord(c.words[j]);
    if (k > 0) {
      const pop = 1 + .28 * (1 - eBack(k));
      g.save(); g.translate(x + ws[j] / 2, 0); g.scale(pop, pop); g.translate(-ws[j] / 2, 0); g.globalAlpha = clamp(k * 3);
      if (mark) { g.fillStyle = PLAN.captions?.mark || C.accent; g.save(); g.rotate(-.03); roundRect(g, -size * .14, -size * .6, ws[j] + size * .28, size * 1.16, size * .12); g.fill(); g.restore(); g.fillStyle = PLAN.captions?.markInk || '#fff'; }
      else { g.lineJoin = 'round'; g.lineWidth = 10 * U; g.strokeStyle = 'rgba(0,0,0,.55)'; g.strokeText(w, 0, size * .03); g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = 18 * U; g.shadowOffsetY = 3 * U; g.fillStyle = '#fff'; }
      txt(g, w, 0, size * .03); g.restore();
    }
    x += ws[j] + sp;
  });
  g.restore();
}

// ------------------------------------------------------------------ punches: the camera answers what lands
// (Nerd and Lera 08.12: "not enough dynamics") a quick push-in when a lockup, a sticker or a key word lands, and an
// arrival push when the presenter comes back from a card. Only in the creator look.
let HITS = null;
function hitZoom(t) {
  // off by default (Nerd 08.12 on v2: "a very jerky camera, not dynamics but epilepsy"): vfx.punch: true brings it back
  if (!isSplitLook() || !V || PLAN.vfx?.punch !== true) return 1;
  if (!HITS) {
    HITS = { land: [], back: [] };
    for (const b of BEATS) {
      if (b.type === 'lockup') HITS.land.push([(b.at ?? b.start) + .1, .09]);
      if (b.type === 'sticker' && b.kind !== 'arrow') HITS.land.push([(b.at ?? b.start) + (b.kind === 'stamp' ? .08 : .05), b.kind === 'stamp' || b.kind === 'rip' ? .1 : .06]);
      if (b._full && isStack(b) && !b._touchNext) HITS.back.push(b.end);
    }
    for (const m of PLAN.captions?.marks || []) if (m && m.t != null) HITS.land.push([m.t, .07]);
  }
  let z = 0;
  for (const [h, a] of HITS.land) if (t > h - .06 && t < h + .7) z = Math.max(z, a * eOut(prog(t, h - .06, .07)) * (1 - eIO(prog(t, h + .06, .6))));
  for (const e of HITS.back) if (t >= e && t < e + .45) z = Math.max(z, .16 * (1 - eOut(prog(t, e, .45))));
  return 1 + z;
}
// the sound of the creator overlays (real-sfx kinds: whoosh, hit, thump, pop, chime, paper, glitch...)
const MARK_SOUND = { shock: 'hit', question: 'pop', exclaim: 'hit', sparkle: 'chime', sweat: 'pop', hearts: 'pop' };
const STICKER_SOUND = { rip: 'thump', stamp: 'hit', emoji: 'pop', bubble: 'pop', burst: 'hit', check: 'success', cross: 'error', warning: 'error',
  error: 'error', loading: 'data', tag: 'coins', sticky: 'paper' };
function creatorCues(b, add) {
  const at = b.at ?? b.start, look = isSplitLook();
  if (b.type === 'lockup') { add(at - .1, 'whoosh', { len: .35, g: .55 }); add(at + .12, look ? 'hit' : 'pop', { g: look ? .65 : .7 }); }
  if (b.type === 'inset') { add(b.start - .05, 'whoosh', { len: .45, g: .55 }); add(b.end - .3, 'whoosh', { len: .4, g: .45 }); }
  if (b.type === 'sticker') {
    if (b.kind === 'arrow') { add(at, 'paper', { g: .55 }); return; }
    if (b.kind === 'marks') { add(at, 'paper', { g: .5 }); add(at + .05, MARK_SOUND[b.mark || 'shock'] || 'pop', { g: .55 }); return; }
    add(at + (b.kind === 'stamp' ? .08 : 0), STICKER_SOUND[b.kind || 'rip'] || 'pop', { g: .7, len: .4 });
  }
  // the presenter coming back from a card arrives with a low thump under the push-in
  if (look && V && b._full && isStack(b) && !b._touchNext && PLAN.vfx?.punch === true) add(b.end + .02, 'thump', { g: .45 });
}
// a few frames of shake after a hit (lockup band, stamp): px offsets
function shakeAt(t, at, amp = 14) {
  const k = prog(t, at, .28); if (k <= 0 || k >= 1) return [0, 0];
  const d = (1 - k) * amp * U; return [noise1(t * 40, 3) * d, noise1(t * 40, 7) * d];
}

// ------------------------------------------------------------------ the split: card on a dark stage, the presenter under it
// The creator look's 9:16 stack (stack.js hands over here): the header as a small lockup at the top, the card in the
// upper half filling its width, the presenter in a rounded window with an accent rim in the lower half, the words of
// the caption small in the window's top-left corner (as the reference's "effects", "clip").
const SP = (() => {
  // the card's half is the larger one (Nerd 07.12: no empty stage around the cards); the window still shows head and shoulders
  const wx = W * .035, ww = W - wx * 2, wy = H * .565, wh = H * .41;
  return { top: H * .15, bottom: H * .52, h: H * .085, win: { x: wx, y: wy, w: ww, h: wh, r: 40 * U } };
})();
async function drawSplit(g, t, b) {
  if (typeof LINKS === 'function' && LINKS()) return drawLinks(g, t, b);   // the links look draws its own top half (links.js)
  const prev = BEATS.filter(x => x._full && x !== b && touching(x, b)).pop(), next = BEATS.find(x => x._full && x !== b && touching(b, x));
  stageBg(g, t);
  const tz = b.toast ? 130 * U : 0, box = await stackBox(b), sv = clear(L.st), zw = W * .93, zh = SP.bottom - SP.top - tz;
  STACKING = true;
  try { await SCENES[b.type](sv, t, b); } finally { STACKING = false; }
  const tall = b.type === "tweet", s0 = tall ? Math.min(W * .93 / box.w, 1.4) : Math.min(zw / box.w, zh / box.h, b.scale || 1.6);
  // the card's motion (Nerd 08.12: dynamic, not flat): in from the right (from the window's side when the presenter was
  // on), a slow push while it is up, out to the left into the next one; a small turn that settles
  const fromCard = prev && isStack(prev), toCard = next && isStack(next);
  const kin = prog(t, b.start - .02, fromCard ? .32 : .4), kout = toCard ? prog(t, b.end - .2, .2) : 0;
  const push = 1 + .045 * eIO(prog(t, b.start, b.end - b.start)), s = s0 * push * (fromCard ? 1 : lerp(.82, 1, eBack(kin)));
  const dw = box.w * s, dh = box.h * s, cy = (SP.top + SP.bottom - tz) / 2;
  const dx = fromCard ? (1 - eOut5(kin)) * W * .9 : 0, dy = fromCard ? 0 : (1 - eOut5(kin)) * 120 * U, ox = -eIn(kout) * W * .9;
  const rot = (fromCard ? (1 - eOut(kin)) * 4 : (1 - eOut(kin)) * -3) * DEG + Math.sin(t * .9 + b.i) * .35 * DEG;
  const blur = (fromCard ? Math.sin(Math.PI * clamp(kin)) : 0) * 10 + eIn(kout) * 12;
  const cover = coverOf(b);
  g.save(); g.globalAlpha = fromCard ? 1 : clamp(kin * 3); g.translate(W / 2 + dx + ox, cy + dy); g.rotate(rot); g.translate(-W / 2, -cy);
  if (blur > .5) g.filter = `blur(${(blur * U).toFixed(1)}px)`;
  const x0 = W / 2 - dw / 2, y0 = tall && dh > zh ? SP.top : cy - dh / 2, hh = tall && dh > zh ? zh : dh;
  // a card with no card of its own (logos, a hub, a flow of pills) stands on a light screen: its dark ink must read
  // on the dark stage (Nerd 08.12, the MCP hub's labels)
  if (cover < .8 || NO_CARD.has(b.type)) { shadow(g, 50 * U, 18 * U, .45); g.fillStyle = C.paper2 || '#F4F4F2'; roundRect(g, x0 - 18 * U, y0 - 18 * U, dw + 36 * U, hh + 36 * U, 34 * U); g.fill(); noShadow(g); }
  if (tall && dh > zh) {
    const shown = zh / s; blit(g, L.st, box.x, box.y, box.w, shown, x0, SP.top, dw, zh);
    const fade = 110 * U, gr = g.createLinearGradient(0, SP.top + zh - fade, 0, SP.top + zh), stc = C.stage || '#121314';
    gr.addColorStop(0, hexA(stc, 0)); gr.addColorStop(1, stc); g.fillStyle = gr; g.fillRect(0, SP.top + zh - fade, W, fade);
  } else softBlit(g, L.st, box, x0, y0, dw, dh);
  g.restore();
  if (b.toast) drawToast(g, t, b.toast, Math.min(cy + dh / 2 + 70 * U, SP.bottom - 50 * U), b);
  // the header: a small lockup, kept still when the card before had the same one
  const [l1, l2] = headOf(b), same = prev && isStack(prev) && headOf(prev).join('|') === [l1, l2].join('|'), from = b.start - .05;
  const tmp = scratch('lockMeasure', 8, 8).getContext('2d'), m = lockupSize(tmp, l1, l2, W * .9, 92 * U);
  drawLockup(g, l1, l2, W / 2, Math.max(H * .075, SP.top - 24 * U - m.h), W * .9, 92 * U, same ? 1 : prog(t, from, .3), same ? 1 : prog(t, from + .12, .4), { shadow: false, slam: !same });
  // the window rises in from below when the presenter was full frame
  const wk = fromCard ? 1 : eOut5(prog(t, b.start - .02, .36));
  g.save(); g.translate(0, (1 - wk) * H * .4); await drawPopWindow(g, t, SP.win); g.restore();
  if (b.sticker) { const st = { kind: 'burst', ...b.sticker, i: b.i }, sa = st.at ?? (b.start + .5);   // a sticker on the card's top corner
    const ss = (st.size || .3) * W; drawSticker(g, t, st, W * (st.side === 'left' ? .17 : .83), SP.top + ss * .55, ss, sa, 1 - eIn(prog(t, b.end - .2, .2))); }
  if (wk > .9) windowWords(g, t);
}
// scenes that draw no card of their own (tiles, pills, a hub, nodes): their labels are dark ink, so on the dark stage
// they always stand on the light screen (Nerd 08.12: "Cursor, Claude, GPT" under the logos did not read)
const NO_CARD = new Set(['logos', 'apps', 'flow', 'roadmap', 'swap', 'mindmap']);
// how much of its box a card covers with solid pixels on its last frame (stackBox): < .8 = no card of its own
function coverOf(b) { return b._cover ?? 1; }
// the dark stage, alive: an accent glow drifting behind the card, a softer one low, a vignette
function stageBg(g, t) {
  const st = C.stage || '#121314'; g.fillStyle = st; g.fillRect(0, 0, W, H);
  const gx = W * (.5 + .18 * Math.sin(t * .35)), gy = H * (.3 + .04 * Math.cos(t * .5)), r = W * .75;
  let gr = g.createRadialGradient(gx, gy, 0, gx, gy, r); gr.addColorStop(0, hexA(C.accent, .2)); gr.addColorStop(1, hexA(C.accent, 0));
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
  const hx = W * (.5 - .2 * Math.sin(t * .27 + 1)); gr = g.createRadialGradient(hx, H * .62, 0, hx, H * .62, W * .6); gr.addColorStop(0, 'rgba(90,110,255,.10)'); gr.addColorStop(1, 'rgba(90,110,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
}
// the presenter's window with the head breaking out of its top edge (Nerd 07.12, as in the reference: the matte lifts
// her out of the frame). The take is framed so the top of the head sits ~POP px above the window; what of her is
// above the window's top edge is drawn from the matte over the stage. Without a matte: the plain window.
const POP = 78;
let POP_AIM = null;
function popAim() {
  if (POP_AIM) return POP_AIM;
  const med = a => { const v = [...a].sort((p, q) => p - q); return v[Math.floor(v.length / 2)]; };
  return (POP_AIM = { x: AIM?.x?.length ? med(AIM.x) : FACE.cx, top: TRACK?.top?.length ? med(TRACK.top) : null });
}
async function drawPopWindow(g, t, w) {
  const aim = popAim(), m = STYLE.popout === false || aim.top == null ? null : await matte(t * FPS + 1);
  if (!m) { await drawWindow(g, t, w); if (STYLE.rim === false) return; g.save(); g.strokeStyle = C.accent; g.lineWidth = 5 * U; roundRect(g, w.x, w.y, w.w, w.h, w.r); g.stroke(); g.restore(); return; }
  const img = await frame(t * FPS + 1), sw = INFO.width, sh = INFO.height, asp = w.w / w.h, ht = aim.top * sh;
  // the widest crop that puts the face in the middle and the head top POP px above the window, inside the take
  let cw, ch, cx, cy;
  for (let zoom = 1; zoom <= 2.4; zoom += .04) {
    cw = Math.min(sw, sh * asp) / zoom; ch = cw / asp; const k = w.w / cw;
    cx = clamp(aim.x * sw, cw / 2, sw - cw / 2); cy = ht + POP * U / k + ch / 2;
    if (cy + ch / 2 <= sh && Math.abs(cx - aim.x * sw) < cw * .12) break;
  }
  cy = Math.min(cy, sh - ch / 2);
  const k = w.w / cw, ox = w.x - (cx - cw / 2) * k, oy = w.y - (cy - ch / 2) * k;
  g.save(); shadow(g, 40 * U, 16 * U, .3); g.fillStyle = '#222'; roundRect(g, w.x, w.y, w.w, w.h, w.r); g.fill(); noShadow(g);
  roundRect(g, w.x, w.y, w.w, w.h, w.r); g.clip(); g.drawImage(img, ox, oy, sw * k, sh * k); g.restore();
  if (STYLE.rim !== false) { g.save(); g.strokeStyle = C.accent; g.lineWidth = 5 * U; roundRect(g, w.x, w.y, w.w, w.h, w.r); g.stroke(); g.restore(); }   // glow: no rim
  // her, cut out by the matte, over the window's top edge (and its rim)
  const c = clear(L.cut); c.drawImage(img, ox, oy, sw * k, sh * k); c.globalCompositeOperation = 'destination-in'; c.drawImage(m, ox, oy, sw * k, sh * k); c.globalCompositeOperation = 'source-over';
  g.save(); g.beginPath(); g.rect(w.x, 0, w.w, w.y + w.r); g.clip(); g.drawImage(L.cut, 0, 0); g.restore();
}
function windowWords(g, t) {
  const c = CHUNKS.find(x => t >= x.s - .02 && t < x.until); if (!c) return;
  const size = 50 * U, x0 = SP.win.x + 44 * U, y0 = SP.win.y + 52 * U;
  g.save(); g.font = font(size, 800); g.textAlign = 'left'; g.textBaseline = 'top';
  let x = x0;
  c.words.forEach((w, j) => {
    const k = eOut(prog(t, w.s - .04, .14)), word = clean(w.w), ww = g.measureText(word).width; if (k <= 0) { x += ww + size * .28; return; }
    g.save(); g.globalAlpha = clamp(k * 1.6); g.shadowColor = 'rgba(0,0,0,.65)'; g.shadowBlur = 16 * U; g.shadowOffsetY = 2 * U;
    if (markedWord(w)) { g.shadowColor = 'transparent'; g.fillStyle = PLAN.captions?.mark || C.accent; roundRect(g, x - size * .12, y0 - size * .08 + (1 - k) * 8 * U, ww + size * .24, size * 1.16, size * .12); g.fill(); }
    g.fillStyle = '#fff'; txt(g, word, x, y0 + (1 - k) * 8 * U); g.restore();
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
