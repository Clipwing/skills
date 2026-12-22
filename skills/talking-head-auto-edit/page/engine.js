// talking-head-auto-edit engine, part 5: the timeline. Edit rules are enforced here, whatever the plan says:
//   - the presenter is never on screen for a moment between two full-screen beats (a gap < GAP_CLOSE is closed: the
//     first beat runs on and the two hand over card to card);
//   - every change between the presenter and a full-screen beat is a transition, never a hard cut. Transitions keep
//     the whole frame (no shrunken or cropped screens, no dark gaps): a soft blur dissolve or a push-in zoom;
//   - framing cuts that would land right next to a beat are dropped;
//   - the film ends on the presenter's last line; an end screen runs after it only when the plan asks for one.
// The renderer (scripts/render.mjs) waits for window.__ready, then calls `await window.seek(t)` for every frame.
'use strict';

const MIN_SHOT = 1.6;                                  // shortest time the presenter may be on screen before the end screen
const GAP_CLOSE = 3.4;                                 // a presenter shot shorter than this between two beats is cut out
const TR = { cut: 0, blur: .5, zoom: .45, leak: .7, flash: .3, fade: .45, self: 0 };
const TR_ALIAS = { whip: 'blur', slide: 'blur', push3d: 'blur' };   // older plans: the editors read these as cheap
const SELF = new Set(['split']);
let BEATS = [], FULL;

function buildBeats() {
  FULL = new Set(Object.keys(SCENES));
  // a text field given as {text, logo|domain} (10.12: an apps hub read "[object Object]"): its words, its mark aside
  const flat = b => { for (const k of ['center', 'title', 'label', 'via', 'head', 'text', 'kicker_text']) { const v = b[k]; if (v && typeof v === 'object' && !Array.isArray(v) && (v.text || v.name)) { b[k] = String(v.text || v.name); if (v.logo || v.domain) b[k + 'Logo'] = v.logo || v.text || v.name; } } return b; };
  let beats = (PLAN.beats || []).map((b, i) => flat({ ...beatDigits(b), i })).filter(b => b.end > b.start).sort((a, b) => a.start - b.start);
  const full = beats.filter(b => FULL.has(b.type));
  // the last thing a card says must stay readable: at least READ s after it lands (+ a little per character)
  const READ = 1.6;
  full.forEach(b => { if (TR_ALIAS[b.in]) b.in = TR_ALIAS[b.in]; if (TR_ALIAS[b.out]) b.out = TR_ALIAS[b.out]; });
  if (['clean', 'links', 'glow'].includes(PLAN.style || 'clean')) full.forEach(b => { for (const k of ['in', 'out']) if (b[k] === 'leak' || b[k] === 'flash') b[k] = 'cut'; });   // no leaks or flashes in clean (and links)
  full.forEach((b, i) => {
    // a quote stays until its last word has been said and read (never into the next card). A title is not stretched
    // here: it must not hang while the presenter talks on; scripts/hold.py gives it a pause in the voice instead
    if (b.type === 'quote') {
      // ...but no longer: it leaves soon after the sentence is said, the presenter carries on
      const sp = spokenTimes(b.text || '', b.start - .3, b.end + 2).filter(x => x != null), lastW = sp.length ? WORDS.find(w => w.s === sp[sp.length - 1]) : null;
      const need = Math.max(b.start + 1.6, (lastW ? lastW.e : b.start + 1) + .5), next = full[i + 1];
      b.end = next ? Math.min(need, next.start) : need;
    }
    const its = [...(b.items || []), ...(b.steps || []), ...(b.bars || []), ...(b.parts || []), ...(b.rows || []), ...(b.nodes || []), ...(b.left?.items || []), ...(b.right?.items || [])].filter(x => x.at != null);
    if (!its.length) return;
    const last = its.reduce((a, x) => x.at > a.at ? x : a), len = String(last.text || (last.cells || []).join(' ') || last.label || '').length;
    const need2 = last.at + READ + Math.min(1.2, len * .03), next = full[i + 1];
    // never into a `say` that follows (Lera's short lines back on the presenter keep their place)
    const say = beats.find(w => w.type === 'say' && w.start >= b.end - .1), stop = Math.min(next ? next.start : Infinity, say ? say.start : Infinity);
    if (b.end < need2) b.end = Math.min(need2, stop);
  });
  // close short gaps and overlaps between full-screen beats
  // (a gap that holds words beside the presenter is meant to be on the presenter: it stays)
  const holdsWords = (a, n) => beats.some(w => !FULL.has(w.type) && ['words', 'punch', 'tiles', 'lockup', 'sticker', 'inset'].includes(w.type) && w.end > a.end + .3 && w.start < n.start - .3);   // a punchline or badges on the presenter keep the gap (Lera's "Here's the real story.")
  // a `say` (Lera's look, 09.12: "And nobody can check.", "But there are no proofs out yet.") is a short beat back on
  // the presenter between two cards, 0.7 s and up: its gap stays
  const says = (a, n) => beats.some(w => w.type === 'say' && w.start < n.start - .1 && w.end > a.end + .1);
  for (let i = 0; i + 1 < full.length; i++) { const a = full[i], n = full[i + 1]; if (n.start - a.end < (says(a, n) ? .6 : holdsWords(a, n) ? MIN_SHOT : GAP_CLOSE)) a.end = n.start; }
  if (full[0] && full[0].start < 1) full[0].start = 0;
  // the end screen: only when the plan asks for it ("endscreen": {...}); by default the film ends on the last line
  if (PLAN.endscreen && typeof PLAN.endscreen === 'object' && !full.some(b => b.type === 'endscreen')) {
    const es = { type: 'endscreen', ...(PLAN.endscreen || {}), i: 999, out: 'end' };   // the film ends on it: no way out
    es.start = SPEECH_END + (es.hold ?? .5); es.end = es.start + (es.dur || 4.5);
    const last = full[full.length - 1]; if (last && last.end > es.start - MIN_SHOT) { last.end = Math.min(last.end, es.start); if (es.start - last.end < MIN_SHOT) last.end = es.start; }
    full.push(es); beats.push(es);
  }
  DUR = Math.max(PLAN.duration || 0, INFO.duration, ...full.map(b => b.end));
  // transitions: presenter <-> beat always moves; card -> card hands over
  const cyc = (list, i) => list[i % list.length];
  full.forEach((b, i) => {
    const prev = full[i - 1], next = full[i + 1];
    const touchPrev = prev && Math.abs(prev.end - b.start) < .05, touchNext = next && Math.abs(next.start - b.end) < .05;
    b._full = true;
    if (SELF.has(b.type)) { b.in = touchPrev ? (b.in && b.in !== 'self' ? b.in : 'blur') : 'self'; b.out = touchNext ? 'cut' : 'self'; return; }
    // 9:16: a change of screen is a clean cut with a whoosh (Lera's reels; Nerd 03.12: never blur her while she talks);
    // the stack's cards still hand over among themselves. 16:9 keeps its soft hand-overs (approved 01.12).
    const soft = !V || PLAN.transitions === 'soft';
    if (touchPrev) b.in = b.in && b.in !== 'cut' ? b.in : (soft ? 'blur' : 'cut');                // card to card
    else b.in = b.in && b.in !== 'cut' ? b.in : (!soft ? 'cut' : b.type === 'endscreen' ? 'blur' : cyc(['blur', 'zoom'], i));
    if (touchNext) b.out = 'cut';                                         // the next beat's entrance takes over
    else b.out = b.out && b.out !== 'cut' ? b.out : (!soft ? 'cut' : cyc(['blur', 'zoom'], i + 1));
    b._touchPrev = !!touchPrev; b._touchNext = !!touchNext;
  });
  // 9:16 stack (stack.js): stacked cards that touch hand over inside the middle tier, header and window staying put
  full.forEach((b, i) => { if (!isStack(b)) return; if (isStack(full[i - 1]) && touching(full[i - 1], b)) b.in = 'cut'; if (isStack(full[i + 1]) && touching(b, full[i + 1])) b.out = 'cut'; });
  // overlays never run under a full-screen beat
  beats = beats.filter(b => {
    if (b._full) return true;
    for (const f of full) { if (b.start < f.end && b.end > f.start) { if (b.start >= f.start) b.start = f.end; else b.end = Math.min(b.end, f.start); } }
    return b.end - b.start > .4;
  });
  BEATS = beats.sort((a, b) => a.start - b.start);
  // framing cuts right before / after a beat read as a stutter
  TALK = TALK.filter((k, i) => i === 0 || !full.some(f => (k.t > f.end - .05 && k.t - f.end < 1.2) || (k.t < f.start && f.start - k.t < 1.2) || (k.t >= f.start && k.t < f.end)));
}
function firstAt(b) {
  const its = [...(b.items || []), ...(b.steps || []), ...(b.bars || []), ...(b.parts || []), ...(b.rows || []), ...(b.nodes || []), ...(b.left?.items || []), ...(b.right?.items || [])].map(x => x && x.at).filter(x => x != null);
  return its.length ? Math.min(...its) : null;
}
function fullAt(t) { return BEATS.filter(b => b._full && t >= b.start - (TR[b.in] || 0) / 2 && t < b.end + (TR[b.out] || 0) / 2); }

