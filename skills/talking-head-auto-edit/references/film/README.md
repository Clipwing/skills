# A film: the whole edit as one scene

A card plan is a slideshow: nothing lives between two cards. A film is one world with a camera, drawn by one script for
the whole video. `example-agents-slow.js` is the film Nerd called "WOW" (22.12, the glow look): read it before writing.

## The script

The body of `function (F)`; it returns:

- `presenter(t) -> {q, dim, zoom}`: q 0 = she fills the frame, 1 = she stands in the look's window at the bottom. Move q
  over 0.35-0.45 s; it is the only change of layout. `dim` darkens the room behind her (0.5-0.66 under type behind the head).
- `stage(g, t)`: the world above the window. The free area is **x 60-1020, y 100-930** (glow: down to 940, the spoken word
  stands at y 1018). Draw only what is alive at t; hidden when q is 0.
- `behind(g, t)`: over her room, under her: type behind the head. The band that stays visible is y 130-400; her head
  covers the middle of its lower part, so a word stands at y ~200-290 and its middle letters may lose their feet only.
- `front(g, t)`: over everything (rare). `captions(t) -> {hide}`: rare. The engine draws the captions itself.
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
outline(g, word, x, y, font, color) pop(t, t0) (a spring 0 -> 1).

## What made the first film good

1. **One idea of a world for the whole video.** A thing the talk is about becomes a character or an object that stays from
   scene to scene (there: the agent, a ball with eyes that plugs in, rolls, waits, chokes, shuts its eyes, smiles). Find
   this video's own; do not reuse the ball unless the talk is about an agent. Not every hero is a thing with eyes: the
   first four films all had one, and that is becoming a formula. Give it a face only when the subject acts by itself;
   otherwise the hero is a place, a machine, a substance, a tool, a map, a line that grows.
2. **Each sentence is an event, not a label.** "Do one step, stop, sync" = it rolls, a barrier slams, a ring spins.
   "Didn't fit in memory" = a slab lands on a box narrower than it and bounces off. Ask: what physically happens here?
3. **The camera connects scenes.** Pull back from one stop to dozens; dive into the head to see its memory; a program folds
   into a tile the answer flies out of. At least two such moves; a plain fade between scenes only when there is no link.
4. **Every move lands on its word** (`said`).
5. **She is part of the picture**: 2-4 moments of 1.5-4 s on her full frame, with type behind her head (the hook, a turn,
   the last line). The hook's type is up by 0.3 s. Never the same trick twice in a row.
6. **Real things**: the found posts and pages (shown whole and readable, `page`), real logos, numbers from the sources.
7. **Big.** One subject fills the area: tiles 150-200 px, words 60+ px, nothing readable under 30 px. No small diagram in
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

- **clean**: a light stage, ink, lime as a fill only (text on it is ink; lime never colours text on the light stage), soft
  shadows, no glow. Objects feel like paper and product shots.
- **creator**: a dark stage, white, a red band with serif words. She keeps the frame more: 3-5 full-frame moments, more
  type behind the head, a hand-made feel; the stage scenes are shorter.
- **links**: deep teal, brands in white circles, ideas in outlined circles, relations as arrows that draw themselves; coral
  is the one thing being said. The world here is a network you travel through.
- **glow**: near black, light, red plates; one spoken word at a time over her head.
