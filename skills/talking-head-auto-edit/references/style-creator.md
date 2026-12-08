# The `creator` look

A creator reel (9:16 first; 16:9 works) where the presenter keeps the frame and the edit plays around them. Taken
from a reference reel Nerd sent on 2026-12-07 (a 77 s TikTok about a software update, 9:16, 30 fps): 7 hard cuts by
scene detection, but something new on screen every 1–2 s. The cards and the stage come from `clean`; what changes is
where they sit and what happens on the presenter between them.

## What the reference does (measured off its frames)

- **Hook (0–6 s)**: the first frame is pixelated and resolves in ~0.4 s; a two-line title lockup stands above the
  head and sinks behind it (the head covers the band's lower part): a heavy white word ("2027") over a serif word on a
  red band ("update"), the product's app icon above it with its full name in a small dark pill.
- **Floating words** instead of a caption bar: one or two words at a time beside the head, at cheek/shoulder level,
  white with a soft shadow, each word popping in as it is said, the side switching every chunk.
- **Split screens** for anything shown: the screen (here the app's UI) on a dark stage in the top half, the presenter in
  a rounded window with a thin red rim in the bottom half, one caption word small in the window's corner. Inside the top
  half the shot moves: zooms into the panel being talked about, a grid of options with each one picked in turn.
- **Lockups between splits**: a new claim gets its lockup over the presenter ("Everything / that's new", "comment /
  'Update'"), always behind the head.
- **Stickers and doodles**: a tombstone sticker "RIP Lumetri Color 2015–2026" when something is replaced; "no" with a
  hand-drawn arrow down to the cap; nothing generated, everything drawn flat with a white sticker rim.
- **Inset**: for a new part the presenter is pulled back into a rounded card on the dark stage with the part's lockup
  over its top ("Object / removal") and a menu popping on it.
- **Social proof at the end**: a comment notification lands at the bottom ("Premiere 2027: the full list"), a profile
  card's Follow button turns to Following. (Not reproduced: it would need the account's real profile.)
- **Jump cuts**: the framing alternates wide / closer at every cut in the speech; the cuts are hard.
- Warm, untouched picture; a red accent (the presenter's cap) carried through every graphic.

## The plan in this look (`"style": "creator"`)

- **Hook**: the first sentence only, on the full-frame presenter with a `lockup` (`text` = the topic in 1–2 heavy
  words, `mark` = the angle in 1–2 words: "MCP / is slow"; `logo` when a product is named, with `kicker` its full
  name). The first card comes by 3 s, on the second sentence ("Here's why"; Lera 08.12). No pixel opening, no light
  leaks or flashes (`accents`): Lera 08.12 disliked both.
- **Alternate** presenter moments and split cards: never more than ~10 s of cards in a row, and at least a third of the
  video on the full-frame presenter. On the presenter there is always something: a `lockup`, a `sticker`, an `inset`,
  `tiles` or a `punch` (one at a time, never two overlapping), plus the floating words, which are always on.
- **Cards** (every stacked type: `list`, `flow`, `apps`, `logos`, `chat`, `code`, `timer`, `big`, `beforeafter`,
  `tweet`, `article`, ...) go into the split by themselves: give each its `head` ("first line|band line"), which is
  drawn as a small lockup over the card. 2.5–7 s each; touching cards hand over inside the top half.
- **`lockup`** for a claim or a new idea on the presenter (one every ~10–15 s): 1–3 words a line, the band line is the
  point. Not for a sentence: the floating words carry the sentence.
- **Stickers, lots of them, made by hand** (Nerd 07.12: many, like the tombstone; Lera 08.12: clean vector stickers
  "smell of AI"). Almost every presenter moment gets a `sticker`; never on a card. Only kinds an editor would make:
  | kind | when | example |
  |---|---|---|
  | `marks` | a reaction drawn around the head in white marker, boiling like hand animation: `mark` shock (surprise), question (confusion), exclaim (alarm, a big point), sparkle (great, new), hearts (love it) | `{"kind": "marks", "mark": "shock"}` |
  | `arrow` | she points at herself, says "no" / "this", a word with a drawn arrow | "no" |
  | `emoji` | a feeling, a real emoji with an optional label | 🐌 "slow", 🔥, 🤯, 💀, 🚀 |
  | `rip` | something is over, dead, replaced | `{"kind": "rip", "text": "One by one tools", "sub": "2024 – 2026"}` |
  | `stamp` | a verdict | NEW, FREE, DONE |
  Not in this look (check_plan refuses them): burst, warning, loading, error, check, cross, sticky, tag, bubble (Lera 08.12), and the sweat drop.
  1.2–3 s each, one at a time, kinds varied (marks of different `mark` count as different). `pos`: `top` (above the
  head, default), `left` / `right` (beside the body under the jaw).
- **Dynamics** (Nerd and Lera 08.12: "not enough dynamics"; on v2: no camera punches, the motion goes into the
  screens): lockups land with a small scale-in; cards in the split come in with a turn and a bounce, drift closer while they are up and slide out
  sideways into the next one; the window rises in from below; the dark stage has a slowly moving accent glow; a card
  with no card of its own stands on a light screen (dark ink never sits on the dark stage). Plan for it: a change
  every 1.5–2.5 s, `captions.marks` on 1–2 key words per sentence, talk zoom changes at sentence cuts.
- **Live scenes** (Nerd 08.12: "the screens are boring"): 2-3 `live` cards a video, written for it
  (`references/live-scenes.md`), for the ideas that move; the library's cards for the rest. The camera itself stays
  calm (Nerd 08.12 on v2: the punch-ins were "epilepsy"): the motion is inside the screens. `vfx.punch: true` brings
  the punch-ins back.
- **Captions**: one line (Lera 08.12), 2–3 words, under the chin, each word landing with a small bounce.
- **Sound**: a real track from the shared library (style.json `sound`: DustyBeats, Here We Go, Coastin, Gloss) at
  −16 dB under the voice, ducked 5 dB; effects from real-sfx (Freesound CC0 library): hits on lockups and stamps, a
  marker scribble under every drawn mark, a thump on the return from a card, a glitch on the pixel opening.
- **The head breaks out of the window**: in the split the presenter's head rises over the window's top edge (the matte
  lifts her out of the frame), as in the reference. `"popout": false` in style.json turns it off.
- **`inset`** for a turn to a new part ("So now there's a better way"): `head` "first line|band line", 1.5–3 s, at most
  twice a video.
- **The end**: the last line as a `lockup` (a call to action: "comment|'agents'") or a `punch` with its key word as `mark`.
- **Framing**: a cut every sentence between 1.0 and 1.14; the engine adds a jump zoom (1.12) at every pause cut.
- No `words` plates, no `title` or `quote` cards (lockups do that job), no end screen.

## Overlays (all styles)

| overlay | fields | looks like |
|---|---|---|
| `lockup` | `text`, `mark`, `at?`, `logo?`, `kicker?`, `behind?` (true), `size?` | a heavy white line over a serif line on an accent band, above the head and tucked behind it (the matte); a product's real logo and a dark name pill over it |
| `sticker` | `kind` (marks, arrow, emoji, rip, stamp, bubble; in `clean` also burst, warning, loading, error, check, cross, sticky, tag), `mark?` (marks), `text`, `sub?`, `emoji?`, `at?`, `pos?: top/left/right`, `side?`, `y?`, `rot?`, `size?` | hand-drawn marker marks around the head, or sticker art with a white die-cut rim landing with a bounce; above the head or beside the body, never on the face |
| `inset` | `head` ("first line\|band line"), `at?`, `size?` | the presenter pulled back into a rounded card on the dark stage, the lockup over its top; captions hide |

`vfx.intro: "pixel"` (and `introDur`, 0.5 s) opens the film on a pixelated frame that resolves; `captions.look:
"float"` puts the captions beside the head as above.
