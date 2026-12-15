# Live scenes: a card written for one video

The library's cards (`references/visuals.md`) are templates: a list, a meter, a flow. Where an idea deserves its own
picture (a process that moves, a thing that fills up, breaks, races, piles up, gets faster) the plan asks for a
**live scene** instead (Nerd 08.12: "the screens are boring; make new elements for each video"), and Claude writes
its animation as a small JavaScript function. It stands in the edit like any card: it has a `head`, it sits in the
stack / split / wide layouts, it gets its pose and hand-overs.

## In the plan

```json
{"type": "live", "start": 12.2, "end": 16.2, "head": "Step, stop, sync|repeat", "height": 560,
 "brief": "An agent runs round a loop of three nodes (do a step, stop, sync), stopping at each; a step counter climbs to 40.",
 "logos": [{"text": "Slack", "domain": "slack.com"}],
 "fallback": {"type": "list", "items": [{"text": "Do a step"}, {"text": "Stop"}, {"text": "Sync"}]}}
```

- `brief`: what is on the card and what moves, when (by the words), 1-4 sentences. Concrete: the things named in the
  words, their real names, numbers that are said.
- `height`: 320-760 card units (the card is 950 wide); 520-620 suits most.
- `logos`: the real logos the scene will draw (`A.logo(name)`), each with its `domain`: they are fetched first.
- `fallback`: a complete library card for the same idea; it takes the scene's place when its code fails.
- `code` is written afterwards (avatar/edit.py, one Claude call per scene) and checked by rendering stills: an error
  puts the fallback in its place.

When to use one: 1-3 per video, for the ideas that are a process, a change, a comparison of speeds or sizes, a
metaphor the words draw ("eats the memory", "one by one", "in parallel", "piles up", "breaks"). Not for a post, an
article, a number alone (`big`), a quote.

## Writing the code

The code is the BODY of `function (c, t, A)`, run on every frame:
- `c`: the card's 2D canvas context, already scaled to card units: x 0..A.w (950), y 0..A.h (`height`), (0, 0) at the
  top-left. The white card is already drawn under it, clipped to its rounded corners.
- `t`: seconds since the beat started (0..A.dur).
- `A`: the helpers below.

Rules (the renderer and the checker hold you to them):
- **Pure**: draw from `t` alone; no state kept between frames, no `Math.random` (use `A.noise(x, seed)`), no timers, no
  DOM, no fetch, no `await`. Plain ES2020.
- **Always moving, never jittery**: something eases every ~0.5 s (an item lands, a bar grows, a dot travels, a counter
  runs), with `A.ease.out`, `A.ease.inOut`, `A.ease.back` over 0.3-0.6 s. No shaking, no flicker, no camera moves.
- **On the words**: time the moments by `A.word('memory')` (seconds from the beat start when the word is said), not
  by guesses; the first thing lands by 0.4 s.
- **Full and readable** (checked: a card that is under ~10 % drawn once it is going is sent back): use the whole card,
  big shapes (80+ units) and panels, not thin lines and dots on white: put the things on filled panels
  (`A.panel` with `A.C.paper2` or a tint of the accent), give a diagram's boxes real size (200 x 90 and up), fill the
  empty half with the number, the label or the result the words give; text 28-56 units (titles 34-44), dark ink (`A.ink`) on the white card,
  at most ~12 words on screen, everything inside 30 units of the edges. Real names from the words.
- **The look's colours**: `A.accent` for the point, `A.C.green` / `A.C.red` for good / bad, `A.mute` for secondary text (in Lera's look, Clean 9:16, they are the lime marker and ink: never write a hex red, green or blue there; the lime is a fill under ink, never lime text, numbers or icons on white or grey: Lera 11.12),
  greys `rgba(0,0,0,.08-.15)` for tracks and outlines. Panels with `A.panel` (soft shadow 0.1-0.25).
- Under ~4000 characters.

## In the links look

There is no white card: the scene is drawn straight on the deep teal stage (`references/style-links.md`). `A.ink` is
the light text colour, `A.mute` the secondary one, `A.C.line` the teal outline, `A.C.paper` the deep panel (`A.panel`'s
default), `A.accent` coral for one thing only. Draw it as the look draws its cards: brands as white circles with their
logo, ideas as outlined circles, relations as arrows with a short label; each element fades in with a short rise on its
word. The colour rules for Lera's look below do not apply here.

## A, the helpers

