# Choosing the visual for an idea

A card shows **what the sentence means**, never the sentence again. Pick by the idea's *intent*, then by what is
concrete in it (an app named, a number, a time, a before and after). `scripts/pick_visuals.py` makes the final choice
from scored candidates (see the end) so a reel stays varied: no type twice in a row, no type more than twice a minute,
new types preferred.

## Intents and the cards that show them

| intent (what the sentence does) | signals in the words | best cards (in order) | avoid |
|---|---|---|---|
| **defines** a thing ("MCP lets agents use apps") | "is", "=", "lets you", "means", a new term | `apps` (hub wired to the apps, real logos), `flow`, `big` (the term) | `meter`, `bars` |
| **names apps / tools / platforms** | Gmail, Slack, Notion, YouTube, Claude… | `logos` (tiles), `apps`, `notify` (their notifications), `flow` with logos | text pills for a known brand |
| **a process, a sequence of steps** | "first… then…", "step", "one by one", verbs in a row | `flow`, `list` (ticks land in turn), `roadmap`, `timer` (it takes long) | `bars` |
| **slowness / waiting / speed** | slow, fast, wait, minutes, seconds, "takes" | `timer` (a clock running, or two racing), `flow` with a long chain, `big` ("10x faster") | `meter` |
| **compares two options** | "instead of", "vs", "better than", "unlike" | `bars` (two bars with numbers), `logos` / `apps` (the two products), `beforeafter` with values or logos | a `compare` or `list` of phrases |
| **before → after, a change** | "used to… now", "went from… to", "rewritten" | `beforeafter` (with values or logos), `code` diff (a change of wording), `big` with `strike`, `stat` trend | two sentences, `meter` without numbers |
| **a quantity, a share, capacity** | %, "full", "no space", "half", memory, budget | `meter` (fill to the limit), `donut`, `stat`, `big` | `list` |
| **a number that impresses** | $, x, a count, "a million" | `big` (counts up), `stat` | anything with many words |
| **code, automation, the AI does the work** | code, script, program, "writes", "runs", API | `code` (types, runs, result toast), `chat` (prompt → answer), `flow` | `meter` |
| **talking to an AI / prompting** | ask, prompt, ChatGPT, Claude, "tell it" | `chat` (bubbles stream, the assistant's logo), `search` | `list` |
| **attention, feed, social signals** | views, likes, comments, followers, algorithm | `notify`, `phone`, `post`, `stat` | `table` |
| **a site / a product page / search** | website, landing page, Google, "search for" | `browser` (URL typed, page lands), `search` | — |
| **schedule, consistency, habit** | every week, daily, calendar, consistent | `calendar` (marks land on days, logos), `roadmap` | `bars` |
| **advice, principles, a numbered set** | "be…", "three things", "rule", tips | the presenter, `say`, a `live` scene of the idea | `cards` or `list` of her phrases, `meter` |
| **news, a statement by someone** | "announced", "tweeted", a company or a named person said, "people on X are saying", a launch | `tweet` (a real post, found by `find_tweets.py`), `browser` (the article headline) | `post` with made-up words |
| **a ranking, many values** | "most", "top", several numbers | `bars`, `table` | — |
| **a structure, parts of a whole** | "made of", "around", "parts", layers | `mindmap`, `apps` (hub and parts), `donut` | — |
| **the takeaway, a punchline** | the last line, a short strong claim | `punch` over the full-frame presenter (no card) | a card |
| **a process, a change, a metaphor that moves** (runs in a loop, fills up, piles up, breaks, races, in parallel vs one by one) | the words draw a picture a template can't | `live`: a scene written for this video (`references/live-scenes.md`) with a library `fallback` | a static list of the steps |
| **something is over, dead, replaced** | "is dead", "gone", "replaced", "no more", "RIP" | `sticker` `rip` over the presenter (no card) | a card |
| **a verdict, a label** | "better", "free", "new", "done", "fast" | `sticker` `stamp` over the presenter, `big` | a list |
| **a claim, a new idea said to camera** | a short strong sentence that is not the last | `lockup` (creator), `punch` | a card that repeats it |
| **a turn to a new part** | "so now", "here's the thing", "part two" | `inset` (creator), `title` (clean 16:9) | — |

Pictures, not words (Lera 12.12)
- A card is a picture: the real source (post, article, site), the product's interface (`chat`, `code`, `browser`,
  `phone`, `notify`), real numbers (`big`, `stat`, `bars`, `donut`), logos (`logos`, `apps`, `flow` with logos) or a
  scene that moves (`live`). Text cards that retell her sentence are not shown: a `list` / `cards` / `checklist` /
  `compare` / `flow` of her phrases, a `beforeafter` of two sentences, `meter` or `bars` with no real numbers
  ("illustrative"), a news outlet's logo in a chart standing in for its article (the article itself, or no card).