async function drawState(g, t, beat) {   // beat null = presenter + overlays
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.filter = 'none'; g.globalCompositeOperation = 'source-over';
  if (beat) { if (isStack(beat)) await drawStack(g, t, beat); else await SCENES[beat.type](g, t, beat); }
  else {
    const xf = await drawPresenter(g, Math.min(t, SPEECH_END + 1));
    for (const b of BEATS) if (!b._full && t >= b.start && t < b.end && OVER[b.type] && !(PLAN.style === 'glow' && ['say', 'punch', 'words'].includes(b.type))) await OVER[b.type](g, t, b, xf);
    if (BRAND.logo && BRAND.watermark) { g.save(); g.globalAlpha = .85; const lw = 120 * U, lh = lw * BRAND.logo.height / BRAND.logo.width; g.drawImage(BRAND.logo, W - lw - 40 * U, 36 * U, lw, lh); g.restore(); }
  }
  g.restore();
}

// one transition between state A (at time t) and state B
async function transition(kind, k, t, A, B) {
  const a = clear(L.a), b = clear(L.b);
  await drawState(a, t, A); await drawState(b, t, B);
  const out = ctx; out.save();
  if (kind === 'blur') {
    // A goes soft and drifts a little closer, B comes out of the same softness and settles; they cross in the middle
    out.fillStyle = C.paper; out.fillRect(0, 0, W, H);
    const bl = Math.sin(Math.PI * k) * 24 * U, mix = eIO(clamp((k - .3) / .4));
    const draw = (src, s2, alpha) => { if (alpha <= 0) return; out.save(); out.globalAlpha = alpha; out.translate(W / 2, H / 2); out.scale(s2, s2); out.translate(-W / 2, -H / 2); if (bl > .3) out.filter = `blur(${bl.toFixed(1)}px)`; out.drawImage(src, 0, 0); out.restore(); };
    draw(L.a, 1 + .04 * eIO(k), 1); draw(L.b, 1.04 - .04 * eIO(k), mix);
  } else if (kind === 'zoom') {
    if (k < .5) { const kk = eIn(k * 2); zoomBlur(out, L.a, 1 + kk * .5, .12 * kk); }
    else { const kk = eOut((k - .5) * 2); zoomBlur(out, L.b, 1.35 - .35 * kk, .1 * (1 - kk)); }
  } else if (kind === 'leak') {
    out.drawImage(L.a, 0, 0); out.globalAlpha = eIO(k); out.drawImage(L.b, 0, 0); out.globalAlpha = 1; lightLeak(out, k);
  } else if (kind === 'flash') {
    out.drawImage(k < .5 ? L.a : L.b, 0, 0); flash(out, Math.sin(Math.PI * k) * .95);
  } else { out.drawImage(L.a, 0, 0); out.globalAlpha = eIO(k); out.drawImage(L.b, 0, 0); }
  out.restore();
}
function hblur(g, src, amount) {
  if (amount < .04) { g.drawImage(src, 0, 0); return; }
  const n = Math.max(8, Math.round(W / (1 + amount * 90))), x = clear(L.tmp2); x.imageSmoothingQuality = 'high';
  x.drawImage(src, 0, 0, W, H, 0, 0, n, H);
  g.save(); g.imageSmoothingQuality = 'high'; g.drawImage(L.tmp2, 0, 0, n, H, 0, 0, W, H);
  g.globalAlpha = 1 - amount; g.drawImage(src, 0, 0); g.restore();
}
function zoomBlur(g, src, scale, amount, cx = W / 2, cy = H / 2, n = 9) {
  g.save();
  for (let i = 0; i < n; i++) { const s = scale * (1 + amount * i / n); g.globalAlpha = 1 / (i + 1); g.setTransform(s, 0, 0, s, cx - cx * s, cy - cy * s); g.drawImage(src, 0, 0); }
  g.restore();
}
function lightLeak(g, k) {
  if (k <= 0) return;
  g.save(); g.globalCompositeOperation = 'screen';
  [[.15 + .7 * k, .3, '255,150,60'], [.9 - .6 * k, .75, '255,70,120'], [.5, .5, '255,220,170']].forEach(([bx, by, col], i) => {
    const a = Math.sin(Math.PI * clamp(k)) * (i === 2 ? .55 : .85), r = g.createRadialGradient(bx * W, by * H, 0, bx * W, by * H, Math.max(W, H) * (.45 + .1 * i));
    r.addColorStop(0, `rgba(${col},${a})`); r.addColorStop(1, `rgba(${col},0)`); g.fillStyle = r; g.fillRect(0, 0, W, H);
  });
  g.restore();
}
function flash(g, k) { if (k > 0) { g.save(); g.globalAlpha = k; g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.restore(); } }
function grain(g, t, amount) {
  if (!amount) return;
  const f = Math.round(t * FPS), lk = SPR.grain[f % SPR.grain.length], ox = Math.floor(hash(f * 3) * 256 * U), oy = Math.floor(hash(f * 5) * 256 * U);
  g.save(); g.globalAlpha = amount; g.globalCompositeOperation = 'overlay';
  g.drawImage(lk, ox, oy, W - ox, H - oy, 0, 0, W - ox, H - oy);
  if (ox) g.drawImage(lk, 0, oy, ox, H - oy, W - ox, 0, ox, H - oy);
  if (oy) g.drawImage(lk, ox, 0, W - ox, oy, 0, H - oy, W - ox, oy);
  if (ox && oy) g.drawImage(lk, 0, 0, ox, oy, W - ox, H - oy, ox, oy);
  g.restore();
}

