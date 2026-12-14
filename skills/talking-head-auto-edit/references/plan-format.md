# The edit plan (`edit.json`)

One JSON file describes the whole edit. Times are seconds on the **edited** timeline (the one in `work/words.json` and
`work/transcript.txt`, after the pauses were cut). The same plan renders 16:9 and 9:16; every scene lays itself out
for the aspect. Times inside a beat (`at`) are the moment the spoken word starts: take them from `words.json` (write a
small script that finds phrases in `words.json`, never guess times).

```json
{
  "talk":      [ {"t": 0, "zoom": 1.0}, {"t": 3.15, "zoom": 1.16, "snap": true}, ... ],
  "beats":     [ {"type": "list", "start": 13.0, "end": 17.1, ...}, ... ],
  "accents":   [ {"type": "leak", "t": 19.2, "d": 0.7} ],
  "style":     "clean",
  "brand":     "brand/brand.json",
  "vfx":       {"grain": 0, "handheld": 1, "vignette": false},
  "captions":  {"words": 3, "y": 0.7, "size": 84, "highlight": true, "upper": false}
}
```

## What the engine enforces (whatever the plan says)

- **No short presenter shots between inserts.** Two full-screen beats less than 3.4 s apart are joined (the first runs
  on and they hand over card to card), unless a `words` beat sits in the gap (then 1.6 s). Never plan a short glimpse
  of the face between two cards.
- **Every change between the presenter and a card is a transition**, never a hard cut. Without `in` / `out` the engine
  picks them: `blur` (a soft blur dissolve) and `zoom` (a push-in) between the presenter and a card, `blur` card to
  card. Both keep the whole frame on screen: no shrunken or cropped screens, no dark gaps. Older names (`whip`,
  `slide`, `push3d`) play as `blur`. Set `in` / `out` only to force one.
- **Framing is never a tight face crop**: `zoom` is capped at 1.24. Framing cuts within 1.2 s of a card are dropped.
- **Numbers are digits** on cards and headers ("4", "25", "200", "3 million"), whatever the plan writes; words
  from a real source (posts, pages, quotes, code, chats) and the captions stay as written.
- **Text never leaves the frame**: titles, items and words shrink to fit; `render.mjs --check` lists any that still do.
- **The last item of a card stays readable**: a card runs at least 1.6 s (+ a little per character) past its last item;
  a `quote` until its last word is said + 0.5 s (and no longer). A `title` is not stretched into the next sentence: `hold.py` puts a
  short pause in the voice after it instead.
- **Progress moves smoothly**: bars, counters and lines glide from step to step.
- The film ends on the presenter's last line, with no end screen. Add `"endscreen": {...}` only when the user asks for
  one: the presenter then holds 0.5 s after the last word and the end screen runs.

- **Style**: `"style"` names a look in `styles/` (`clean`, the default, when left out). Read its `rules` file before
  planning. A brand kit goes on top of the style.
- **Never overload a 9:16 frame** (Nerd 2026-12-01): captions are always on (Lera 11.12: under every scene too), word
  plates and the headline included; they step aside only for what prints the spoken words itself (`punch`, `say`, a
  callout). Plates and captions take separate zones: captions at ~0.7 of the height, a
  plate (or the headline) in the zone above the head, under the platform's top bar, sized to the room the head leaves
  (the camera stays at most 1.12 close while a plate is up). A `words` beat shows one plate at a time, each line
  replacing the one before: at most one plate + captions in frame. Plan vertical `words` with short lines (1–4 words),
  and don't stack callouts on them.
- **Networks wear their own colours**: a mindmap node or a bar named YouTube, TikTok, Instagram, LinkedIn, X, Facebook...
  is drawn in that network's brand colour (`page/core.js` `NETWORKS`); `color` on the item overrides it.

## 9:16 stack (Lera's reels, Nerd 2026-12-02)

