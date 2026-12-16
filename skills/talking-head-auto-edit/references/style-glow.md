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
- **Presenter** (Nerd 15.12 chose layout B, `edge`, from five concepts): the take full width from 56 % of the height
  down to the frame's bottom, no rim, framed a little wide (shoulders show), the head breaking out of its top edge; her
  face sits above the feed's bottom overlay and her body runs under it, so there is no empty band (Lera 15.12: the
  description covers the bottom ~380 px). Other framings for tests: style.json glow.layout / plan `glowLayout` =
  window | edge | half | cutout | full (glow.js GL_WIN).
- **Captions**: one word at a time (a name stays whole, "Palo Alto", "Unit 42"; a number keeps its unit), heavy white
  with a soft dark shadow, no pill, no colour: centred just above the window on a card, at 67 % of the height over the
  full-frame presenter.

## Motion (v2, Nerd 15.12: "more dynamics, next-gen, take the reference's cards and transitions")

- Pauses: the look cuts every pause over 0.1 s, keeping 0.03 s of air (style.json "cut", edit.py `cut_args` passes it
  to prepare.py): speech runs on like the reference's.
- Presenter and cards change on **hard cuts**; a card lands with a short settle (1.07 -> 1 in 0.3 s), a soft low hit
  under it. Back on the presenter the frame lands with a short punch and drifts in (`glowZoom`); jump cuts alternate
  the framing (jumpzoom 1.12).
- Every card is drawn into its own layer, so it moves as one picture. Card to card, by place in the film:
  **push** (out left, in from the right, smeared by its motion), **zoom** (the old card flies off small to the top
  left, the new one comes up through it out of a blur), **push**, **rise** (the old card sinks back and blurs, the new
  one rises small from below). While a card is up the camera pushes slowly into it (+5.5 %).
- Bloom over the whole picture (a quarter-size blurred copy added): plates, tiles and frames spill light.
- Elements spring in from a dot (overshoot), out of a blur; lines draw fast with a bright dot at their head; hero
  tiles catch a glint; head words drop in a little large out of a blur, the plate's wipe has a hot white edge.
- `logos`: the subject pops, then the brands EXPLODE out of it onto the orbit, which spins fast and settles into a
  drift; the subject gives as they burst out.
- `apps` / `mindmap`: the tree REFLOWS - the centre alone in the middle rises as its nodes drop in under it.
- `big` (a number): the reference's matrix - a dot-matrix panel with a red band sweeping it and lighting the dots, the
  number counting up over it, `tags` (2-4 short words) flying in from both sides on thin red lines, the `label` typing
  into an outlined pill below.
- Pages and posts: zoom in from small, a light beam scans down them, the camera travels to the quote and leans in, the
  rest of the page dims and the quote gets a glowing red box.

## Sound

- A typing tick on each word of a head, a swish under its plate.
- A soft low hit on each cut from the presenter to a card; a whoosh on each card-to-card move (a low thump under a
  zoom).
- The orbit: a pop, a whoosh as it bursts, a sparkle. The matrix: count ticks, a pop per tag, typing of the label.
- Pages and posts: a soft riser under the beam, a click when the spotlight falls on the quote.
- A dark, low music bed, quiet under the voice (style.json "sound").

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
- A `big` card takes `tags`: 2-4 words of 1-2 words each, said in the words around it (they fly in on the matrix).
- Text cells have the links look's limits (check_plan `links_cells`): rewrite, never cut.

## Lera's rules (15.12), checked where code can

- Nothing says the same thing three times: a card's words (plates, labels, tags, the result) never just repeat its
  head; the captions already say the words (check_plan).
- One set of logos on at most two cards: show the brands once, then show what happens with them (generic tool tiles,
  `{ }` blocks, a window) (check_plan).
- Logos sit close together, never out at the screen's edges: a row or a tree of brands spans at most ~260 mock units
  (glow.js); in a live scene keep logos between x 120 and 830.
- No label hangs alone in the air: every word sits on something (a plate, a tile, a window, an axis) or is dropped.
- Nothing glued: at least 40 card units between a plate and the bar or panel next to it.
- A process said as words ("step, stop, sync") is a timeline that fills as it is said: a block per word with a glyph
  (play, pause, a turning arrow), not a row of logos.
- No low hits or booms in the sound: the cut from the presenter to a card is silent (glow.js).

- (Nerd 15.12) A comparison names on its own both sides and what is measured, and lands a verdict with content (the
  number from the source, or a short verdict) - never a bare symbol like "=" over bars.
- (Nerd 15.12) Text never runs into a chart: the number and its label in their own band, the line under them, a note
  on a plate in free space.
