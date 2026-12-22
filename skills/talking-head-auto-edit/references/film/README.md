# A film: the whole edit as one scene

A card plan is a slideshow: nothing lives between two cards. A film is one world with a camera, drawn by one script for
the whole video. `example-agents-slow.js` (the glow look) is the second take of the film Nerd called "WOW" (22.12), made after
he said it still had "a bit of slop" and that text on the screen is not a picture: read it before writing.

## The script

The body of `function (F)`; it returns:

- `presenter(t) -> {q, dim, zoom}`: q 0 = she fills the frame, 1 = she stands in the look's window at the bottom. Move q
  over 0.35-0.45 s; it is the only change of layout. `dim` darkens the room behind her (0.5-0.66 under type behind the head).
- `stage(g, t)`: the world above the window. The free area is **x 60-1020, y 100-930** (glow: down to 940, the spoken word
  stands at y 1018). Draw only what is alive at t; hidden when q is 0.
- `behind(g, t)`: over her room, under her: type behind the head. The band that stays visible is y 130-400; her head
  covers the middle of its lower part, so a word stands at y ~200-290 and its middle letters may lose their feet only.
- `front(g, t)`: over everything (rare). Never over her: a small thing (150 px at most) may stand at her side, above y 1500;
  the check fails a front that covers her. `captions(t) -> {hide}`: rare. The engine draws the captions itself.
- `cues`: `[{t, type, g, len}]`, types: whoosh, wipe, click, pop, tick, key (typing, with len), chime, success, magic,
  paper, data, camera, glass, error. No low hits, no booms (Lera). Quiet things get g .3-.6. 1-2 a second at most.

Everything is a pure function of `t` (seconds). No Math.random, no Date, no state between frames (`F.hash(i)` for noise).

`F`: W H clamp lerp prog(t, start, dur) ease{out,out5,in,io,spring,back} keys(t, [[t0,v0],[t1,v1,'io'],...]) (values may be
arrays) said('word', from, n) (the time a word is said at or after `from`: use it for EVERY moment, never a guessed time;
it throws when the word is not there) text(g, s, x, y, {size|font, weight, align, color, maxW, track, alpha, glow, stroke, lw,
decor: true for text that is only a texture, like a wall of code})
width(g, s, font) box(g, x, y, w, h, r, fill, stroke, lw) at(g, x, y, scale, c => ..., rot, alpha) logo(g, name, x, y, size)
glowDot(g, x, y, r, color, a) sans(size, weight) serif(size) mono(size) IMG WORDS DUR hash noise1.