In 9:16 a card never takes the presenter away (`page/stack.js`). A stacked beat is three tiers on a light stage: a
**header** at the top (`head`: `"MCP =|apps for AI agents"`, the part after `|` in white on a black box; a string
without `|` is the boxed line alone; without `head` the card's title is used), the **card** small in the middle,
building as it is said, and the **presenter** in a rounded 16:9 window at the bottom with the captions as a black pill
above it. Stacked beats that touch hand over inside the middle tier: header and window stay. Every card type stacks
except `title`, `quote`, `photo`, `video`, `split`, `endscreen`; `stack: false` on a beat (or `"stack": false` on the
plan) keeps it full-screen. The presenter in the window is framed from the face's size in the take: a wide take is
pushed in until the face is about half the window, a take already shot close stays as it is. `"window": {"zoom": 1.2}`
on the plan changes it for every split at once, relative to that framing (1.0 = as framed, 1.2 = a bit closer, 0.85 =
a bit wider; a note like "zoom me in a bit on the split screens" is ~1.2).

Choose each card by the idea it shows: `references/visuals.md` (intents, signals, best cards) and `scripts/pick_visuals.py`. Brands named in the words get their real logos (`page/logos.js`: ~250 marks from Simple Icons plus Slack, LinkedIn, Microsoft, ChatGPT drawn).

Plan a 9:16 reel like Lera's: the hook (first 2-4 s) on the full-frame presenter, then stacked cards almost all the
way, one card per idea with the same header kept over the cards of one idea, and the last line as a `punch` over the
full-frame presenter. Between stacked cards the presenter may come back full frame for a beat (a `punch` or `tiles` keeps that gap, even a
short one). Any stacked card takes `toast: {text, sub?, logo?, at}`: a pill landing under it ("Claude Code setup
imported"). From Lera's reels (03.12): the hook with the product's badge over the presenter (`tiles`), real posts
(`tweet`, posts one after another for "people are talking"), a rename (`swap`), a punchline over the presenter (`punch`, never
blurred: she is talking), models gathering into one frame (`logos` + `group`), the closing choice as badges (`tiles` + `join: "or"`).

### Lera's look (Clean 9:16, Nerd 2026-12-09)

Lera's own video ("Claude just cracked abc", strong on every platform) is the bar for the Clean stack. Its 41 s:
0-1 the hook line on the presenter | 1-4 the hook card | 4-5 `say` "And nobody can check." | 5-12 the real post |
12-17 a list built row by row, the header moving on | 17-18.4 `say` | 18.4-21.5 an article quote | 21.5-26.5 a quote
lit as she reads it | 26.5-28.5 a second quote | 28.5-30 `say` | 30-34.5 `big` 500+ pages + stamp | 34.5-37
illustrative bars | 37-38 `say` | 38-41 the last line as `punch`.

- **The first card** shows the subject, by 3 s. When a real post or article about it was found, the video OPENS ON IT
  (Nerd 11.12), on the words that bring it in (Lera 12.12: "Last night ..."): the first card, or the second after a
  hook card when those words come after 3 s (checked: a source in the first 15 s is the first or second card). Otherwise its
  product's interface or a hook card (`big` with `kicker` {text, logo}: the subject's own mark and line, the key thing
  as `text` on the tile, `label` on the lime band; no header). The word stays whole: no `crack` in her look (Nerd
  11.12, references/taste.md: the effect breaks the word instead of setting it big).
- **Taste**: references/taste.md (Lera's verdicts with their pictures, Nerd's weak/strong pairs and the Hallmark rules)
  decides which card fits a sentence.
- **Effects only by the words**: `stamp`, `strike` and a struck before-row need `cue_word`, the word said
  there that calls for it (checked). Nothing decorative.
- **Pace**: a card is up 2-7 s (an article up to 9 s, a post up to 13 s while it is talked about), ~4 s on average (checked 2.5-5.5); inside it something lands every
  second or two on its word (rows, bars, a count, a stamp, a highlight); `heads` move the header on over the same card.
- **Rhythm**: 3-4 `say` beats, one every ~10 s (checked: 2 at least from 30 s): a short punchy sentence back on the
  full-frame presenter in a gap between two cards, 0.7-2 s, its words lighting up big, `mark` on the lime band.
- **The header tells who and what**: line 1 context ("Anthropic mathematician", "Last month:", "But he also"), the
  boxed line the name, the claim or the quoted words in quotes.
- **Real sources, highlighted**: a post's `mark` (3-8 of its own words, exactly) goes on the lime marker at
  `mark_at` (scripts/mark_posts.py shoots X's embed again with them marked); each article quote is its own beat, set
  as text under the source's mark, name and date, lit word by word as she reads it (else its `mark`).
- **Specifics only**: `list` rows of the named things with the hero row; `big` with `unit`, `icon`, `source`,
  `stamp`; no `meter`/`bars` without real numbers (Lera 12.12: illustrative bars say nothing); products and apps as their interfaces
  (`chat`, `code`, `browser`, `notify`); at least two live scenes (one in a short video), at most four (the ideas that move, written for this video; Nerd 11.12); every card fits its sentence (a name, a number, the thing said; a warning, not a rule: an image of the idea is fine); no stickers, no light leaks.

### Changing the header on a held card

`heads: [{at, head}]` on any stacked beat: the header changes at `at` (a word's time) while the card stays and keeps
building. Each `at` lies inside the card, 0.8 s before its end at the latest.

### Overlays over the full-frame presenter

| overlay | fields | looks like |
|---|---|---|
| `say` | `mark` (the key word(s)), `size?` (100), `y?` | Lera's short line back on the presenter between two cards (0.7-2 s): the words said in it light up big over the full-frame presenter, the `mark` on the lime band; the gap it sits in stays open |
| `tiles` | `items: [{text, at, logo?, dark?}]`, `join?` ("or"), `y?` (0.17), `size?` (1.3) | app badges (real logo + name) over the full-frame presenter, above the head; captions stay on |

Captions are ALWAYS ONE LINE on screen, in every look (Nerd 11.12): the running captions, `say` and `punch`; a longer
sentence shows its lines one after another as they are said, never two or three at once. Full-frame captions: bold white, words still to come dim, key words from `captions.marks`
(`["slower"]` or `[{"w": "slower", "t": 1.78}]`) on a lime block.

| type | fields | looks like |
|---|---|---|
| `code` | `title?`, `lines: [{text, at, out?, del?, add?}]` (`out`: a printed line, green; `del` / `add`: a diff - the removed line on red, struck when the first added line lands, the added one on green: a change of wording shown as a picture), `terminal?: true` (a terminal: `$` prompts), `logo?`, `run?: {at, dur?, label?}`, `result?: {text, at}` | a dark editor typing its lines, a run bar, a result toast |
| `notify` | `items: [{app, text, at, when?}]`, `time?` ("9:41"), `date?`, `badge?` | notifications landing one by one, newest on top, the app's own colour |
| `cards` | `items: [{title, sub?, at, color?}]` | a deck of coloured cards "1 / 3", each new one on top with a tick |
| `meter` | `title?`, `bars: [{label, value 0..1, at, dur?, display?, note?, color?}]`, `values?: false` (bars only: an illustration with no real numbers; in the Clean stack drawn in ink, the `hero` bar (index, default 0) dark, the rest lime, marked `tag` (default "illustrative"), never red) | labelled bars that fill; past 90 % red (memory, budget, progress) |
| `apps` | `center`, `via?` (+ `viaAt`), `nodes: [{text, at, logo?, color?}]` | a hub wired to the apps it uses, each popping in on its word as its real logo tile |
| `tweet` | `screen?: true` (on its own screen, no presenter), `montage?: true` + `posts` (2-3 posts, one at a time, 1.8 s+ each, each swipes the last away; never overlapping); `find: {query, from?, about?, since?}` or `url`; then `author`, `handle`, `text`, `date`, `url`, `verified`, `shot` (the picture of the real post from X's own embed) filled by `scripts/find_tweets.py` | `logo?` (brand account: its mark in the avatar), `posts: [{…same fields, at}]` (shown one at a time), `toast?`, `mark?` (3-8 words of the post's own `text`, exactly: they go on the lime marker) + `mark_at?` (the word) | a real post as it looks in the feed; never invented text (check_plan refuses an unverified one) |
| `article` | `url`, `site`, `title`, `date`, `quote_text`, `quote_img`, `head_img`, `verified: "page"` filled by `scripts/find_articles.py`; yours: `speaker?` ("Andrew Sutherland, MIT": the words are a person's, set in quotes + "says …"), `mark?` (the words lit when she does not read the quote aloud), `look?: "shot"` (the page shots instead of the text card) | the real article: the site's name, its headline and the quoted paragraph with the quote highlighted, both shot from the page |
| `swap` | `app?` (logo, "Slack"), `channel?`, `before?`, `old`, `new`, `after?`, `at`, `badge?` | a team chat message: the old mention is crossed out and the new one slides in (a rename: "@Cursor" → "@Build"), a date badge lands at the swap |
| `chat` | `assistant?` (brand: "ChatGPT", "Claude", "Grok"), `title?`, `messages: [{from: me/ai, text, at, dur?}]`, `input?` + `input_at?` (typed into the bar) | an AI chat: the prompt lands, the answer streams in word by word |
| `flow` | `steps: [{text, at, logo?, color?}]`, `vertical?` | steps in a chain, arrows drawing to each as it is said; >3 steps stack vertically; app steps show logos |
| `timer` | `label`, `from?`, `to?` (seconds), or `rows: [{label, from, to, at, dur?, done?, unit?}]` | a clock running ("Agent is working… 0:24"), or two racing (slow vs fast) |
| `browser` | `url` (the product's real site: its first screen is shot on the Mac by scripts/site_shots.py into `shot`), `site?` (its name, for the mark), `headline`, `sub?`, `button?` (drawn when the site can't be shot) | a browser window: the address typed, the page lands |
| `calendar` | `title?`, `days?`, `weeks?`, `marks: [{day, week, at, logo?, text?, color?}]` | a week grid; marks (or app logos) land on days |
| `big` | `value` (+ `prefix`, `suffix`, `from`, `decimals`, `count`) or `text`, `unit?` ("pages", beside the number), `label?`, `icon?` (pages, doc, people, clock, money: a line picture that grows with the count), `source?` ("Who · Where · Year", small, top), `stamp?` ({text, at}: a rubber stamp on the word that judges it, "Still disputed"), `strike?` (time); the hook card: `kicker` ({text, logo}), `text` on the tile, `label` (+`label_at`) on the lime band, `crack` (time) | one huge number or word, counting up; `strike` crosses it out |
| `beforeafter` | `before` / `after`: `{text, label?, value?, logo?, at}` | the same thing twice: before greyed, after lands green beside it |
| `logos` | `items: [{text, at, logo?}]`, `group?: {at, label}` | app tiles with their real logos popping in on their names; `group`: they draw together into one frame and a lime label lands under it ("the harness" around the models) |
| `punch` (overlay) | `items: [{text, at, mark?}]` or `text` + `mark` (the presenter stays sharp: never blurred while talking) | big lines over the full-frame presenter, one at a time (each replaces the one before), the `mark` word or phrase on lime; captions hide |

## `talk`: framing of the presenter

A keyframe changes the framing **as a cut**. The camera follows the presenter's head (from `matte.py`'s track), so a
medium-close shot stays locked on the face as they move.

| key | meaning |
|---|---|
| `t` | when the new framing starts: **on a word start minus ~0.05 s**, never mid-word |
| `zoom` | 1.0 = the whole take (wide); 1.08–1.12 = medium; 1.16–1.22 = medium-close (the closest that reads well) |
| `snap` | the punch-in lands with a small settle and a soft whoosh |
| `ease` | seconds: a smooth push instead of a cut (rarely) |
| `push` | the slow push inside the shot (default 0.03 = +3 % over the shot) |
| `x`, `y` | aim point in the take (0..1); default: the tracked face |

Alternate wide and medium-close; a shot lasts 2–6 s; the first 3 s are wide.

## `beats`

Every beat has `type`, `start`, `end`. Full-screen beats replace the presenter (the voice continues); overlays draw
over the presenter. Most fields are optional; every scene rises in slightly turned in space (a soft shadow under it), settles,
holds with a slow orbit and push-in and hands over with a soft blur. `vfx.depth` (default 1, ~4 degrees) scales the turn; 0 is flat. The stage is plain white (`brand.colors.paper`).

### Full-screen scenes

| type | fields | looks like |
|---|---|---|
| `title` | `text`, `kicker?` (small label above, e.g. "Tip 2"), `mark?` (a word of `text` that gets a marker sweep), `sub?`, `size?`, `cps?` | big heavy serif words typed on white; the kicker lands 3–4 frames before the words. Use it for chapter headings ("Make clips worth watching", kicker "Tip 2") |
| `quote` | `text`, `mark?` (word(s) highlighted), `kicker?`, `speaker?` (her retelling of someone's words: set without quote marks, "… says X."; quote marks only with `verbatim: true`, when the words are checked against a source) | one sentence, heavy ink on white, landing whole a few frames after the kicker; the `mark` words get a lime marker. It leaves ~0.5 s after the sentence is said. The one-line takeaway |
| `list` | `title`, `icon?` (emoji), `highlight?`, `items: [{text, at, bad?, note?, logo?}]`. In the Clean stack (Lera's look) the rows are white pills numbered 1, 2, 3 landing on their words, no title (the header says it); `highlight: <row index>` turns the row the story lands on dark with a lime "+" and its `note` ("claimed Nov 20") | numbered checklist card: the spoken row lights up and its number turns into a tick (`bad`: red cross); a counter and a progress bar |
| `compare` | `left` / `right`: `{title, icon?, mock?, tone?, items: [{text, at}]}`, `neutral?` | two cards facing each other with a VS badge. Tones: good / bad (one ✓ or ✕ badge in the header, never one per row) or `neutral: true` (two options, no verdict). `mock`: a small abstract picture of the format: `short`, `long`, `thread`, `video`, `carousel`, `chart` |
| `search` | `query`, `suggestions: [...]`, `cps?`, `engine?` ("google"), `highlight?` (index) | a search bar typing over a grid of thumbnails cut from the presenter's own take, in a clean app window on white |
| `stat` | `value`, `prefix?`, `suffix?`, `decimals?`, `label`, `trend: up/down/spike/steady/flat`, `note?` (pinned on the peak), `delta?`, `xlabels?`, `tiles?: [{label, value, delta?}]` (max 2) | analytics: the number counts, the chart draws, small tiles float at other depths |
| `poll` | `question`, `options: [{text, value, at?}]`, `reveal?`, `votes?` ("12,408 votes"), `source` (who ran it, where: required) | a social poll: the shares fill, the winner dark, the rest on the marker. Only a real poll she cites, its numbers from her words or a found page (checked: `source`) |
| `checklist` | `title?`, `items: [{text, at, done?: false}]` (3+) | boxes ticked on their words (the text struck and greyed), `done: false` crossed out: what to check, what not to do |
| `bars` | `title`, `bars: [{label, value, at, display?, color?}]`, `hero?` (index), `prefix?`/`suffix?` | bar chart: bars grow on their words; `display` replaces the number ("25 min"); the hero bar glows, the rest go grey |
| `donut` | `title`, `parts: [{label, value, at, color?}]`, `center?` | donut chart with a legend and percentages |
| `table` | `title?`, `columns: [...]`, `rows: [{cells: [...], at}]`, `highlightCol?`, `highlightAt?` | a table whose rows land on their words; a cell "✓" / "✗" becomes an icon |
| `roadmap` | `title?`, `steps: [{text, at, label?, icon?}]`, `color?` | stops along a path; the progress line runs to the stop being named and the camera tracks along. Steps, a week plan, a process |
| `mindmap` | `center`, `nodes: [{text, at, icon?, sub?, color?, angle?}]`, `palette?` | hub with a pulse, curved branches drawing out to coloured pills that pop as each is said |
| `split` | `side: left/right` (where the presenter goes), `kicker?`, `title`, `items?: [{text, at}]`, `value?` (+ `prefix`/`suffix`) | the presenter eases from full frame into a clean window on one side, the other side gets the text (kicker first, title 3–4 frames later). Animates itself in and out from the presenter; from a card the window is already in place |
| `photo` | `src` or `srcs` (2–3), `caption?`, `query` / `queries` (for `fetch_stock.py`), `zoomFrom?`, `zoomTo?`, `pan?` | one photo fills the frame with a slow move; two or three stand side by side on white, whole (never cropped), at one height |
| `video` | `src` (an image-sequence folder from `fetch_stock.py`), `query`, `offset?`, `frame?`, `caption?` | a stock clip, full frame with a slow push (`frame: true`: in a clean frame on white). Clips come only from Pexels / Pixabay (`PEXELS_API_KEY` / `PIXABAY_API_KEY`); without a key plan no `video` beats |
| `post` | `platform: x/linkedin/threads`, `author`, `handle?`, `text` (≤ 20 words), `metrics?: {likes, comments, reposts}`, `cps?` | a post typed in the app's composer, the pointer clicks Post, the button stays ("Posted") while the pointer leaves the frame, reactions count up; in an app window like `search`. For "share an opinion on X", "post it on LinkedIn" |
| `phone` | `platform: tiktok/shorts/reels`, `handle?`, `caption?`, `title?`, `kicker?`, `side?: left/right`, `likes?`, `comments?` | a large phone (about half the 16:9 frame), square to the camera, playing a vertical clip cut live from the presenter's own take, with the app's UI and word captions; a title on the free side. For clips, Shorts, "one video, many clips" |
| `image` | `src` (the user's screenshot), `caption?`, `backdrop: paper/presenter` | a screenshot as a flat card on white |
| `endscreen` | `text`, `channel`, `dur`, `slots?` | only when the plan has `"endscreen": {...}` (off by default), after the last word: thanks, channel name, two "watch next" slots for YouTube's end-screen elements, Subscribe click |

### Overlays on the presenter

| type | fields | looks like |
|---|---|---|
| `words` | `items: [{text, at, color?}]`, `side?: left/right` (where the text goes; default: the first item's `pos`, else right) | 16:9: the camera eases the presenter to the other side and a little closer (1.22), white plates stand on the free side, gently turned (outer edge nearer the camera) with soft shadows, pinned to the room (they move with the camera, not with the screen); lines land on their words and stack, the active one with an accent bar, older ones muted. 9:16: one plate at a time above the head, captions stay on under it. 1–5 words a line, max 3 lines; prefer `split`, `phone`, `post` and cards for anything longer |
| `words` + `style: "headline"` | `text`, `mark?` (word(s) with a marker) | one line on a white band across the lower third (9:16: up to two lines above the head, captions on), each word landing as it is spoken. For the video's opening line |
| `callout` | `text`, `side: left/right` | a label with a drawn arrow to the presenter |
| `subscribe` | — | a Subscribe pill clicked by a cursor (the end screen already has one) |
| `lockup` | `text`, `mark`, `at?`, `logo?`, `kicker?`, `behind?` | a heavy white line over a serif line on an accent band, above the head and tucked behind it; the camera goes wide while it is up (`references/style-creator.md`) |
| `sticker` | `kind` (marks + `mark`, arrow, emoji, rip, stamp, bubble; clean also burst, warning, loading, error, check, cross, sticky, tag), `text`, `sub?`, `emoji?`, `at?`, `pos?: top/left/right` | hand-drawn marker marks around the head or sticker art with a white die-cut rim (kinds and when: `references/style-creator.md`); above the head or beside the body, never on the face |
| `inset` | `head` ("first line\|band line"), `at?` | the presenter pulled back into a rounded card on a dark stage, the lockup over its top: a turn to a new part |

## `accents`

`{"type": "leak"|"flash", "t": 12.3, "d": 0.6}` over whatever is on screen: a light leak on a topic change, at most one
every ~20 s.

## `brand` (optional)

A path (next to the plan) to `brand.json`, or the object itself:

```json
{ "colors": {"accent": "#FF3B30", "ink": "#121212", "paper": "#F4F2EE", "pills": ["#7B61FF", "#FF4FA3", "#FFB020", "#22C55E"]},
  "fonts":  {"head": "fonts/Display-800.woff2", "body": "fonts/Body.woff2", "serif": "fonts/Serif.woff2"},
  "logo":   "logo.png", "watermark": false }
```

Fonts and the logo are paths relative to `brand.json`. `head` is used for every heavy title, `body`
for the rest, `serif` for `title` cards. The logo shows on the end screen (and in a corner with `watermark: true`).
Without a brand: Bricolage Grotesque (titles), Inter (text), Playfair Display 800 (title cards).

## `captions`

Drawn only in 9:16 unless `"enabled": true`. One line at a time, bold white, the spoken word lit, at `y` (0.7) of the
height over the presenter (word plates and the headline included: they sit above the head). On a stacked card they
are the black pill above the presenter's window; on any other full-screen scene (a post on its own screen, a title, a
quote) the same pill low in the frame (Lera 11.12: captions are never hidden by a rule). They step aside only for
`punch`, `say` and callouts, which print the words themselves. `captions: true / false` on a beat, or
`captions.show` / `captions.hide` (`[{start, end}]`), turn them on or off there whatever the default.

Line breaks: a line never runs across the end of a sentence, a clause mark (, ; : —) or a pause; a longer phrase
splits into even lines of up to `words` (3) words and about `chars` (20) letters, never ending on a small word ("the",
"to", "of"), never one word alone, "3 to 10" kept together (edit.py `caption_lines` cuts the same lines).

Fixes for a revision (the voice is not touched): `"breaks": [t, ...]` starts a new caption line at the word said at t
(a line that ran into the next sentence); `"joins": [t, ...]` keeps the word said at t on the line before; `"edits": [{"from": t0, "to": t1, "text": "Do you check"}]` shows that text
over the words said from t0 to t1 (a word the transcript got wrong, a doubled word).

## Pacing (from the references)

- Something changes every **2–4 s**: a framing cut, a beat, a word. Never more than ~6 s of the same frame.
- A full-screen beat every **8–15 s**, 2.5–7 s long, on the sentence it illustrates. Show the idea, do not repeat the
  sentence: the list, the number, the search, the comparison, the photo of the thing.
- **Vary the scenes**: no type twice in a row, and a 4-minute video uses at least 8 different scene types. Use photos
  and clips for concrete things (a microphone, a person on a phone), charts and tables for numbers and choices.
- Never more than ~14 s of cards without the presenter; never a card for a sentence that is about the presenter.
- Chapter headings (`title` with `kicker`) when the script has sections.
- End on the presenter saying the last line (no end screen unless the user asks for one).


### Lera's look (clean 9:16): the whole set (Nerd 11.12)
Her cards: list, flow, big, meter, compare, beforeafter, table, logos, apps; the real sources tweet, article, quote;
the interfaces chat, code, browser, notify, timer; `live`; and, drawn in her look since 11.12, stat (the number counts
and its curve draws on the marker), roadmap (numbered stops down a line), cards (a deck "2 / 3"), calendar, donut,
search (the query typed, suggestions with the rest in bold), poll and checklist. Each of these at most once a video.
Not hers: mindmap (drawn as apps), bars (as meter).