// ------------------------------------------------------------------ captions (9:16 only by default)
let CHUNKS = [];
// A revision's fixes to the captions (Lera 11.12; the voice is not touched, edit.py caption_lines does the same):
// `captions.edits` [{from, to, text}] show the person's words over the words said from `from` to `to`, and
// `captions.breaks` [t] start a new line at the word said at t.
function captionWords() {
  let ws = WORDS.map(w => ({ ...w }));
  for (const ed of PLAN.captions?.edits || []) {
    const a = +ed.from, z = +ed.to, text = String(ed.text || '').split(/\s+/).filter(Boolean);
    const inside = ws.filter(w => w.s >= a - .02 && w.s < z); if (!inside.length || !text.length) continue;
    const s0 = inside[0].s, e0 = Math.max(...inside.map(w => w.e)), step = (e0 - s0) / text.length, at = ws.indexOf(inside[0]);
    ws = [...ws.slice(0, at), ...text.map((t, k) => ({ w: t, s: s0 + k * step, e: s0 + (k + 1) * step - .02 })), ...ws.slice(at).filter(w => !inside.includes(w))];
  }
  return ws;
}
// Line breaks (Lera 11.12: "this should be on the next frame, it's not the same sentence"): a line never runs across
// the end of a sentence, a clause mark (, ; : —), a pause or a break the plan asks for (`captions.breaks`: the times
// of the words a new line starts on; `captions.joins`: the times of words that stay on the line before; edit.py
// caption_lines cuts the same lines). A longer
// phrase splits into even lines (`captions.words` words, about `captions.chars` letters), never ending on a small word
// ("the", "to", "of"...) and never leaving one word alone.
const WEAK = new Set(['a', 'an', 'the', 'to', 'of', 'and', 'or', 'but', 'nor', 'in', 'on', 'at', 'for', 'with', 'by', 'from', 'as', 'into', 'onto', 'about', 'than', 'that', 'this', 'these', 'those', 'is', 'are', 'was', 'were', 'be', 'been', 'my', 'your', 'our', 'their', 'his', 'her', 'its', 'i', 'we', 'you', 'they', 'he', 'she', 'it', 'not', 'no', 'so', 'if', 'very', 'just', 'will', 'can', 'would', 'could', 'has', 'have', 'had', 'do', 'does', 'did', 'whose', 'which', 'who', 'what', "it's", "i'm", "we're", "you're", "they're", "don't"]);
const bare = w => String(w).toLowerCase().replace(/[^a-z0-9']/g, '');
const num = w => /^[$€£]?\d/.test(String(w));
const glued = (a, b) => (num(a) && /^(to|or|-|–|x|%|percent)$/i.test(bare(b) || b)) || (/^(to|or)$/i.test(bare(a)) && num(b));
// the glow look (Nerd 15.12, the reference): one word at a time; a name stays whole ("Palo Alto", "Unit 42", "Claude
// Code") and a number keeps its unit ("531 domains"), at most 3 words / 18 letters
function glowSplit(ws) {
  const cap = w => /^["“(]?[A-Z0-9]/.test(String(w.w)) && !/^(I|A)$/.test(String(w.w)), out = [];
  ws.forEach((w, i) => {
    const cur = out[out.length - 1], p = cur && cur[cur.length - 1];
    const join = cur && !w._break && cur.length < 3 && cur.map(x => x.w).join(' ').length + 1 + String(w.w).length <= 18 && !/[.,;:!?]["'”’)]*$/.test(String(p.w))
      && (w._join || glued(p.w, w.w) || (cur.length === 1 && num(p.w) && !num(w.w) && !WEAK.has(bare(w.w))) || (cap(p) && cap(w) && !num(p.w)) || (cap(p) && num(w.w)));
    if (join) cur.push(w); else out.push([w]);
  });
  return out;
}
function splitPhrase(ws, max, maxCh) {
  if (PLAN.captions?.look === 'glow') return glowSplit(ws);
  const len = w => String(w.w).length, n = ws.length;
  if (n <= 1) return [ws];
  const total = ws.reduce((a, w) => a + len(w), 0) + n - 1, lines = Math.max(Math.ceil(n / max), Math.ceil(total / maxCh)), ideal = total / lines;
  const cost = (i, j) => {   // the words i..j-1 on one line
    const k = j - i, ch = ws.slice(i, j).reduce((a, w) => a + len(w), 0) + k - 1;
    if (k > max + 1 || (k > 1 && ch > maxCh + 4)) return 1e9;   // a line that wouldn't fit the width: never (a long word alone still may)
    let c = (ch - ideal) ** 2 + (k > max ? 600 : 0) + Math.max(0, ch - maxCh) * 80;
    if (j < n && WEAK.has(bare(ws[j - 1].w))) c += 500;   // a line never ends on a small word
    if (j < n && glued(ws[j - 1].w, ws[j].w)) c += 800;   // nor splits "3 to 10", "$5 or $10"
    if (j < n && ws[j]._join) c += 5000;                  // nor a word a note joins to the line before
    if (k === 1 && n > 1) c += 400;                       // nor leaves one word alone
    return c + 60;                                        // fewer lines, all else equal
  };
  const best = [0], from = [0];
  for (let j = 1; j <= n; j++) { best[j] = Infinity; for (let i = Math.max(0, j - max - 1); i < j; i++) { const c = best[i] + cost(i, j); if (c < best[j]) { best[j] = c; from[j] = i; } } }
  const out = []; for (let j = n; j > 0; j = from[j]) out.unshift(ws.slice(from[j], j));
  return out;
}
function buildCaptions() {
  CHUNKS = [];
  const max = PLAN.captions?.words || 3, maxCh = PLAN.captions?.chars || 20, CW = captionWords();
  const near = t => { let k = -1, d = .3; CW.forEach((w, i) => { const x = Math.abs(w.s - t); if (x < d) { d = x; k = i; } }); return k; };
  const breaks = new Set((PLAN.captions?.breaks || []).map(t => near(+t)).filter(i => i > 0));
  const joins = new Set((PLAN.captions?.joins || []).map(t => near(+t)).filter(i => i > 0));
  // the words a `say` prints itself are not captions too (Lera 12.12, "why do the captions repeat so often": the line
  // before the say already showed "own research", then the say "research."); a note that turns captions on there wins
  const says = PLAN.style === 'glow' ? [] : BEATS.filter(b => b.type === 'say' && b.captions !== true);   // glow draws no say: its words stay captions
  const bySay = w => says.some(b => w.s >= b.start - .15 && w.s < b.end - .05) && capsForced(w.s) !== 'on';
  const phrases = []; let cur = [];
  CW.forEach((w, i) => {
    if (bySay(w)) { if (cur.length) phrases.push(cur); cur = []; return; }
    const prev = CW[i - 1], p = prev ? String(prev.w) : '';
    const cut = prev && !joins.has(i) && (breaks.has(i) || /[.!?…]["'”’)\]]*$/.test(p) || /[,;:—–]["'”’)\]]*$/.test(p) || w.s - prev.e > .3);
    if (cut && cur.length) { phrases.push(cur); cur = []; }
    cur.push(joins.has(i) ? { ...w, _join: true } : w);
  });
  if (cur.length) phrases.push(cur);
  for (const ph of phrases) for (const line of splitPhrase(ph, max, maxCh)) CHUNKS.push({ s: line[0].s, e: line[line.length - 1].e, words: line });
  CHUNKS.forEach((c, i) => { const n = CHUNKS[i + 1]; c.until = n ? Math.min(n.s, c.e + .35) : c.e + .4; });
}
// Captions are on under every scene (Lera 11.12: "there should be no such rule"): over the presenter they are the big
// line; on a stacked card the pill above the presenter's window (stack.js); on any other full-screen scene the same
// pill low in the frame, clear of the platform's bottom bar. They step aside only for what already prints the spoken
// words (a `punch`, a `say`, a callout, the subscribe button). A note always wins: `captions.show` / `captions.hide`
// ([{start, end}] in seconds) or `captions: true | false` on a beat turns them on or off there, whatever the default.
function capsForced(t) {
  const inSpan = x => x && t >= +x.start && t < +x.end;
  if ((PLAN.captions?.hide || []).some(inSpan)) return 'off';
  if ((PLAN.captions?.show || []).some(inSpan)) return 'on';
  const b = BEATS.find(b => typeof b.captions === 'boolean' && t >= b.start && t < b.end);
  return b ? (b.captions ? 'on' : 'off') : null;
}
// 'big' (the presenter's captions), 'pill' (low pill over a full-screen scene) or 'none' (a stacked card draws its own
// pill, or the captions step aside)
function captionMode(t, active) {
  const forced = capsForced(t), cur = active.find(x => t >= x.start && t < x.end);
  if (forced === 'off') return 'none';
  if (cur) {
    if (typeof isStack === 'function' && isStack(cur)) return 'none';
    if (['photo', 'video', 'image'].includes(cur.type) && !cur.caption) return 'big';
    return 'pill';
  }
  const over = V ? ['callout', 'subscribe', 'punch', 'say'] : ['words', 'callout', 'subscribe', 'punch', 'say'];
  const covered = BEATS.some(b => !b._full && over.includes(b.type) && !(PLAN.style === 'glow' && ['say', 'punch'].includes(b.type)) && t >= b.start - .15 && t < b.end + .1);
  return covered && forced !== 'on' ? 'none' : 'big';
}
// the captions' line in 9:16: at captions.y (0.7) unless the face reaches it; then under the chin, at most 0.88
// (Nerd 03.12: captions over Lera's mouth and chin)
function capY(t, size, want) {
  const y0 = H * want;
  if (!V || typeof presenterXf !== 'function') return y0;
  const xf = presenterXf(t), a = aimAt(t), chin = xf.y + (a.y + (FACE.h || .3) * .62) * xf.sh * xf.s;
  return clamp(Math.max(y0, chin + size * .75), y0, H - 400 * U);   // never into the bottom 400 px (platform captions and buttons)
}
const clean = w => (PLAN.captions?.upper ? w.toUpperCase() : w).replace(/[.,;:!?]+$/, m => m.includes('?') || m.includes('!') ? m : '');
function captions(g, t, hide) {
  const c = CHUNKS.find(c => t >= c.s - .02 && t < c.until); if (!c || hide) return;
  if (PLAN.captions?.look === 'soft') return softCaptions(g, t, c);
  if (PLAN.captions?.look === 'float') return floatCaptions(g, t, c);   // the creator look: words beside the head (creator.js)
  if (PLAN.captions?.look === 'glow') return glowCaptions(g, t, c);     // the glow look: one word at a time (glow.js)
  const size = (PLAN.captions?.size || 84) * U, y = capY(t, size, PLAN.captions?.y || .7), pop = 1 + .07 * (1 - eOut(prog(t, c.s, .14)));
  g.save(); g.translate(W / 2, y); g.scale(pop, pop); g.font = font(size, 800); g.textAlign = 'left'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  const text = c.words.map(w => clean(w.w)), sp = g.measureText(' ').width, widths = text.map(x => g.measureText(x).width);
  const total = widths.reduce((a, b) => a + b, 0) + sp * (text.length - 1), scale = Math.min(1, W * .88 / total); g.scale(scale, scale);
  let x = -total / 2;
  text.forEach((w, i) => {
    const active = t >= c.words[i].s && t < (c.words[i + 1]?.s ?? c.until);
    g.lineWidth = 14 * U; g.strokeStyle = 'rgba(0,0,0,.92)'; g.strokeText(w, x, 0);
    g.fillStyle = active && PLAN.captions?.highlight !== false ? (PLAN.captions?.color || '#FFE14D') : '#fff'; txt(g, w, x, 0); x += widths[i] + sp;
  });
  g.restore();
}

// Lera's reels (Nerd 02.12): bold white words with a soft shadow, the words still to come dim, a key word (captions.marks)
// on a lime block in dark ink
function markedWord(w) {
  const k = String(w.w).toLowerCase().replace(/[^a-z0-9']/g, '');
  return (PLAN.captions?.marks || []).some(m => typeof m === 'string' ? m.toLowerCase().split(/\s+/).includes(k)
    : String(m.w || '').toLowerCase().split(/\s+/).includes(k) && (m.t == null || Math.abs(m.t - w.s) < .6));
}
function softCaptions(g, t, c) {
  const size = (PLAN.captions?.size || 76) * U, y = capY(t, size, PLAN.captions?.y || .7), pop = 1 + .05 * (1 - eOut(prog(t, c.s, .14)));
  g.save(); g.translate(W / 2, y); g.scale(pop, pop); g.font = font(size, 800); g.textAlign = 'left'; g.textBaseline = 'middle';
  const text = c.words.map(w => clean(w.w)), sp = g.measureText(' ').width, widths = text.map(x => g.measureText(x).width);
  const total = widths.reduce((a, b) => a + b, 0) + sp * (text.length - 1), scale = Math.min(1, W * .86 / total); g.scale(scale, scale);
  let x = -total / 2;
  text.forEach((w, i) => {
    const said = t >= c.words[i].s - .03, mark = markedWord(c.words[i]);
    if (mark && said) { const k = eOut(prog(t, c.words[i].s - .03, .15)); g.save(); g.fillStyle = PLAN.captions?.mark || '#D9F45B'; roundRect(g, x - size * .14, -size * .62, (widths[i] + size * .28) * k, size * 1.2, size * .14); g.fill(); g.restore(); }
    g.save(); if (!(mark && said)) { g.shadowColor = 'rgba(0,0,0,.55)'; g.shadowBlur = 18 * U; g.shadowOffsetY = 3 * U; }
    g.fillStyle = mark && said ? C.ink : '#fff'; txt(g, w, x, size * .03); g.restore();
    x += widths[i] + sp;
  });
  g.restore();
}

// ------------------------------------------------------------------ one frame
async function seek(t) {
  t = clamp(t, 0, DUR - 1e-3);
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.filter = 'none'; ctx.globalAlpha = 1; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; ctx.shadowBlur = 0; ctx.shadowColor = 'transparent'; ctx.setLineDash([]); ctx.canvas.__boxes = [];
  if (typeof FILM !== 'undefined' && FILM) { await drawFilm(ctx, t); if (CHECK) window.BAD = [...filmCut(ctx), ...filmCrypt(ctx), ...filmOver(t)]; return; }   // film.js: the whole edit as one scene
  const active = fullAt(t);
  let drawn = false, inTransition = false;
  for (const b of active) {
    const din = TR[b.in] || 0, dout = TR[b.out] || 0;
    if (din && t < b.start + din / 2) {
      const prev = BEATS.filter(x => x._full && x !== b && Math.abs(x.end - b.start) < .05).pop() || null;
      await transition(b.in, (t - (b.start - din / 2)) / din, t, prev, b); drawn = inTransition = true; break;
    }
    if (dout && t >= b.end - dout / 2) {
      const next = BEATS.find(x => x._full && x !== b && Math.abs(x.start - b.end) < .05);
      if (next && (TR[next.in] || 0)) continue;
      await transition(b.out, (t - (b.end - dout / 2)) / dout, t, b, next || null); drawn = inTransition = true; break;
    }
  }
  if (!drawn) { const b = active.find(x => t >= x.start && t < x.end) || null; await drawState(ctx, t, b); }
  // no light leaks or flashes in the clean look (Lera 08.12: she doesn't like them; one came back over a `say` 10.12)
  const noFlash = ['clean', 'links', 'glow'].includes(PLAN.style || 'clean');
  for (const a of noFlash ? [] : PLAN.accents || []) { if (t >= a.t && t < a.t + (a.d || .6)) { const k = (t - a.t) / (a.d || .6); if (a.type === 'leak') lightLeak(ctx, k); if (a.type === 'flash') flash(ctx, Math.sin(Math.PI * k) * .9); } }
  if (PLAN.captions?.enabled ?? V) {
    const mode = captionMode(t, active);
    if (mode === 'big') captions(ctx, t, false);
    else if (mode === 'pill' && typeof pillCaption === 'function') pillCaption(ctx, t, V ? H - 470 * U : H * .9, V ? 46 : 34);
  }
  if (PLAN.vfx?.intro === 'pixel') pixelIntro(ctx, t);   // the creator look's opening (creator.js)
  grain(ctx, t, PLAN.vfx?.grain ?? 0);   // off unless asked: the picture stays clean (Lera 2026-12-02)
  if (CHECK) {   // text that leaves the frame (or sits within 12 px of its edge) while it is readable
    const m = 12 * U; window.BAD = inTransition ? [] : (ctx.canvas.__boxes || []).filter(b => b.a > .35).filter(b => b.pts.some(([x, y]) => x < m || x > W - m || y < m || y > H - m)).map(b => { const xs = b.pts.map(p => p[0]), ys = b.pts.map(p => p[1]); return [b.s, [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)].map(v => Math.round(v)).join(',')]; });
  }
}

// ------------------------------------------------------------------ sound cues for real-sfx
function buildCues() {
  const cues = [], add = (t, type, extra = {}) => { if (typeof t === 'number' && t >= 0 && t < DUR) cues.push({ t: +t.toFixed(3), type, ...extra }); };
  if (PLAN.vfx?.intro === 'pixel') add(0, 'glitch', { g: .5 });
  for (const b of BEATS) {
    const din = TR[b.in] || 0;
    if (b._full) {
      if (['blur', 'zoom'].includes(b.in)) add(b.start - din / 2, 'whoosh', { len: din + .15 });
      if (b.in === 'leak') add(b.start - .3, 'whoosh', { len: .8, g: .6 });
      if (b.in === 'flash') add(b.start, 'hit', { g: .6 });
      if (b.in === 'self') add(b.start, 'whoosh', { len: .7, g: .6 });
      if (['blur', 'zoom'].includes(b.out)) add(b.end - TR[b.out] / 2, 'whoosh', { len: TR[b.out] + .15, g: .8 });
      if (b.out === 'self') add(b.end - .7, 'whoosh', { len: .7, g: .55 });
      // the glow look cuts silently between presenter and cards (Lera / Nerd 15.12: a boom at the start, a stray whoosh at the end)
      if (V && b.in === 'cut' && !b._touchPrev && PLAN.style !== 'glow') add(b.start - .08, 'whoosh', { len: .35, g: .6 });     // presenter -> card
      if (V && b.out === 'cut' && !b._touchNext && PLAN.style !== 'glow') add(b.end - .08, 'whoosh', { len: .35, g: .8 });     // card -> presenter: louder into the face
    }
    const at = (x, i, d, s = .6) => x?.at ?? (b.start + d + i * s);
    if (b.type === 'title') add(b.start - .1, 'key', { len: (b.text || '').length / (b.cps || 24), n: (b.text || '').length });
    if (b.type === 'search') { const q = b.query || ''; add(b.start + .3, 'key', { len: q.length / (b.cps || 16), n: q.length }); }
    if (b.type === 'list') (b.items || []).forEach((it, i) => add(at(it, i, .6, .9), 'pop', { g: .8 }));
    if (b.type === 'compare') [b.left, b.right].forEach((c, ci) => { add(b.start + ci * .45, 'pop', { g: .7 }); (c?.items || []).forEach((it, i) => add(at(it, i, .8 + ci * 1.6, .7), 'tick', { g: .5 })); });
    if (b.type === 'mindmap') { add(b.start + .05, 'pop'); (b.nodes || []).forEach((n, i) => add(at(n, i, .5, .8) + .2, 'pop', { g: .8 })); }
    if (b.type === 'stat') { add(b.start + .3, 'tick', { g: .5 }); add(b.start + .3 + (b.count ?? 1.4), 'chime', { g: .6 }); }
    if (b.type === 'bars') (b.bars || []).forEach((x, i) => add(at(x, i, .4, .35), 'pop', { g: .6 }));
    if (b.type === 'donut') (b.parts || []).forEach((x, i) => add(at(x, i, .3, .4), 'pop', { g: .6 }));
    if (b.type === 'table') (b.rows || []).forEach((r, i) => add((Array.isArray(r) ? null : r.at) ?? (b.start + .5 + i * .5), 'tick', { g: .5 }));
    if (b.type === 'roadmap') (b.steps || []).forEach((s, i) => add(at(s, i, .5, 1), 'pop', { g: .8 }));
    if (b.type === 'split') (b.items || []).forEach((it, i) => add(at(it, i, .9, .6), 'pop', { g: .6 }));
    if (b.type === 'photo' || b.type === 'video' || b.type === 'image') add(b.start + .05, 'whoosh', { len: .5, g: .45 });
    if (b.type === 'quote') add(b.start + .1, 'whoosh', { len: .6, g: .5 });
    if (b.type === 'words') (b.items || []).forEach((it, i) => add(at(it, i, 0, .6), 'whoosh', { len: .35, g: .45 }));
    if (b.type === 'callout') add(b.start, 'pop', { g: .6 });
    if (b.type === 'code') (b.lines || []).forEach((ln, i) => { const s = String(ln.text ?? ln); add(ln.at ?? (b.start + .4 + i * .5), 'key', { len: s.length / (b.cps || 40), n: s.length, g: .5 }); });
    if (b.type === 'notify' || b.type === 'cards') (b.items || []).forEach((x, i) => add(at(x, i, .3, .7), 'pop', { g: .7 }));
    if (b.type === 'meter') (b.bars || []).forEach((x, i) => add(at(x, i, .3, .8), 'tick', { g: .5 }));
    if (b.type === 'apps') (b.nodes || []).forEach((x, i) => add(at(x, i, .4, .6), 'pop', { g: .7 }));
    // (glow draws no say / punch - their moments are the presenter with captions - so they make no sound either)
    if (b.type === 'punch' && PLAN.style !== 'glow') (b.items || [b]).forEach((x, i) => add(at(x, i, 0, 1), 'whoosh', { len: .35, g: .4 }));
    if (b.type === 'say' && PLAN.style !== 'glow') add(b.start, 'whoosh', { len: .3, g: .35 });
    if (b.type === 'endscreen') { add(b.start + .8, 'pop'); add(b.start + 1.7, 'click'); }
    // the stack's cards (Lera's reels) and the overlays from her refs (03.12)
    if (b.type === 'tweet' && b.montage) { const ps = (b.posts || []).slice(0, 3), gp = Math.max(1.8, (b.end - b.start - .3) / Math.max(1, ps.length)); ps.forEach((x, i) => add(b.start + i * gp, i ? 'whoosh' : 'pop', { g: .55 })); }   // a swipe as each post takes the screen
    else if (b.type === 'tweet') (b.posts && b.posts.length ? b.posts : [b]).forEach((x, i) => add(x.at ?? (i ? b.start + .2 + i * 1.1 : b.start), 'pop', { g: i ? .7 : .55 }));
    if (b.type === 'article') add(b.start, 'pop', { g: .55 });
    if (b.type === 'swap') { const s0 = b.at ?? (b.start + 1.2); add(b.start + .2, 'pop', { g: .5 }); add(s0, 'tick', { g: .6 }); add(s0 + .3, 'pop', { g: .7 }); }
    if (b.type === 'tiles') (b.items || []).forEach((x, i) => add(at(x, i, 0, .5), 'pop', { g: .75 }));
    if (b.type === 'logos') { (b.items || []).forEach((x, i) => add(at(x, i, .3, .4), 'pop', { g: .6 })); if (b.group) add(b.group.at ?? (b.end - 1.6), 'whoosh', { len: .5, g: .45 }), add((b.group.at ?? (b.end - 1.6)) + .3, 'pop', { g: .7 }); }
    if (b.type === 'big') { add(b.start + .2, 'tick', { g: .5 }); add(b.start + .2 + (b.count ?? 1.4), 'chime', { g: .55 }); }
    if (b.type === 'chat') (b.messages || []).forEach((x, i) => add(at(x, i, .3, 1.2), 'pop', { g: .6 }));
    if (b.type === 'flow' || b.type === 'calendar') (b.steps || b.marks || []).forEach((x, i) => add(at(x, i, .3, .8), 'pop', { g: .6 }));
    if (b.type === 'beforeafter') { add(b.before?.at ?? (b.start + .3), 'pop', { g: .6 }); add(b.after?.at ?? (b.start + 1.6), 'pop', { g: .75 }); }
    if (b.type === 'browser') { const u = b.url || ''; add(b.start + .3, 'key', { len: u.length / (b.cps || 22), n: u.length, g: .5 }); }
    if (b.toast) add(b.toast.at ?? (b.start + 1.2), 'chime', { g: .55 });
    leraCues(b, add);      // the sounds of the clean look's own events (Nerd 10.12: a sound for every event)
    creatorCues(b, add);   // the overlays of creator.js (lockup, sticker, inset) and the creator look's punches
    if (typeof glowCues === 'function') glowCues(b, add);   // the glow look: heads typing in, cards pushing
  }
  for (const k of TALK) if (k.snap) add(k.t, 'whoosh', { len: .25, g: .3 });
  if (!['clean', 'links', 'glow'].includes(PLAN.style || 'clean')) for (const a of PLAN.accents || []) add(a.t, a.type === 'flash' ? 'hit' : 'whoosh', { len: a.d || .6, g: .5 });
  return cues.sort((a, b) => a.t - b.t);
}

// ------------------------------------------------------------------ style: the look's tokens (styles/<name>/style.json)
// "clean" is the default; other looks for talking-head edits come as more folders in styles/ (styles/README.md)
let STYLE = { name: 'clean' };
async function loadStyle() {
  const name = String(PLAN.style || 'clean').replace(/[^a-z0-9-]/gi, '');
  const st = await loadJSON(`/style/${name}/style.json`, null);
  if (!st) throw new Error(`no style "${name}" in styles/`);
  STYLE = st;
  if (st.colors) C = { ...C, ...st.colors };
  if (st.captions) PLAN.captions = { ...st.captions, ...(PLAN.captions || {}) };
  // a look whose captions are part of the picture keeps their shape whatever the plan says (glow: one word at a time,
  // where the reference has them); the plan's own hide / show / breaks / joins / marks still hold
  if (st.captions && st.captions_lock) for (const k of ['look', 'words', 'chars', 'size', 'y', 'highlight', 'upper']) if (k in st.captions) PLAN.captions[k] = st.captions[k];
  // the look's defaults for the plan (vfx, transitions, jumpzoom...): the plan's own values win
  for (const [k, v] of Object.entries(st.plan || {})) PLAN[k] = v && typeof v === 'object' && !Array.isArray(v) ? { ...v, ...(PLAN[k] || {}) } : (PLAN[k] ?? v);
  const face = async (fam, file, weights) => { for (const w of weights) { const f = new FontFace(fam, `url(/style/${name}/${file})`, { weight: String(w) }); await f.load(); document.fonts.add(f); } };
  if (st.fonts?.head) { await face('StyleHead', st.fonts.head, [800]); HEAD = 'StyleHead, ' + HEAD; }
  if (st.fonts?.body) { await face('StyleBody', st.fonts.body, [500, 600, 700, 800]); SANS = 'StyleBody, ' + SANS; }
  if (st.fonts?.serif) { await face('StyleSerif', st.fonts.serif, [700]); SERIF = 'StyleSerif, ' + SERIF; }
}

// ------------------------------------------------------------------ brand kit (optional): colours, fonts, logo
let BRAND = {};
async function loadBrand() {
  if (!PLAN.brand) return;
  const br = typeof PLAN.brand === 'string' ? await loadJSON('/assets/' + PLAN.brand, {}) : PLAN.brand;
  const base = typeof PLAN.brand === 'string' ? PLAN.brand.replace(/[^/]*$/, '') : '';
  BRAND = br;
  if (br.colors) C = { ...C, ...br.colors };
  const face = async (fam, file, weights) => { for (const w of weights) { const f = new FontFace(fam, `url(/assets/${base}${file})`, { weight: String(w) }); await f.load(); document.fonts.add(f); } };
  if (br.fonts?.head) { await face('BrandHead', br.fonts.head, [800]); HEAD = 'BrandHead, ' + HEAD; }
  if (br.fonts?.body) { await face('BrandBody', br.fonts.body, [500, 600, 700]); SANS = 'BrandBody, ' + SANS; }
  if (br.fonts?.serif) { await face('BrandSerif', br.fonts.serif, [700]); SERIF = 'BrandSerif, ' + SERIF; }
  if (br.logo) BRAND.logo = await loadImage(`/assets/${base}${br.logo}`);
}

// ------------------------------------------------------------------ boot
(async () => {
  try {
    if (!GL) throw new Error('WebGL2 is not available in this browser');
    [PLAN, WORDS, FACE, INFO, TRACK] = await Promise.all([loadJSON('/data/plan.json', {}), loadJSON('/data/words.json', []), loadJSON('/data/face.json', { cx: .5, cy: .38, w: .16, h: .3 }), loadJSON('/data/info.json', null), loadJSON('/data/track.json', null)]);
    { const cut = await loadJSON('/data/cut.json', null);   // the pause cuts, in output seconds (jumpZoom)
      if (cut && cut.ranges && cut.ranges.length > 1) { let acc = 0; CUT_T = cut.ranges.slice(0, -1).map(([a, b]) => (acc += b - a)); } }
    if (!INFO) throw new Error('no /data/info.json: run prepare.py first');
    FPS = INFO.fps; SPEECH_END = WORDS.length ? WORDS[WORDS.length - 1].e : INFO.duration; DUR = INFO.duration;
    await loadStyle();
    await loadLogos(); await loadLogoPictures();
    await loadBrand();
    if (typeof loadLotties === 'function') await loadLotties(PLAN);   // lottie.js: the animations the plan names
    for (const b of PLAN.beats || []) {
      for (const s of [b.src, ...(b.srcs || [])]) if (s && ['image', 'photo'].includes(b.type) && !IMG[s]) IMG[s] = await loadImage('/assets/' + s);
      if (b.type === 'video' && b.src && !SEQ[b.src]) SEQ[b.src] = await loadJSON(`/assets/${b.src}/seq.json`, null);
      if (b.type === 'browser' && b.shot && !IMG[b.shot]) { try { IMG[b.shot] = await loadImage('/assets/' + b.shot); } catch { /* the drawn page */ } }
      if (b.type === 'article') for (const s2 of [b.top_img, b.head_img, b.quote_img]) if (s2 && !IMG[s2]) { try { IMG[s2] = await loadImage('/assets/' + s2); } catch { /* no card */ } }
      if (b.type === 'live') for (const s2 of b.images || []) if (s2 && !IMG[s2]) { try { IMG[s2] = await loadImage('/assets/' + s2); } catch { /* A.image gives false */ } }
      if (b.type === 'tweet') for (const q of (b.posts && b.posts.length ? b.posts : [b])) for (const s2 of [q.shot, q.shot_mark]) if (s2 && !IMG[s2]) { try { IMG[s2] = await loadImage('/assets/' + s2); } catch { /* drawn without it */ } }
    }
    for (const [w, fam] of [[800, SANS], [700, SANS], [600, SANS], [500, SANS], [700, SERIF]]) await document.fonts.load(font(40, w, fam));
    makeSprites(); buildTalk(); buildBeats(); buildCaptions();
    if (typeof loadFilm === 'function') await loadFilm();
    window.DURATION = DUR; window.FPS = FPS; window.CUES = typeof FILM !== 'undefined' && FILM ? filmCues() : buildCues(); window.seek = seek; window.ASPECT = ASPECT;
    window.TIMELINE = { duration: DUR, fps: FPS, beats: BEATS.map(b => ({ i: b.i, type: b.type, start: b.start, end: b.end, in: b.in, out: b.out, full: !!b._full })), talk: TALK };
    window.BEATS_INFO = BEATS.filter(b => b._full || b.type === 'words').map(b => ({ type: b.type, start: b.start, end: b.end, in: b.in, out: b.out }));
    await seek(0);
    window.__ready = true;
  } catch (e) { console.error(e); window.__failed = String(e && e.stack || e); }
})();
