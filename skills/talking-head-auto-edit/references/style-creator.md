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

- **Hook**: the first sentence on the full-frame presenter with a `lockup` (`text` = the topic in 1–2 heavy words,
  `mark` = the angle in 1–2 words: "MCP / is slow", "Your agent / is wasting time"; `logo` when a product is named, with
  `kicker` its full name). The pixel opening is on by default.
- **Alternate** presenter moments and split cards: never more than ~10 s of cards in a row, and at least a third of the
  video on the full-frame presenter. On the presenter there is always something: a `lockup`, a `sticker`, an `inset`,
  `tiles` or a `punch` (one at a time, never two overlapping), plus the floating words, which are always on.
- **Cards** (every stacked type: `list`, `flow`, `apps`, `logos`, `chat`, `code`, `timer`, `big`, `beforeafter`,
  `tweet`, `article`, ...) go into the split by themselves: give each its `head` ("first line|band line"), which is
  drawn as a small lockup over the card. 2.5–7 s each; touching cards hand over inside the top half.
- **`lockup`** for a claim or a new idea on the presenter (one every ~10–15 s): 1–3 words a line, the band line is the
  point. Not for a sentence: the floating words carry the sentence.
- **Stickers, lots of them** (Nerd 07.12: "this style needs many stickers like the tombstone"): almost every presenter
  moment gets a `sticker`, and a stacked card may carry one on its corner (`"sticker": {...}` on the beat, a `burst`
  by default). Pick the kind by what is said, never a random decoration:
  | kind | when | example |
  |---|---|---|
  | `rip` | something is over, dead, replaced | `{"kind": "rip", "text": "One by one tools", "sub": "2024 – 2026"}` |
  | `stamp` | a verdict | NEW, FREE, DONE, FASTER |
  | `burst` | a number or a big claim | "10x!", "99%", "WOW" |
  | `bubble` | a reaction, what someone thinks | "wait, what?", "again?!" |
  | `warning` | a risk, a problem | "Memory full" |
  | `loading` | slowness, waiting (`value` 0..1, stuck low) | "Agent thinking..." |
  | `error` | something breaks or fails (`text` title, `sub` message) | "Out of memory" / "Tool list too long" |
  | `check` / `cross` | right / wrong, yes / no | "Code", "Clicking tools" |
  | `sticky` | a tip, a reminder, a to-do | "Write code, not clicks" |
  | `tag` | a price, a cost, a saving | "$0", "-90%" |
  | `emoji` | a feeling (`emoji` + an optional label) | 🐌 "slow", 🔥, 🤯, 💀, 🚀 |
  | `arrow` | the presenter points at herself, says "no" / "this" | "no" |
  1.2–3 s each, one at a time over the presenter (a new one may replace the last), kinds varied (not the same kind
  twice in a row). `pos`: `top` (above the head, default), `left` / `right` (beside the body at shoulder height).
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
| `sticker` | `kind` (rip, stamp, burst, bubble, warning, loading, error, check, cross, sticky, tag, emoji, arrow), `text`, `sub?`, `emoji?`, `value?`, `at?`, `pos?: top/left/right`, `side?`, `y?`, `rot?`, `size?` | flat sticker art with a white die-cut rim and a soft shadow, landing with a bounce and swaying; above the head or beside the body, never on the face. `sticker: {...}` on a stacked card puts one on its corner |
| `inset` | `head` ("first line\|band line"), `at?`, `size?` | the presenter pulled back into a rounded card on the dark stage, the lockup over its top; captions hide |

`vfx.intro: "pixel"` (and `introDur`, 0.5 s) opens the film on a pixelated frame that resolves; `captions.look:
"float"` puts the captions beside the head as above.
