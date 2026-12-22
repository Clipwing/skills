# A film: the whole edit as one scene

A card plan is a slideshow: nothing lives between two cards. A film is one world with a camera, drawn by one script for
the whole video. Read the example of your look before writing:

- clean, creator, links, glow (DRAWN looks): `example-agents-slow.js`, a glow film. Its first lines say what was praised and
  what was not.
- tabletop (THINGS on a table): `example-tabletop.js`, the same talk told only with objects.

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
(a hand-drawn ring round a thing).

## Made by a person (Nerd 22.12: "a bit of a slop vibe, make it human"; "we don't like text visualisations, we want visual things")

**Show a thing doing it, not words about it.** On the stage at most a word or two in a scene, on a thing or as one short
line. No lists, no code, no logs, no app screens with rows of text: her voice says it and the caption writes it. Turn the
sound off and hide the caption: the scene must still say what the sentence says.

| Said | Shown |
|---|---|
| "MCP lets AI agents use apps like Gmail, Slack, Notion" | three apps, three cables, a plug goes into the socket on each name |
| "one step, stop, sync" | something drives, a barrier or a red light stops it, it waits, goes on |
| "dozens of steps" | the camera flies up over a road with a stop at every app |
| "takes up space in its memory before you ask" | a jar fills to the brim; your question lands on top and falls off |
| "one short program does the whole task" | a row of dominoes; one push, and every app on the way lights up |
| "from not fitting at all to almost no space" | a pile pours over the jar; then two pieces lie in it |

What makes a reel look generated, and what to do instead:

| Looks generated | Do this |
|---|---|
| A big mascot with eyes that carries the film | Things of this story: a van, a light, a jar, a socket, keys, scales, a lock, tape, a tap. A character only when the talk is about somebody, small |
| Glossy gradients, coloured halos under everything | Plain surfaces and one light; the hot colour on one thing |
| Stock vector people, crowds of the same drawn person | Her own face, or the thing the people use |
| Everything floats in the middle with the same spring | Things stand on something, have weight, fall, bounce once, stop; most of the scene holds still |
| A head, a plate and a tick in every scene | No head when the picture says it; at most two in a film |

**She stays clear.** Nothing stands on her or in front of her (Nerd 22.12: "don't cover the speaker with characters, it looks
overloaded"). Things and characters live on the stage above her; on her full frame there is only type behind her head, or nothing.
A character is at most 150 px tall.
A found post or page is shown when it is the news itself, once, 2-3 s; not as decoration.
Test: cover the logos. If the scene could stand in any other video about AI, it is not this video's scene.

## What made the first film good

1. **One world, one cast.** The same few things come back and change (in the tabletop example the app blocks are plugged in,
   visited, piled into the jar, swept off the table, stand along the dominoes). Find this video's own things; do not reuse
   the example's.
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
- The last line: her full frame, one short type behind the head that lands on its word. No summary card. It is the plain word of
  what the video asked or found, best the hook's own word come back changed (UNSOLVED -> SOLVED at the start, SOLVED? at the end).
- Every word on screen is one a person off the street knows at once: no abbreviation, Latin, term or in-joke she does not say
  herself (a film ended on "Q.E.D.?"; Nerd 23.12: "what are these three letters? nobody will ever get it"). The check fails a
  dotted abbreviation she does not say.

## The drawn looks

- **clean**: a light stage, ink, lime as a fill only (text on it is ink; lime never colours text on the light stage), soft
  shadows, no glow. Objects feel like paper and product shots.
- **creator**: a dark stage, white, a red band with serif words. She keeps the frame more: 3-5 full-frame moments, more
  type behind the head, a hand-made feel; the stage scenes are shorter.
- **links**: deep teal, brands in white circles, ideas in outlined circles, relations as arrows that draw themselves; coral
  is the one thing being said. The world here is a network you travel through.
- **glow**: near black, light, red plates; one spoken word at a time over her head.

## Tabletop: things on a table (only this look has F.T3)

Dark wood under a warm evening lamp, red as the one bright paint, lights that really shine (a traffic light, a bulb); one spoken
word at a time over her head. No text on the table but a word printed on a thing. `stage` draws nothing but `F.T3.shot`; K.bg,
K.tile and the other drawn parts are not used here. `behind` still has the big type of the hook and the end.

`F.T3` (page/film3d.js, three.js):
set({to, from, power, table, wall, lamp, wash, fog}) -> S {scene, cam, add(...)}: the table, the wall and the lamp, with real shadows.
shot(g, S, {t, eye, at, fov, focus, band, blur, exposure}): the camera; it is hand-held and has the shallow depth of a close-up (`focus`
0 top .. 1 bottom of the area, `band` how much is sharp). Call it once per frame per scene. One unit is about the height of a mug.
block('Gmail', size, {depth, all, face, ink}) an app as a painted block with its real mark; block.userData.lamp(0..1) lights it.
Materials paint(hex) matte(hex) metal(hex) glass() lit(hex, k) bulb(hex) (a light you look into); parts rbox(w, h, d, r, mat, x, y, z)
cyl(r, h, mat, x, y, z) mesh(geometry, mat, x, y, z) group(...) cable(mat, r).userData.to([[x, y, z], ...]) tex(w, h, g => ...), T (three.js).
Build a set once (`once(() => ...)`), then only move things in it, from `t` alone. Clones of a block share its lamp.