| helper | does |
|---|---|
| `A.w`, `A.h`, `A.dur` | the card's size in units, the beat's length in seconds |
| `A.C`, `A.accent`, `A.ink`, `A.mute` | the look's colours (`A.C.green`, `A.C.red`, `A.C.lime`, `A.C.blue`, `A.C.line`, `A.C.paper2`) |
| `A.prog(t, start, dur)` | 0..1 as t goes from start to start + dur (clamped) |
| `A.ease.out / in / inOut / back / out5` | easing of a 0..1 value |
| `A.lerp(a, b, k)`, `A.clamp(x, lo=0, hi=1)`, `A.noise(x, seed)` | maths; noise is smooth, -1..1 |
| `A.font(size, weight=800, family='sans')` | sets `c.font`; family sans, serif, mono, head |
| `A.text(s, x, y, {size, weight, color, align, base, maxW, family})` | draws text (middle baseline by default), shrinks to maxW; returns its width |
| `A.wrap(s, maxW, size, weight, lines, family)` | `{lines, size}`: the text broken to fit |
| `A.rect(x, y, w, h, r)` | a rounded-rectangle path (then `c.fill()` / `c.stroke()`) |
| `A.panel(x, y, w, h, {fill, r, shadow, stroke, lw})` | a filled rounded panel |
| `A.chip(x, y, text, color, {size, fill})` | a pill label; returns its width |
| `A.image(src, x, y, w, h, {fit, crop, r, opacity, shadow})` | one of the beat's own `images` (a post's or a page's shot) in the box: `fit` contain (default) or cover, `crop` {x, y, w, h} as 0..1 of the picture, `r` corners, `opacity` 0..1; false when missing |
| `A.logo(name, x, y, size, {flat})` | the real logo (from `logos`) on a white tile centred at x, y; false when missing (then write the name) |
| `A.tick(x, y, r, k, color, cross)` | a tick (or a cross) drawn to k |
| `A.bar(x, y, w, h, k, color, back)` | a progress bar filled to k |
| `A.arrow(x1, y1, x2, y2, k, {color, lw, curve, head})` | an arrow drawn to k, curved by `curve` units |
| `A.cursor(x, y, press)` | a mouse pointer, pressed while press > 0 |
| `A.count(from, to, k, decimals)` | a number counting up, as text |
| `A.word(w)` | seconds from the beat start when the word w is said, or null |

Plus the whole canvas API on `c` (save / restore, translate, rotate, scale, arc, bezierCurveTo, gradients, globalAlpha).

## Example 1: a loop that runs ("Do one step, stop, sync. Do the next step, stop, sync.")

```js
// "Do one step, stop, sync. Do the next step, stop, sync." -- an agent going round a loop, one tool at a time
const cx = A.w / 2, cy = A.h / 2 + 30, R = 190;
A.text('The agent loop', 40, 52, { size: 34 });
const steps = Math.floor(A.count(1, 40, A.ease.inOut(A.prog(t, 0.2, A.dur - 0.4))));
A.chip(A.w - 250, 52, 'step ' + steps + ' / 40', A.accent);
const nodes = [['Do a step', -Math.PI / 2], ['Stop', Math.PI / 6], ['Sync', Math.PI * 5 / 6]];
// the ring, drawn on
c.strokeStyle = 'rgba(0,0,0,.12)'; c.lineWidth = 10; c.beginPath();
c.arc(cx, cy, R, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * A.ease.out(A.prog(t, 0, 0.6))); c.stroke();
// the agent runs round: one lap per ~1.8 s, slowing at each node (stop-and-go)
const lap = t / 1.8, seg = Math.floor(lap * 3), f = lap * 3 - seg, eased = (seg + A.ease.inOut(Math.min(1, f * 1.6))) / 3;
const a = -Math.PI / 2 + eased * Math.PI * 2;
c.strokeStyle = A.accent; c.lineWidth = 10; c.lineCap = 'round'; c.beginPath(); c.arc(cx, cy, R, a - 0.7, a); c.stroke();
nodes.forEach(([label, ang], i) => {
  const x = cx + Math.cos(ang) * R, y = cy + Math.sin(ang) * R, here = seg % 3 === i && f > 0.6;
  const k = A.ease.back(A.prog(t, 0.15 + i * 0.12, 0.4)); if (k <= 0) return;
  c.save(); c.translate(x, y); c.scale(k * (here ? 1.12 : 1), k * (here ? 1.12 : 1));
  A.panel(-95, -34, 190, 68, { fill: here ? A.accent : '#fff', r: 34, shadow: 0.18, stroke: here ? null : 'rgba(0,0,0,.1)' });
  A.text(label, 0, 2, { size: 30, align: 'center', color: here ? '#fff' : A.ink }); c.restore();
});
c.fillStyle = A.ink; c.beginPath(); c.arc(cx + Math.cos(a) * R, cy + Math.sin(a) * R, 16, 0, Math.PI * 2); c.fill();
A.text('one tool at a time', cx, cy, { size: 30, align: 'center', color: A.mute, weight: 700 });
```

## Example 2: something fills up ("the full list of tools takes up space in its memory before you even ask")