- A `list` is for 3+ named things (products, people, places), each with its logo when it has one.
- A change of wording (a prompt, a file, a policy, an instruction) is a `code` card as a diff: the old line
  `del: true`, the new one `add: true`, the file's name as `title`.
- Nothing to draw: no candidate. The presenter carries the idea, or a short line is a `say`.

Every card must inform (Nerd 03.12)
- It shows something the viewer did not just hear as words: the names, the numbers, the steps, the parts, a before
  and after, the apps by their logos. 2+ concrete items (3+ parts on a mind map, 3+ stops on a roadmap); a compare has
  2+ points a side; a big number has a label that says what it counts.
- No generic placeholders ("Step 1", "Option A", "Harness A/B" with no real difference, an empty calendar with one mark).
  When an idea has nothing concrete to show, the presenter carries it (no card) or a `punch` takes its strongest line.
- `calendar` only for a schedule with what happens on the days; `meter`/`bars` only with real quantities.

Rules of thumb
- One card per idea; the header (`head`) states the idea in 2-6 words ("Tool lists eat|the memory"), the card shows it.
  Keep the same header over the cards of one idea.
- Concrete beats abstract: if an app, a number, a time or a before/after is in the sentence, the card must show *that*.
- A brand named in the words gets its **logo** (`logos`, `apps`, `notify`, `flow`, `list` items with `logo`,
  `calendar` marks with `logo`). Write the brand's name as it is (`"Gmail"`, `"Google Sheets"`); unknown names fall
  back to a pill.
- `meter` only for capacity or progress (a container that fills); never for "X is good at Y".
- Vary, but a picture always beats a new type: never a text card for variety's sake.

## Real posts (`tweet`)

A `tweet` card is worth it only when a real post backs the sentence up: the presenter quotes or paraphrases what a
named person or company said, mentions a launch or an announcement, or says how people reacted ("everyone on X is
complaining that agents are slow"). Then give the moment a `tweet` candidate with what to look for:

```json
{"type": "tweet", "score": 0.9, "find": {"query": "AI agents slow minutes", "from": ["karpathy"],
 "about": "agents take minutes for a simple task", "since": "2026-01-01"}}
```

`from` only when the words name the account (or it is obvious: the company's own account for its launch). Leave it
out for a reaction ("people say…"): then any verified post on the topic will do. Never for general advice, a
definition or the presenter's own opinion: no candidate there. Run `scripts/find_tweets.py --moments moments.json`
before the picker: it searches (X API, else web search), keeps only posts that X itself confirms (oEmbed) and fit a
card, writes them onto the candidate, and drops a `tweet` candidate it could not back, so the picker falls back to
the next card. The post's words go on screen exactly as posted (links and media stripped); the header (`head`)
carries the idea. At most two posts a minute; put the URLs in the description (`--credits`).

## Real articles (`article`) and posts on their own screen (from Lera's skill, 04.12)

- **`article`**: when the words cite a report, a study, a company's blog post or a news story (not a post on X): a
  candidate with `"find": {"query", "about", "said"}`. `scripts/find_articles.py --moments` asks the Claude CLI for the
  article and one sentence copied from it, then `shoot_page.mjs` shoots the site's headline and the paragraph with the
  sentence highlighted; no page shot, no card.
- **`tweet` with `screen: true`**: a post that carries the line on its own goes on its own screen, big, no presenter.
- **`tweet` with `montage: true`**: "everyone is talking about it": 3-6 real posts, a new one about every 0.55 s on their
  own screen, a click on each. The finder collects them (one per account first).
- Show the person saying it, not their logo: a bare logo next to "the guy who ran it says…" is a pointless insert.
- A post or an article stays at least 2.5 s; hold it over the next sentence rather than letting it fly away.

## The picker

`scripts/pick_visuals.py moments.json > picks.json` reads the ideas with up to three scored candidates each:

```json
[{"start": 4.0, "end": 8.2, "idea": "MCP lets agents use apps", "head": "MCP =|apps for AI agents",
  "intent": "defines", "candidates": [{"type": "apps", "score": 0.95}, {"type": "flow", "score": 0.7}]}]
```

and picks one type per idea: the best score after penalties (the same type as the card before: -0.6; used in the
last 25 s: -0.3 per use; used three times already: -0.4) and a small bonus for a type not used yet (+0.08). The plan
then builds each idea with its picked type.