- (Nerd 15.12) A scene is never shown twice (no callback of an earlier scene's picture); the ending is its own picture
  (check_plan).

- (Lera 15.12) Every logo carries its name under it: a mark alone (MIT's bars) is not read.
- (Lera 15.12) A number says what it counts: "46%" + "still used coding agents", never "46%" + "months later";
  the head gives the context (who, when), the card the fact (check_plan: three words at least for a big / stat).
- (Lera 15.12) Nothing abstract: no scene made of symbols alone (play and flag glyphs, bare counters); show the
  concrete things with their names (the side projects as named repos, the people, the papers).

- (Lera 15.12, 3) Her head clearly breaks out of the take's top edge (the window starts at 60 % of the height).
- (Lera 15.12, 3) On a page the yellow marker is enough: no red box round the quote; the page itself has the red frame
  (sources red, app windows blue).
- (Lera 15.12, 3) No toast plates (check_plan).
- (Lera 15.12, 3) Nothing overlaps: no line through a plate, no plate under a shape; brands never touch the subject
  in an orbit.
- (Lera 15.12, 3) A plate that lands stays readable: at least 1.5 s before its scene ends, or it is not there; a
  plate that only restates what she says is dropped.
- (Lera 15.12, 3) A card comes on its words: the ending's card on the question itself, not before it. The look keeps
  her full frame up to ~5 s between cards (check_plan), as the reference does.
- (Lera 15.12, 4 - replaces the rule above) An organisation's logo is its official mark, never a name tile in its
  place: `fetch_logos.py` takes it from Wikidata's "logo image" (P154, the file on Wikimedia Commons) when the brand
  table has no entry, and marks kept with the skill (`page/brand/<domain>.png`, MIT's 2023 logo) win over both.
  A wide wordmark spends the tile's width (glow.js).

## No slop (Lera 15.12, 4)

Lera: "the scenes still look like slop" - a seller scene of word tiles, "sells" / "publishes" plates, arrows and a
blank page. A drawing made of tiles, plates and arrows of words is filler, however well it moves. So:

- Real material first: the source's own page (the study, the article, the post) with its line marked, the real
  logos, the real numbers. A found page that says something new is shown before anything is drawn (check_plan warns
  of pages found but not shown while scenes are drawn).
- At most six live scenes (check_plan; three before Nerd 16.12 made numbers live scenes), each showing something real: a brand's logo (`logos`) or a number from
  the story (check_plan: no logo and no digit in its brief is an error).
- A sentence with nothing real to show stays on the presenter (her full frame, up to ~5 s): a `say` there is drawn as
  her frame with the captions, which is how the reference handles it.
- The hook is the real headline when one was found, not a drawn metaphor of it.
- (Lera 15.12, 5) A headline is shown whole: glow.js never crops it or stops a scroll half through it. When the
  headline is what she says (the hook), the card shows the headline as the point (`focus: "head"`) with no quote
  under it. A marked (yellow) line says what she says in that beat; check_plan rejects a mark that shares no word
  with her speech there.
- (Nerd 15.12) The ending is a real interface the viewer knows, big, in its app window with the product's mark in the
  title bar (the viewer's GitHub repositories, their chat, their inbox), not a diagram of plates and empty columns:
  the rows are concrete and named, a number on each, and on the question the spotlight lands on the one figure
  that asks it ("Shipped 0").
- (Nerd 15.12, 2: the full repositories window was overloaded; he chose the commit graph of four concepts) The ending
  shows ONE recognisable piece of that interface, big, with few words: GitHub's contribution graph lighting up red
  in the first months and going dark after, the GitHub mark and "your commits" over it, and on the question one red
  plate with the figure ("Shipped 0"). No rows of names, sub-lines and bars together.

## Live scenes in this look

Written like in clean (references/live-scenes.md), drawn straight on the dark stage: `A.ink` is white, `A.accent` the
red, `A.C.paper` the deep panel `#0E1014`, `A.C.line` a dim grey. They must look like the rest: tiles, dotted lines,
red plates, glowing frames; red for one thing at a time.

## Every scene is made for its video (Nerd 16.12)

Nerd, on a worker run (the abc conjecture video): "this screen says nothing - take the phrase apart; screens repeat,
why don't we build live scenes that fit each video's meaning and look instead of pre-built scenes?"

- Found: every glow live scene had failed on the worker - GLOW_LIVE in edit.py held literal braces (`{glint, ring}`)
  and went through `.format()`, a KeyError, so each scene fell back to its template card. That is why the screens
  repeated. Fixed (the braces are escaped, a test formats every look's live rules).
- A number is never the template `big` / `stat` card in glow (check_plan: error). It is a `live` scene built for its
  sentence: take the phrase apart - what is counted, of what, whose - and draw those named things with their logos,
  years and sources, the number landing on them. "Alpöge + Claude: 4 big claims" is the four claims as four named
  problems (abc, Riemann, ...) appearing one by one, the count running to 4, then "0 verified" stamped across them -
  not a dot panel with "4 claims".
- The template cards that stay are the real material: `article`, `tweet`, `browser`, `logos`, `apps`. Everything
  drawn is written for the video, at most six, no two alike (check_plan).

## Dynamics (Nerd 16.12: "the dynamics we wanted from this style are gone")

The worker's abc plan had 5 cards over 39 s: 55% of the film was the presenter, 7.7 s at one stretch hidden behind two
`say` beats (in glow a say IS her full frame), and the cards held still. The reference lands something every second.
Checked in check_plan for glow:

- Cards hold at least 65% of the film; `say` / `punch` count as presenter time.
- Her full frame at most 3 s between cards (5 s only before the last card, which waits for its question).
- A card up for more than 3.2 s gets a timed moment about every 1.5 s: a second head (`heads`), items / nodes / tags /
  posts with `at` on their words, the number's `count_at` / `label_at`; a live scene several moments timed with
  `A.word()` (pages and posts count as moving: they scroll, the beam passes, the mark lands).
- A live scene is scaled up (up to 1.45x) and centred in its area from its settled picture (glow.js glowBox), so a
  scene the planner drew small in a corner still fills the frame.
