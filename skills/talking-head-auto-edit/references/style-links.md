# The `links` look (styles/links)

Nerd 11.12: picked from ten directions on the design canvas "Creator cards — concepts" (page "J. Связи — экраны", 48
screens). A third look beside `clean` and `creator`; it plans exactly like Lera's clean 9:16 (the same cards, the same
rules, real sources, live scenes, the context check) and draws every card as a small graph (`page/links.js`).

## The picture

- **Stage**: deep teal `#0F3B3A`, flat (no glow, no vignette). The presenter in a window at the bottom with a coral rim,
  her head breaking out of its top edge (the creator split, `drawPopWindow`).
- **Header** over every card, top left: line 1 (context) small in `#A9C4C0`, line 2 (the claim) in Rethink Sans 800,
  light `#EAF2EF`. No band, no box, no tracked capitals.
- **Graph**: brands are white circles with their real logos; ideas are outlined circles (`#5B8E8A`); relations are
  arrows with a label on them ("owns", "runs on", "became"). Exactly ONE coral (`#F07F5F`) thing at a time: the link or
  node the presenter is talking about now. A number is set huge in Rethink Sans with its unit and source.
- **Type**: Rethink Sans 800 for heads, nodes and numbers; Onest for labels. No mono except code.

## Motion (Hallmark, github.com/Nutlope/hallmark, craft § 5, applied to video)

- Every element arrives on its own word (`at`) with ONE motion: a fade with a short rise, eased out over ~0.4 s. Never
  a scale, a bounce, a blur or a spin on top of it.
- A link draws from its source to its target (eased out over 0.45 s); its arrowhead grows over the last third.
- Numbers count up eased out (0.7 s); a ring or a bar fills the same way.
- The card leaves with a short fade (eased in, ~0.2 s); the header stays when the next card shares it.

## Hallmark's bans that apply to cards

No eyebrow or label in tracked capitals, no decorative dots or "·" strings, no one accented word inside a head, no
painted paper, tape, stamps or fake OS windows, no emoji as icons, no invented numbers, no card inside a card.

## Real posts and no text slides (Lera 12.12)

- A `tweet` is X's own post (its dark embed, shot by scripts/shoot_post.mjs with `POST_THEME=dark`), full width,
  nothing drawn around it. A long post is shot with its whole text (no "Show more"), and it is read, never flicked
  through (Nerd 14.12): its top is held ~2 s, then it moves at reading pace (about a line a second) and stops where the
  card ends; the rest of a long post stays below. It comes on the words that bring it in and stays while it is talked
  about, up to 13 s.
- No slides of phrases: a `compare` shows its sides by logos or numbers, and at most one card of words alone (both
  checked by check_plan). A `quote` is fine: the source's own words, lit as they are said.

## Lera's look, carried over (14.12)

Links plans exactly as Lera's clean 9:16 (edit.py `lera_like`): her set of cards (no cards of rows of words), her
verdicts as pictures (references/taste.md + taste/), the review's rules, the live-scene checks. What she added to her
cards on 12.12 is drawn here in the links way:
- `article`: the real page on white (the site's mark and domain, its own top bar, its headline picture, the paragraph
  shot from the page with the quote on the marker), read at a line a second when taller than the space.
- `quote`: the marked phrase where it stands turns coral once said.
- `code`: a change of wording as a diff (`del` line on a coral wash, struck when the `add` line lands).
- `beforeafter`: each side's `value` big under it (coral on the after side).

## Live scenes in this look

Written for each video like in clean (references/live-scenes.md), drawn straight on the teal stage (no white card):
`A.ink` is the light text colour, `A.accent` coral, `A.C.line` the outline teal, `A.C.paper` the deep panel. The scene
must look like the rest of the look: nodes, arrows with labels, big Rethink type; coral for one thing only. Its stills
are checked for the look and for what is said (edit.py `live_look`).