`F.kit`, the look's own parts (use them, so four films of a look are one family): P (palette: bg ink mute line panel hot
hotInk ok bad dark) hf(size) (the head font) bg(g, camX, camY, camScale) (call it first in every scene, with the scene's camera)
head(g, t, 'line one', 'band line', y, t0, t1, tBand) tile(g, x, y, d, 'Brand', {k, a, glow, done, label}) panel(g, x, y, w, h,
{r, fill, edge, glow}) page(g, x, y, w, [shots], {addr, maxH, scroll}) tick(g, x, y, r, k) cursor(g, x, y, press)
outline(g, word, x, y, font, color) pop(t, t0) (a spring 0 -> 1)
mark(g, [[x, y], ...], k, {w, color, seed}) (a marker stroke by hand: an underline, a strike) loop(g, x, y, rx, ry, k, {w, seed})
(a hand-drawn ring round a thing) screen(g, t, c => ..., {bg, yaw: -.07...07, focus: 0..1, zoom, x, y, soft, vignette, sheen})
(the area above her as a REAL SCREEN A CAMERA FILMS: you draw an app, a page or a table edge to edge in 1080 px wide units, it is
shown a little turned, hand-held, sharp at `focus`, soft at the far side; content stands in x 110-970, y 60-850).

`F.T3`: THINGS ON A TABLE (page/film3d.js, three.js; loaded when the script names F.T3). This is the main way to show an idea.
set({to, from, power, table, wall, lamp, wash, fog}) -> S {scene, cam, add(...)}: the look's own table, wall and lamp, with real shadows.
shot(g, S, {t, eye, at, fov, focus, band, blur, exposure}): the camera; it is hand-held and has the shallow depth of a close-up (`focus`
0 top .. 1 bottom of the area, `band` how much is sharp). Call it once per frame per scene. One unit is about the height of a mug.
block('Gmail', size, {depth, all, face, ink}) an app as a painted block with its real mark; block.userData.lamp(0..1) lights it.
Materials paint(hex) matte(hex) metal(hex) glass() lit(hex, k) bulb(hex) (a light you look into); parts rbox(w, h, d, r, mat, x, y, z)
cyl(r, h, mat, x, y, z) mesh(geometry, mat, x, y, z) group(...) cable(mat, r).userData.to([[x, y, z], ...]) tex(w, h, g => ...), T (three.js).
Build a set once (`once(() => ...)`), then only move things in it, from `t` alone. Clones of a block share its lamp.

## Made by a person (Nerd 22.12: "a bit of a slop vibe, make it human"; "we don't like text visualisations, we want visual things")

**Show a thing doing it, not words about it.** On the stage at most a word or two in the whole scene, printed on a thing (MCP on the
socket). No lists, no code, no logs, no app screens with rows of text, no labels under things: her voice says it and the caption
writes it. Turn the sound off and hide the caption: the scene must still say what the sentence says.

| Said | Shown in the example |
|---|---|
| "MCP lets AI agents use apps like Gmail, Slack, Notion" | three blocks, three cables, a plug drops into the socket on each name |
| "one step, stop, sync" | a toy van brakes at a light that turns red, waits, goes on green |
| "dozens of steps" | the camera flies up over a road with a red light at every block |
| "takes up space in its memory before you ask" | blocks fill a jar to the brim; your question lands on top and falls off |
| "one short program does the whole task" | a row of dominoes; one push, and every app on the way lights up |
| "from not fitting at all to almost no space" | orange blocks pour over the jar; then two blocks lie in it |

What makes a reel look generated, and what to do instead:

| Looks generated | Do this |
|---|---|
| A mascot with eyes that carries the film | Real things: a van, a light, a jar, a socket, dominoes, keys, scales, a lock, tape, coins, a tap |
| Neon outlines, glowing plates, glossy gradients, coloured halos | Materials and one lamp: wood, paint, glass, metal, a true shadow |
| Flat icons and stock vector people floating in the middle | Things that stand on the table, have weight, fall, bounce once, stop |
| The same spring on everything | Each thing moves as its weight does; most of the set holds still |
| A head, a plate and a tick in every scene | No heads. The set is the picture |

**She stays clear.** Nothing stands on her or in front of her (Nerd 22.12: "don't cover the speaker with characters, it looks
overloaded"). A thing or a character is at home on the table; on her full frame there is only type behind her head, or nothing.
Characters are allowed when the talk is about somebody, small, on the table.
A found post or page is shown when it is the news itself, once, 2-3 s; not as decoration.
Test: cover the logos. If the scene could stand in any other video about AI, it is not this video's scene.

## What made the first film good

1. **One table, one cast.** The same few things come back and change (there: the app blocks are plugged in, visited, piled into the
   jar, swept off the table, stand along the dominoes). Find this video's own things; do not reuse the van or the dominoes.
2. **Each sentence is an event, not a label.** Ask: what physically happens here? The plug drops, the light turns red, the
   question does not fit.
3. **A camera and an editor.** Inside a scene the camera travels (along the road, up over it, with the falling dominoes); between
   scenes a hard cut on the word.
4. **Every move lands on its word** (`said`).
5. **She is part of the picture**: 2-4 moments of 1.5-4 s on her full frame, with type behind her head (the hook, a turn,
   the last line). The hook's type is up by 0.3 s. Never the same trick twice in a row.
6. **True**: real logos, numbers only from the sources; a post or a page only when it is the news itself (`page`, whole and readable).
7. **Big.** One subject fills the area: a thing is a third of the area or more, words 60+ px, nothing readable under 30 px. No small diagram in
   the middle of an empty stage; no moment over 1.2 s where nothing moves or changes.

## Verdicts (Nerd and Lera): each was said about a real video

- Whatever starts filling, drawing or counting **finishes** while it is up: a half-coloured word reads as a bug (22.12).
- Text is never cut by an edge, a mask or another thing; nothing readable is covered; no two texts on one place. Never "...".
- No text slides: no rows of her own phrases, no columns, no chain of words. A picture of the thing, or her face.
- A word on screen is not the same word she is saying in the caption at that moment unless it is the hook or the turn.
- No invented number, quote, result or logo. A made-up example (a file name, a task) is fine when it is plainly an example.
- On her full frame nothing that matters stands under y 1500: the feed's description and buttons lie there (a hero and a
  page stood at y 1550-1660, 22.12). It goes behind her head or beside it.
- One thing at a time behind her head: the old one is gone before the next comes (a struck-out coin lay over "not proof",
  22.12). Look at the word on the frame where she leans in most: if it stops being readable, put it higher or make it smaller.
- A person's name stands only over a page or a quote that is theirs or that quotes them (an MIT mathematician's name stood
  over a blogger's headline, 22.12). No such page: the name with what they are, alone, or the page alone.
- A post or a page is read, never flicked through: still, or a line a second. A page is up at most 4.5 s, once.
- Comparisons name both sides and what is measured. A number says what it counts.
- One emphasis at a time in the look's hot colour. No confetti, sparkles, gradients on text, emoji, floating plates.
- The last line: her full frame, one short type behind the head that lands on its word. No summary card.

## The looks

F.T3.set() already gives each its table, wall and lamp; keep them, so films of a look are one family.

- **clean**: a white studio by day: a pale table, soft shadows, painted and paper things, lime on one thing at a time.
- **creator**: a black table before a red wall, a hard lamp. She keeps the frame more: 3-5 full-frame moments, more type
  behind the head; the table scenes are shorter.
- **links**: a teal table; things are joined: threads, pipes, rails, cables between them; coral is the one thing being said.
- **glow**: dark wood under a warm evening lamp, red as the one bright paint; lights that really shine (a traffic light, a
  bulb); one spoken word at a time over her head. No neon, no halos.
