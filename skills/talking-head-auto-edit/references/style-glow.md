# The `glow` look (styles/glow)

Nerd 15.12: a fourth look beside `clean`, `creator` and `links`, copied from a reference reel (a creator explaining an
AI tool: dark stage, red plates, glowing app icons and screenshots, 56 s, 9:16). "The level of sfx, transitions,
animations, the cut-out speaker breaking out of his frame, where the captions sit, the whole look must be copied. Real
logos are a must." It plans exactly like Lera's clean 9:16 (edit.py `lera_like`: the same cards, real sources, live
scenes, the context check) and draws the links look's cards its own way (`page/glow.js` over `page/links.js`).

## The picture (measured on the reference, 720 x 1280)

- **Stage**: near black `#060606` with a faint dot grid (a dot every ~24 px, 7 % white) and a soft dark vignette. No
  colour wash, no drifting glow.
- **Head**, centred at the top (~5-10 % of the height): line 1 in heavy white Inter, line 2 in the same white on a
  glowing red plate (`#E5232F`, a red bloom round it). A one-line head is white with a glowing red underline instead.
  It types in word by word (~0.1 s a word, each word fading up from grey); the plate wipes in from the left under the
  words of line 2 as they type. `*words*` in a head are set in the italic serif (Instrument Serif), as the reference's
  "*Winning Formats*" or "Command *"Format"* To Get". Each line at most 34 characters.
- **Cards** between the head and the presenter's window (~15-62 % of the height):
  - brands are rounded app tiles in their **real logo** (scripts/fetch_logos.py; Simple Icons for the rest), glowing in
    their own colour: a glyph is white on its brand colour, a black brand is white on black with a thin white rim;
  - ideas are dark tiles with a thin white rim; the one thing being said is a red plate or tile with a red glow;
  - links are thin dotted white lines; the hot one red and solid with a glow;
  - labels in small heavy white Inter, the label of a brand under (or over) its tile;
  - real pages, posts and code inside a glowing blue frame (`#4D6BFF`, as the reference's screenshots);
  - `logos`: the subject in the middle (`center`, else the first brand) and the other brands on an orbit round it,
    turning, a red arc running round the orbit (the reference's "Format Finder" among Claude, ChatGPT, Gemini, Grok,
    Perplexity). Give 3-7 brands with real logos.
  - `apps` / `mindmap`: a tree - the centre on top, a dotted line down to a dotted bus, up to 5 nodes hanging under it
    on their words (the reference's "Sandcastles.AI" over Claude, ChatGPT, Grok).
  - a number set huge in white with a red glow.
- **Presenter window** at the bottom: ~87 % of the width, ~25 % of the height, rounded corners, no rim, the head
  breaking out of its top edge (the matte, `drawPopWindow`).
- **Captions**: one word at a time (a name stays whole, "Palo Alto", "Unit 42"; a number keeps its unit), heavy white
  with a soft dark shadow, no pill, no colour: centred just above the window on a card, at 67 % of the height over the
  full-frame presenter.

## Motion

- Presenter and cards change on **hard cuts** (no window rising, no fade, no blur).
- One card into the next: a **push** - the old card slides out to the left as the new one comes in from the right
  (0.4 s, eased in-out); the head stays when it is the same, otherwise the new one types in.
- Every element arrives on its own word with a fade out of a blur and a small rise (a tile also grows from 86 %), ~0.4 s
  eased out. Numbers count up. The orbit turns fast and settles into a slow drift.

## Sound

- Soft typing ticks while a head types (`key` cues, one per head).
- A light whoosh on each push between cards; a small pop or tick as tiles, plates and rows land (the cards' own cues).
- No hits or whooshes on the hard cuts between presenter and cards beyond the stack's usual short whoosh.
- A dark, low music bed, quiet under the voice (`style.json` "sound").

## Planning rules for this look

- Plan like clean 9:16 (cards every ~4 s, real sources, at least two live scenes), with:
  - `say` and `punch` are planned as in clean (they set the rhythm: a short punchy sentence back on the presenter), but
    the look draws nothing over the presenter: those moments are the full-frame presenter with the one-word captions,
    as in the reference (`page/glow.js`; their words stay captions);
  - **few text inserts** (Nerd 15.12): no card of words alone (a list, checklist, cards, flow, compare or before/after
    with no logo and no number), no `big` of a word set huge - a `big` is a number. Cards are real logos (`logos`
    orbit, `apps` tree, `flow`, `beforeafter`/`swap` of two brands), numbers, live scenes and the real sources: quotes
    from articles, the `article` page, the `tweet`, the `browser` page are welcome (they are the source, not a text
    insert). An idea with nothing to show stays on the presenter. All checked by check_plan;
  - a head on every card: "context|claim", the claim short enough for the plate; one line when the card is just a name
    (the reference's "Sandcastles.AI Plugin");
  - the call to action at the end as a card with the product's tile and a real screenshot under a head like
    "Comment *"Format"* To Get|The Skill And Setup Instructions".
- Text cells have the links look's limits (check_plan `links_cells`): rewrite, never cut.

## Live scenes in this look

Written like in clean (references/live-scenes.md), drawn straight on the dark stage: `A.ink` is white, `A.accent` the
red, `A.C.paper` the deep panel `#0E1014`, `A.C.line` a dim grey. They must look like the rest: tiles, dotted lines,
red plates, glowing frames; red for one thing at a time.
