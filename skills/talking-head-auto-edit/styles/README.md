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
  - `captions`: the defaults of the plan's `captions` (the plan's own values win).
- the files its `fonts` and `rules` name.

Styles that change more than tokens (another stage, other transitions, other card shapes) add a branch in the engine
keyed by `STYLE.name`; keep the default path unchanged so `clean` films render the same.

Available: `clean` (default).
