# Styles

A style is a whole look for the edit: its colours, type, captions and the rules the planner follows. The plan picks one
with `"style": "<name>"`; without it the film is made in `clean`, the default. A brand kit (`"brand"`) still goes on top
of the style (its colours, fonts and logo win).

Each style is a folder here:

- `style.json`: the tokens the engine reads (`page/engine.js` `loadStyle`):
  - `name`, `label`, `description` (shown to the user when they pick a look);
  - `rules`: the file with the look's rules, relative to the skill folder (the planner reads it before writing the plan);
  - `colors`: any of the palette keys in `page/core.js` `C` (paper, ink, accent, pills, chart...);
  - `fonts` (optional): `{"head": "fonts/x.woff2", "body": ..., "serif": ...}`, files inside the style folder;
  - `captions`: the defaults of the plan's `captions` (the plan's own values win; with `"captions_lock": true` the
    look's shape of them - look, words, chars, size, y, highlight, upper - wins over the plan's);
  - `rim` (optional): `false` draws the presenter's window with no accent rim.
- the files its `fonts` and `rules` name.

Styles that change more than tokens (another stage, other transitions, other card shapes) add a branch in the engine
keyed by `STYLE.name`; keep the default path unchanged so `clean` films render the same.

- `layout` (optional): `"split"` draws the 9:16 stack as the creator look's split (card on a dark stage over the
  presenter's window, `page/creator.js`); without it the clean stack.
- `plan` (optional): defaults for the plan (`vfx`, `jumpzoom`, ...); the plan's own values win.

Available: `clean` (default), `tabletop` (Nerd 22.12: real things on a table under a lamp, 9:16, only as a film,
`page/film3d.js`, `references/film/README.md`), `glow` (Nerd 15.12: a copy of a dark creator reel - red plates, glowing real app tiles
and screenshots, one-word captions, cards pushing sideways; the links cards drawn by `page/glow.js`,
`references/style-glow.md`), `links` (Nerd 11.12: Lera's clean plan drawn as graphs on a teal split, `page/links.js`,
`references/style-links.md`), `creator` (Nerd 07.12: the presenter keeps the frame; lockups behind the head, floating
words, stickers, an inset for a new part, cards on a dark split; `references/style-creator.md`).
