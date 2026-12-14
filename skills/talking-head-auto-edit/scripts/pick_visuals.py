#!/usr/bin/env python3
"""Pick one card type per idea from scored candidates, so the reel stays relevant *and* varied.

    python scripts/pick_visuals.py moments.json [--out picks.json]

moments.json: [{"start", "end", "idea", "head", "intent", "candidates": [{"type", "score", "why"?}]}] in time order
(references/visuals.md says how to score). Writes [{"start", "end", "idea", "head", "intent", "type", "score",
"why", "data"?}] (to --out or stdout; `data`: fields the candidate already carried, e.g. a verified post): the best candidate after penalties for repetition, with a bonus for a type not used
yet. A moment with no known candidate is dropped (the presenter carries it).
"""
import argparse, json, sys

KNOWN = {"list", "compare", "search", "stat", "bars", "donut", "table", "roadmap", "mindmap", "post", "phone", "code",
         "notify", "cards", "meter", "apps", "tweet", "chat", "flow", "timer", "browser", "calendar", "big",
         "beforeafter", "logos", "punch", "quote", "title", "swap", "article", "lockup", "sticker", "inset", "live", "poll", "checklist"}
# variety (Nerd 07.12: "much more variety"): a type in the last 40 s costs more, a second use of a type costs, a new
# type earns more than before (was .6, .3, 25 s, .4 after 3 uses, .08)
SAME_AS_LAST, RECENT, RECENT_S, OVERUSED, NEW = .8, .2, 40.0, .15, .08   # Lera 12.12: variety never buys a text card
REAL = .35   # a real source found for the idea (a post X confirmed, an article shot from its page) beats a drawn card (Nerd 04.12)
# pictures, not words (Lera 12.12: "graphic visualisations, not text"): a card that is mostly rows of words costs, and a
# moment whose best card is still weak stays on the presenter (no card) rather than getting a text card for variety
WORDY, WORDY_COST, FLOOR = {"list", "cards", "checklist", "compare", "beforeafter", "quote", "table", "meter", "roadmap"}, .25, .45


def pick(moments, only=None):
    out, used = [], []          # used: (start, type)
    for m in sorted(moments, key=lambda x: x.get("start", 0)):
        if m.get("intent") == "say":   # Lera's look: a short line back on the presenter between two cards
            out.append({k: m.get(k) for k in ("start", "end", "idea", "head", "intent")} | {"type": "say", "score": 1, "why": "a punchy line on the presenter"})
            continue
        cands = [c for c in m.get("candidates") or [] if c.get("type") in KNOWN and (not only or c.get("type") in only)]
        if not cands:
            continue
        last = out[-1]["type"] if out else None

        def value(c):
            t, s = c["type"], float(c.get("score", .5))
            if t == last:
                s -= SAME_AS_LAST
            s -= RECENT * sum(1 for at, u in used if u == t and m["start"] - at < RECENT_S)
            s -= OVERUSED * sum(1 for _, u in used if u == t)
            if all(u != t for _, u in used):
                s += NEW
            if c.get("shot") or c.get("quote_img") or c.get("posts"):
                s += REAL
            elif t in WORDY:
                s -= WORDY_COST
            return s

        best = max(cands, key=value); score = value(best)   # scored before it counts as used
        # nothing worth drawing: the presenter carries it; never the first idea (the first card comes by 3 s:
        # check_plan.py, 12.12 the GitLab take failed five times with its first card at 11.6 s)
        if score < FLOOR and any(o.get("type") != "say" for o in out):
            continue
        used.append((m["start"], best["type"]))
        out.append({k: m.get(k) for k in ("start", "end", "idea", "head", "intent")} |
                   {"type": best["type"], "score": round(score, 3), "why": best.get("why", "")} |
                   # what a candidate already carries (a verified post from find_tweets.py) goes on to the plan
                   ({"data": {k: v for k, v in best.items() if k not in ("type", "score", "why", "find")}}
                    if set(best) - {"type", "score", "why", "find"} else {}))
    return out


def main():
    ap = argparse.ArgumentParser(); ap.add_argument("moments"); ap.add_argument("--out")
    ap.add_argument("--only", default="", help="comma-separated card types a look allows (Lera's look: its own cards)")
    a = ap.parse_args()
    picks = pick(json.loads(open(a.moments, encoding="utf-8").read()), {x for x in a.only.split(",") if x} or None)
    text = json.dumps(picks, ensure_ascii=False, indent=1)
    if a.out:
        open(a.out, "w", encoding="utf-8").write(text)
        kinds = [p["type"] for p in picks]
        print(f"{len(picks)} cards, {len(set(kinds))} types: {', '.join(kinds)}", file=sys.stderr)
    else:
        print(text)


if __name__ == "__main__":
    main()