```js
// "the full list of tools takes up space in its memory before you even ask anything" -- tool cards pour into the
// agent's memory until it is full, the question never fits
const bx = 60, by = 110, bw = A.w - 120, bh = A.h - 170;
A.text('Agent memory', 40, 56, { size: 34 });
A.panel(bx, by, bw, bh, { fill: '#F4F3EF', r: 22, stroke: 'rgba(0,0,0,.1)' });
const tools = ['gmail.send', 'slack.post', 'notion.query', 'calendar.add', 'drive.search', 'github.pr', 'jira.issue', 'sheets.read', 'zoom.call', 'figma.get', 'stripe.charge', 'linear.task'];
const cols = 3, gw = (bw - 40) / cols, gh = 58;
let filled = 0;
tools.forEach((name, i) => {
  const at = 0.3 + i * 0.22, k = A.ease.out5(A.prog(t, at, 0.35)); if (k <= 0) return; filled = i + 1;
  const col = i % cols, row = Math.floor(i / cols), x = bx + 20 + col * gw, y = by + bh - 20 - (row + 1) * (gh + 12);
  c.save(); c.globalAlpha = Math.min(1, k * 2); c.translate(0, -(1 - k) * 260);
  A.panel(x, y, gw - 14, gh, { fill: '#fff', r: 14, shadow: 0.12 });
  A.text(name, x + 18, y + gh / 2, { size: 24, weight: 700, family: 'mono', maxW: gw - 50 }); c.restore();
});
const full = filled / tools.length, q = A.word('ask') ?? A.dur - 1.2;
A.bar(bx, A.h - 40, bw - 150, 14, full, full > 0.85 ? A.ink : A.accent);
A.text(Math.round(full * 100) + '%', A.w - 70, A.h - 33, { size: 28, align: 'right', color: A.ink });
// the question arrives and bounces off the full memory
const kq = A.prog(t, q, 0.6); if (kq > 0) {
  const y = by - 40 + Math.sin(kq * Math.PI) * 60;
  c.save(); c.translate(A.w / 2, y); c.rotate(Math.sin(t * 20) * 0.03 * (1 - kq));
  A.panel(-170, -30, 340, 60, { fill: A.ink, r: 30, shadow: 0.25 }); A.text('your question', 0, 2, { size: 28, align: 'center', color: '#fff' }); c.restore();
}
```

## In the glow look (Nerd 15.12)

`A` also has the look's own moves (page/glow.js `glowLiveApi`), so a scene moves like the rest of the film: `A.brand`
(a real logo as a glowing app tile springing in, with `glint` / `ring`), `A.node` / `A.tile`, `A.plate` (a red tag or
an outlined box), `A.link` (a dotted line drawing with a bright dot at its head), `A.window` (a dark app window in the
glowing blue frame), `A.frame`, `A.beam` (a light beam scanning down once), `A.matrix` (the dot panel with a sweeping
red band), `A.spotlight` (dim all but a rect, a red box round it), `A.type` (typing with a red caret), `A.glint`,
`A.arrive`, `A.pop(start, dur)` (a raw 0..1 progress for springs), `A.spring` / `A.back` / `A.expo`. Card units (950
wide), times from the beat start. A window or panel zooms in from small: `0.82 + 0.18 * A.back(k, 1.2)`.

Lera's rules for scenes in the glow look (15.12): no word floating on its own (each sits on a plate, a tile, a window
or an axis); at least 40 units between neighbours (a plate never glued to a bar); logos between x 120 and 830; the
scene never repeats the card's head as a plate; a brand set already shown on a card becomes generic tiles or `{ }`
blocks here; a process said as words is a timeline of blocks that fills as it is said.
A comparison names both sides and the measure on the picture itself and lands a verdict with content (a number, a
short verdict), never a bare "="; text never overlaps a chart or line; a scene is never repeated later in the film.
Glow, Lera 15.12: every logo has its name under it; a number in a scene says what it counts in words next to it;
no abstract scenes of symbols alone - show the concrete things, named (repos, people, papers); the card area is
shorter in this look (the presenter's window sits above the feed's bottom overlay), so scenes are wide rather than tall.
Glow, Lera 15.12 (3): nothing overlaps (no line through a plate, no plate under a shape, 40 units between); a plate
that lands is up for 1.5 s at least before the scene ends, or it is dropped; no plate that only restates the speech.
Glow, Lera 15.12 (4) - no slop: tiles, plates and arrows of words ("sells", "publishes", a blank page) read as filler.
At most three scenes in a film, each showing something real - a brand's real logo (`logos`, drawn with `A.brand`) or
a number from the story (a digit in the brief); check_plan rejects a scene with neither. When the source's page says
it, show the page (`article`) instead of drawing it; when nothing real fits, leave the sentence on the presenter.
Glow, Nerd 15.12: the ending scene is the viewer's own interface in a big `A.window` with the product's logo in its
title bar (their GitHub repositories with named rows and stuck progress, their chat) and the spotlight on the one figure
the question asks about - never columns of plates and empty dashed slots. Keep it to ONE recognisable piece of the interface with few words
(Nerd 15.12, 2: a full window of rows, sub-lines and bars was overloaded; the contribution graph that lights up and goes
dark, with one plate "Shipped 0" on the question, was chosen).
