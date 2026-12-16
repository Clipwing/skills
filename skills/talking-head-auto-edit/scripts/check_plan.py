#!/usr/bin/env python3
"""Check an edit plan against the pacing and layout rules before rendering.

    python scripts/check_plan.py work/edit.json [--work work]

Prints ERROR lines (the render would look broken) and WARN lines (the edit breaks a style rule), then a one-line
summary: how often something changes on screen. Exit code 1 when there is an ERROR.
"""
import argparse, json, re, sys
from pathlib import Path

FULL = {"title", "list", "compare", "search", "stat", "mindmap", "quote", "image", "bars", "donut", "table", "roadmap", "photo", "video", "split", "post", "phone", "endscreen", "code", "notify", "cards", "meter", "apps", "tweet", "chat", "flow", "timer", "browser", "calendar", "big", "beforeafter", "logos", "swap", "article", "live", "poll", "checklist"}
# the cards drawn in Lera's look (page/lera.js and the real sources); the rest read small in her stack (09.12)
# Lera 12.12: no cards of rows of words in her look (list, compare, beforeafter, meter, table, cards, checklist, roadmap)
LERA_TYPES = {"flow", "big", "article", "quote", "tweet", "logos", "apps", "live", "chat", "code", "browser", "notify",
              "timer", "stat", "calendar", "donut", "search", "poll"}
OVER = {"words", "callout", "subscribe", "punch", "say", "tiles", "lockup", "sticker", "inset"}   # lockup / sticker / inset: creator.js
MARKS = ("shock", "question", "exclaim", "sparkle", "hearts")   # sweat went (Lera 08.12: "a strange drop")
FLAT_STICKERS = ("burst", "warning", "loading", "error", "check", "cross", "sticky", "tag", "bubble", "arrow")   # bubble: Lera 08.12; arrow: Nerd 08.12
STICKERS = ("marks", "rip", "stamp", "burst", "bubble", "warning", "loading", "error", "check", "cross", "sticky", "tag", "emoji", "arrow")   # creator.js
TRANS = {"cut", "blur", "zoom", "leak", "flash", "fade", "whip", "slide", "push3d"}   # whip/slide/push3d play as blur


CARD_SKIP = {"code", "brief", "url", "shot", "shot_mark", "quote_img", "head_img", "top_img", "type", "verified", "domain", "logo",
             "icon", "color", "tag", "trend", "engine", "cue_word", "fallback", "look", "style"}


# cards that are rows of words (Lera 12.12): two at most in a video
TEXTY = ("list", "compare", "table", "beforeafter", "meter", "cards", "checklist", "roadmap")

def card_texts(x):
    """Every text a card shows (its header, rows, steps, labels, values), for the context check."""
    if isinstance(x, str):
        yield x
    elif isinstance(x, (int, float)) and not isinstance(x, bool):
        yield str(x)
    elif isinstance(x, list):
        for v in x:
            yield from card_texts(v)
    elif isinstance(x, dict):
        for k, v in x.items():
            if k not in CARD_SKIP and k not in ("start", "end", "at", "mark_at", "viaAt", "reveal", "count", "from", "decimals", "height", "hero", "highlight", "value_at"):
                yield from card_texts(v)


# links: the longest text each cell of the links look holds (page/links.js, two lines at the smallest size it shrinks to)
LINKS_MOST = {"node": 22, "pill": 24, "row": 34, "label": 24, "title": 16, "big": 12}
def links_cells(b):
    t, M = b.get("type"), LINKS_MOST
    it = lambda xs: [x if isinstance(x, dict) else {"text": x} for x in (xs or [])]
    name = lambda x: x.get("text") or x.get("title") or x.get("label") or ""
    out = []
    if t == "compare":
        for side in ("left", "right"):
            sd = b.get(side) or {}
            out.append((f"{side} title", sd.get("title"), M["title"]))
            out += [(f"{side} item", name(x), M["pill"]) for x in it(sd.get("items"))]
    elif t in ("list", "checklist"): out += [("item", name(x), M["row"]) for x in it(b.get("items"))]
    elif t == "flow": out += [("step", name(x), M["node"] if len(b.get("steps") or []) <= 3 else M["row"]) for x in it(b.get("steps"))]
    elif t in ("apps", "mindmap"):
        out.append(("centre", b.get("center"), M["node"])); out += [("node", name(x), M["node"]) for x in it(b.get("nodes"))]
    elif t == "beforeafter": out += [(k, (b.get(k) or {}).get("text"), M["node"]) for k in ("before", "after")] + [(f"{k} label", (b.get(k) or {}).get("label"), M["label"] + 6) for k in ("before", "after")]
    elif t == "roadmap": out += [("stop label", x.get("label"), M["label"]) for x in it(b.get("steps"))] + [("stop", name(x), 36) for x in it(b.get("steps"))]
    elif t == "logos": out += [("name", name(x), 16) for x in it(b.get("items"))] + ([("group", (b.get("group") or {}).get("label"), M["node"])] if b.get("group") else [])
    elif t == "cards": out += [("card", x.get("title"), M["title"] + 4) for x in it(b.get("items"))]
    elif t in ("meter", "bars"): out += [("bar", name(x), M["row"]) for x in it(b.get("bars"))]
    elif t == "poll": out += [("option", name(x), 16) for x in it(b.get("options"))]
    elif t == "search": out += [("suggestion", x, M["row"] + 6) for x in (b.get("suggestions") or [])]
    elif t == "table": out += [("cell", c, 14) for r in it(b.get("rows")) for c in (r.get("cells") or [])[1:]] + [("row name", (r.get("cells") or [""])[0], 20) for r in it(b.get("rows"))]

    return out


def main():
    ap = argparse.ArgumentParser(); ap.add_argument("plan"); ap.add_argument("--work")
    ap.add_argument("--aspect", default="", help="9:16 turns on the rules of Lera's look for the clean style")
    a = ap.parse_args()
    plan_path = Path(a.plan); plan = json.loads(plan_path.read_text())
    work = Path(a.work) if a.work else plan_path.parent
    info = json.loads((work / "info.json").read_text()) if (work / "info.json").exists() else {}
    words = json.loads((work / "words.json").read_text()) if (work / "words.json").exists() else []
    dur = plan.get("duration") or info.get("duration") or 0
    errs, warns = [], []
    E, Wn = errs.append, warns.append

    style = plan.get("style", "clean")
    if not (Path(__file__).resolve().parent.parent / "styles" / str(style) / "style.json").is_file():
        E(f"style '{style}' is not in styles/ (styles/README.md)")

    beats = sorted(plan.get("beats", []), key=lambda b: b.get("start", 0))
    for i, b in enumerate(beats):
        tag = f"beat {i} {b.get('type')} {b.get('start')}-{b.get('end')}"
        if b.get("type") not in FULL | OVER: E(f"{tag}: unknown type"); continue
        if not (0 <= b.get("start", -1) < b.get("end", -1)): E(f"{tag}: start/end"); continue
        if dur and b["end"] > dur + .05: E(f"{tag}: ends after the film ({dur:.2f} s)")
        for k in ("in", "out"):
            if b.get(k) and b[k] not in TRANS: E(f"{tag}: {k} '{b[k]}' unknown ({', '.join(sorted(TRANS))})")
        L = b["end"] - b["start"]
        if b["type"] in FULL and L < 1.2: Wn(f"{tag}: {L:.1f} s is too short to read")
        # Lera's look (Clean, 09.12): a card holds while it builds, up to ~12 s, its header moving on with `heads`
        if b["type"] in FULL and b["type"] != "endscreen" and L > (13 if plan.get("style", "clean") in ("clean", "links", "glow") else 9): Wn(f"{tag}: {L:.1f} s on one card: split it or cut back to the presenter")
        for h in b.get("heads") or []:
            if not (isinstance(h, dict) and str(h.get("head") or "").strip() and isinstance(h.get("at"), (int, float)) and b["start"] < h["at"] < b["end"] - .8):
                E(f"{tag}: each of `heads` is {{\"at\": a word's time inside the card (0.8 s before its end at the latest), \"head\": \"line|boxed line\"}}")
        if b["type"] == "big" and b.get("icon") not in (None, "none", "pages", "doc", "people", "clock", "money"):
            E(f"{tag}: big icon '{b.get('icon')}' unknown (pages, doc, people, clock, money)")
        if b["type"] == "list" and isinstance(b.get("highlight"), int) and not 0 <= b["highlight"] < len(b.get("items") or []):
            E(f"{tag}: list highlight {b['highlight']} is not one of its rows (0-based)")
        for src in [b.get("src"), *(b.get("srcs") or [])]:
            if b["type"] in ("image", "photo") and src and not (plan_path.parent / src).is_file(): E(f"{tag}: image {src} not next to the plan")
            if b["type"] == "video" and src and not (plan_path.parent / src / "seq.json").is_file(): E(f"{tag}: clip {src}/seq.json not next to the plan (fetch_stock.py)")
        if b["type"] in ("photo", "video") and not (b.get("src") or b.get("srcs")): E(f"{tag}: no src yet: run fetch_stock.py and pick a candidate")
        for post in (b.get("posts") or [b]) if b["type"] == "tweet" else []:
            # only a post X itself confirmed through its link (find_tweets.py, oEmbed). Not a post copied off a screenshot
            # or another edit: those can be made up (03.12: posts read off a reference reel turned out not to exist)
            if not (post.get("url") and post.get("verified") == "oembed" and post.get("shot")):
                E(f"{tag}: a tweet card shows only the real post: X confirmed by its link and its own embed shot (find_tweets.py; a link the user gives goes through it too), or drop the beat")
        if b["type"] == "words":
            if b.get("style") == "headline":
                if not (b.get("text") or b.get("items")): E(f"{tag}: a headline needs text")
                if len(str(b.get("text", "")).split()) > 10: Wn(f"{tag}: headline is long (> 10 words): it must fit one line")
            for it in b.get("items") or []:
                if len(str(it.get("text", "")).split()) > 5: Wn(f"{tag}: word '{it.get('text')}' is long for the words panel (> 5 words)")
            if len(b.get("items") or []) > 3: Wn(f"{tag}: more than 3 lines in one words panel")
        if b["type"] == "live":   # a scene written for this video (live.js): what it shows, and a library card if it fails
            if len(str(b.get("brief") or "")) < 30: E(f"{tag}: a live scene needs its `brief` (what moves, when, in 1-4 sentences)")
            fb = b.get("fallback")
            if not isinstance(fb, dict) or fb.get("type") not in FULL - {"live"}: E(f"{tag}: a live scene needs a `fallback` library card ({{\"type\": ..., its fields}})")
            if b.get("code") is not None and not isinstance(b.get("code"), str): E(f"{tag}: `code` is the scene's JavaScript as a string")
        if b["type"] == "lockup" and not (str(b.get("text") or "").strip() or str(b.get("mark") or "").strip()): E(f"{tag}: a lockup needs text or mark")
        if b["type"] == "lockup" and max(len(str(b.get(k) or "").split()) for k in ("text", "mark")) > 4: Wn(f"{tag}: a lockup line is long (> 4 words): it is a title, not a sentence")
        if b["type"] == "sticker" and b.get("kind", "rip") not in STICKERS: E(f"{tag}: sticker kind '{b.get('kind')}' unknown ({', '.join(STICKERS)})")
        if b["type"] == "sticker" and b.get("kind") not in ("emoji", "check", "cross", "warning", "marks") and not str(b.get("text") or "").strip(): E(f"{tag}: a sticker needs its text")
        if b["type"] == "sticker" and b.get("kind") == "emoji" and not str(b.get("emoji") or "").strip(): E(f"{tag}: an emoji sticker needs its emoji")
        if isinstance(b.get("sticker"), dict) and b["sticker"].get("kind", "burst") not in STICKERS: E(f"{tag}: sticker kind '{b['sticker'].get('kind')}' unknown")
        if b["type"] == "sticker" and b.get("kind") == "marks" and b.get("mark", "shock") not in MARKS: E(f"{tag}: marks '{b.get('mark')}' unknown ({', '.join(MARKS)})")
        # the creator look (Lera 08.12): flat vector stickers read as AI; hand-drawn marks, real emoji and memes stay
        if plan.get("style") == "creator" and b["type"] == "sticker" and b.get("kind") in FLAT_STICKERS: E(f"{tag}: '{b.get('kind')}' sticker reads as AI in the creator look; use marks, emoji, rip or stamp")
        if plan.get("style") == "creator" and b.get("sticker"): E(f"{tag}: no stickers on cards in the creator look (Lera 08.12)")
        if b["type"] == "inset" and not str(b.get("head") or b.get("text") or "").strip(): E(f"{tag}: an inset needs its head")
        items = b.get("items") or b.get("nodes") or []
        for c in ("left", "right"):
            items = items + ((b.get(c) or {}).get("items") or [])
        for it in items:
            at = it.get("at")
            if at is not None and not (b["start"] - .05 <= at <= b["end"]): Wn(f"{tag}: item '{it.get('text')}' at {at} outside the beat")
            if len(str(it.get("text", "")).split()) > 7: Wn(f"{tag}: item '{it.get('text')}' is long (> 7 words)")
        for f in ("title", "text"):
            if b["type"] not in ("quote", "tweet") and len(str(b.get(f, "")).split()) > 9: Wn(f"{tag}: {f} is long (> 9 words)")
    # a card that says nothing is worse than none (Nerd 03.12: "some visualizations are not informative at all")
    need = {"list": ("items", 2), "mindmap": ("nodes", 3), "bars": ("bars", 2), "donut": ("parts", 2), "table": ("rows", 2),
            "roadmap": ("steps", 3), "flow": ("steps", 3), "apps": ("nodes", 3), "logos": ("items", 2), "meter": ("bars", 2),
            "cards": ("items", 2), "notify": ("items", 2), "chat": ("messages", 2), "calendar": ("marks", 2), "code": ("lines", 3)}
    for b in beats:
        tag = f"beat {b.get('type')} {b.get('start')}"
        if b.get("type") in need:
            k, n = need[b["type"]]
            got = [x for x in b.get(k) or [] if str((x.get("text") or x.get("label") or x.get("title") or x.get("app") or x.get("logo") or "")
                                                   if isinstance(x, dict) else x).strip() or (isinstance(x, dict) and x.get("cells"))]
            if len(got) < n: E(f"{tag}: {len(got)} {k} with content, it needs at least {n}: a card with little on it says nothing (or pick another card)")
        if b.get("type") == "compare" and any(len((b.get(side) or {}).get("items") or []) < 2 for side in ("left", "right")):
            E(f"{tag}: each side of a compare needs at least 2 items")
        if b.get("type") == "article" and not (b.get("url") and b.get("verified") == "page" and b.get("quote_img")):
            E(f"{tag}: an article card shows only a real page shot with its quote found (find_articles.py), or drop the beat")
        if b.get("type") == "tweet" and b.get("montage") and len(b.get("posts") or []) < 2:
            E(f"{tag}: a montage needs 2+ real posts")
        if b.get("type") == "tweet" and b.get("montage") and b.get("end", 0) - b.get("start", 0) < 1.8 * min(3, len(b.get("posts") or [])) + .3:
            E(f"{tag}: a montage gives each post 1.8 s or more: make it longer or show fewer posts")
        # Lera: a source is there long enough to read it; the card that starts empty says nothing
        if b.get("type") in ("tweet", "article") and b.get("end", 0) - b.get("start", 0) < 2.5 and not b.get("montage"):
            E(f"{tag}: a post or an article stays at least 2.5 s (hold it over the next sentence)")
        ats = [x.get("at") for k in ("items", "nodes", "steps", "bars", "parts", "messages", "marks", "lines") for x in (b.get(k) or []) if isinstance(x, dict) and isinstance(x.get("at"), (int, float))]
        if ats and min(ats) - b.get("start", 0) > 1.5:
            E(f"{tag}: its first item comes {min(ats) - b['start']:.1f} s in: nothing may sit empty more than 1.5 s (bring the first item to the card's start)")
        if b.get("type") == "big" and not (b.get("label") or b.get("text")):
            E(f"{tag}: a big number needs a label that says what it counts")
        if b.get("type") == "beforeafter" and not all(((b.get(k) or {}).get("text") or "").strip() for k in ("before", "after")):
            E(f"{tag}: before and after both need their text")
    fulls = [b for b in beats if b.get("type") in FULL]
    # variety (Nerd 07.12: "much more variety in the visuals"): never the same card twice in a row, never one card
    # type over and over, and a reel that has cards uses several kinds of them
    for x, y in zip(fulls, fulls[1:]):
        if x["type"] == y["type"] and x["type"] not in ("tweet", "article", "photo", "video", "image", "live"):
            E(f"{x['type']}@{x['start']} and {y['type']}@{y['start']}: the same card twice in a row; pick another card for one of them")
    # the first card comes early (Lera 08.12: "start the inserts sooner, already on 'Here's why'"): by 3 s
    if fulls and (dur or 0) >= 20 and min(b["start"] for b in fulls) > 3.0:
        E(f"the first card starts at {min(b['start'] for b in fulls):.1f} s: bring one in by 3 s (the hook is the first sentence only)")
    # the creator look (Lera 08.12): no light leaks or flashes, no pixel opening
    if plan.get("style") == "creator" and plan.get("accents"):
        E("no `accents` (light leaks, flashes) in the creator look")
    # Lera's look (Nerd 09.12, her 41 s video second by second): the first card at ~1 s, cards up 2-7 s (~4 s on
    # average), 3-4 short `say` lines back on the presenter between cards, no abstract live cards
    lera = plan.get("style", "clean") in ("clean", "links", "glow") and a.aspect == "9:16"   # links / glow: Lera's set, drawn as graphs / glowing tiles
    says = [b for b in beats if b.get("type") == "say"]
    for b in says:
        L = b["end"] - b["start"]
        if not .6 <= L <= 2.4: E(f"say@{b['start']}: {L:.1f} s; a `say` is one short sentence, 0.7-2 s")
        if not str(b.get("mark") or "").strip(): E(f"say@{b['start']}: give its key word(s) as `mark`")
        for f in fulls:
            if f["start"] < b["end"] - .1 and f["end"] > b["start"] + .1: E(f"say@{b['start']} overlaps {f['type']}@{f['start']}: a `say` sits in a gap between two cards")
    # links (Nerd 12.12: "never cut a text with three dots in a video, rewrite it so it fits its cell"): every
    # text on a card fits its circle or pill at the size the look draws it; longer ones are rewritten, not cut
    if plan.get("style") in ("links", "glow"):   # glow draws the links cards (page/glow.js)
        for b in fulls:
            for where, txt, most in links_cells(b):
                t = str(txt or "").strip()
                if len(t) > most:
                    E(f"{b['type']}@{b['start']}: {where} \"{t}\" is {len(t)} characters; at most {most} fit its cell in the links look: rewrite it shorter (it is never cut)")
        # a screen of words only reads as a slide (Lera 12.12: "avoid such text screens", the compare of two columns of
        # phrases): a compare shows its two sides by their logos or numbers, and at most one other card is words alone.
        # A quote or an article stays: it is the source's own words, lit as they are said (Lera: "as a quote it's fine")
        wordy = [b for b in fulls if b["type"] in ("compare", "list", "checklist", "cards", "beforeafter", "flow")
                 and "logo" not in json.dumps(b) and not re.search(r"\d", " ".join(str(x[1] or "") for x in links_cells(b)))]
        for b in wordy:
            if b["type"] == "compare":
                E(f"compare@{b['start']}: two columns of words only, a text slide in the links look: show the two sides by their logos (`logo`) or their numbers, or make it a `beforeafter`/`swap` of two logos, a `meter`, a `live` scene")
        rest = [b for b in wordy if b["type"] != "compare"]
        # glow (Nerd 15.12: "fewer text inserts; quotes from articles and posts don't count"): no card of words alone
        # at all, and a `big` is a number or a brand, never a word set huge; a quote, an article, a post stay
        if plan.get("style") == "glow":
            for b in rest: E(f"{b['type']}@{b['start']}: a card of words only; the glow look has none (Nerd 15.12: fewer text inserts): show it with logos, a number, the real page or post, a `live` scene, or leave it on the presenter")
            for b in fulls:
                # Nerd 16.12: "this screen says nothing; take the phrase apart" - a number is a live scene drawn for its
                # sentence (what is counted, of what, whose), never the template number card
                if b["type"] in ("big", "stat") and b.get("value") is not None:
                    E(f"{b['type']}@{b['start']}: a template number card; in glow a number is a `live` scene built for its sentence - take the phrase apart (what is counted, of what, whose: the named things with their logos, years, sources) and draw that, the number landing on them (Nerd 16.12)")
                if b["type"] == "big" and b.get("value") is None and not (b.get("kicker") or {}).get("logo") and not b.get("lottie"):
                    E(f"big@{b['start']}: a word set huge (\"{b.get('text', '')}\") is a text insert; in the glow look a `big` is a number (`value`): show the word's thing instead, or leave it on the presenter")
            rest = []
        if len(rest) > 1:
            E(f"{', '.join(b['type'] + '@' + str(b['start']) for b in rest)}: {len(rest)} cards of words only; at most one in the links look: give the others logos, numbers or a picture (a `logos`, `meter`, `stat`, `live` card)")
    # glow (Nerd 15.12, references/style-glow.md): a `say` / `punch` is planned as in clean (its rhythm) but drawn as the
    # full-frame presenter with the one-word captions (glow.js); a tree holds 5
    # nodes; a head is two short lines (it types in word by word)
    if plan.get("style") == "glow":
        def _w(x): return {w for w in re.findall(r"[a-z0-9']+", str(x).lower()) if len(w) > 2}
        for b in fulls:
            hw = _w(str(b.get("head") or "").replace("*", ""))
            texts = [b.get("label"), b.get("unit"), b.get("text")] + [x.get("text") if isinstance(x, dict) else x for x in (b.get("tags") or [])]
            if b.get("result"): texts.append(b["result"].get("text"))
            for tx in texts:
                ww = _w(tx)
                if ww and hw and ww <= hw: E(f"{b['type']}@{b['start']}: \"{tx}\" only repeats the head (Lera 15.12: the same words in the captions, the head and the card); the card shows something the head does not say")
            pass
        # no toast plates (Lera 15.12: "the red plate is better gone")
        for b in fulls:
            if b.get("toast"): E(f"{b['type']}@{b['start']}: a `toast` plate; the glow look has none (Lera 15.12) - put the fact on the card itself")
        # a number says what it counts (Lera 15.12: "46% months later" - 46% of whom, doing what?): a big / stat card's
        # unit and label together hold at least three words
        for b in fulls:
            if b["type"] in ("big", "stat") and b.get("value") is not None:
                ws = re.findall(r"[A-Za-z][A-Za-z'-]*", " ".join(str(b.get(k) or "") for k in ("unit", "label")))
                if len(ws) < 3: E(f"{b['type']}@{b['start']}: {b.get('value')} with \"{' '.join(ws)}\": say what it counts (\"still used coding agents\", \"more projects started\"), at least three words")
        # slop (Lera 15.12, 4: a seller scene of word tiles, "sells / publishes" plates and a blank page): a glow live scene
        # shows something real - a brand's logo (`logos`) or a number from the story (a digit in its brief)
        for b in fulls:
            if b["type"] == "live" and not b.get("logos") and not re.search(r"\d", str(b.get("brief") or "")):
                E(f"live@{b['start']}: no real logo and no number - tiles, plates and arrows of words read as slop (Lera 15.12): show the real page or post, the brand's logo, a number from the story, or leave it on the presenter")
        # a real source found but not shown, while scenes are drawn (Lera 15.12, 4: real material first)
        arts = work / "articles"
        drawn = sum(1 for b in fulls if b["type"] == "live")
        if arts.is_dir() and drawn:
            used = " ".join(json.dumps(b) for b in fulls)
            idle = sorted(d.name for d in arts.iterdir() if d.is_dir() and (d / "quote.png").exists() and d.name not in used)
            if idle and len([b for b in fulls if b["type"] in ("article", "tweet")]) < 2:
                Wn(f"{len(idle)} found source page(s) not shown ({', '.join(idle[:4])}) while {drawn} scene(s) are drawn: a real page beats a drawing (Lera 15.12) - use the ones that say something new")
        # the marked line says what she says (Lera 15.12, 5: "what's marked in yellow doesn't fit"): its words meet the
        # speech of the beat, or the headline is the point (`focus: "head"`, no quote)
        stem = lambda s: {w[:5] for w in re.findall(r"[a-z0-9%]+", str(s).lower()) if len(w) >= 4 and w not in ("that", "this", "with", "from", "they", "their", "more", "than", "have", "been", "what")}
        for b in fulls:
            if b["type"] == "article" and b.get("focus") != "head" and b.get("mark") and words:
                said = " ".join(str(w.get("w", w.get("word", ""))) for w in words if b["start"] - 0.5 <= float(w.get("s", w.get("start", -1))) <= b["end"])
                if said and not stem(b["mark"]) & stem(said):
                    E(f"article@{b['start']}: the marked line \"{b['mark']}\" shares no word with what she says here - mark the line that says it, or show the headline (focus: \"head\") when it is the point (Lera 15.12)")
        # a scene shown twice (Nerd 15.12: "the last screen repeats"): no two live scenes with the same code
        seen = {}
        for b in fulls:
            if b["type"] == "live" and b.get("code"):
                key = re.sub(r"\s+", "", str(b["code"]))
                if key in seen: E(f"live@{b['start']}: the same scene as live@{seen[key]}; a scene is never shown twice - draw the new idea")
                else: seen[key] = b["start"]
        # the same logos again and again (Lera 15.12: "nearly the whole video shows these 3 logos"): one set of brands on
        # at most two cards (a live scene's `logos` count)
        sets = {}
        for b in fulls:
            names = set()
            for key in ("items", "nodes", "steps", "logos"):
                for x in b.get(key) or []:
                    if isinstance(x, dict) and (x.get("logo") or b["type"] in ("logos", "live")) and x.get("text"): names.add(str(x.get("logo") or x["text"]).lower())
            if len(names) >= 2: sets.setdefault(frozenset(names), []).append(f"{b['type']}@{b['start']}")
        for names, where in sets.items():
            if len(where) > 2: E(f"the same logos ({', '.join(sorted(names))}) on {len(where)} cards ({', '.join(where)}); at most two (Lera 15.12): show them once, then what they do")
        for b in fulls:
            if b["type"] in ("apps", "mindmap") and len(b.get("nodes") or []) > 5: E(f"{b['type']}@{b['start']}: {len(b['nodes'])} nodes; the glow tree hangs at most 5 under its centre")
            for i, ln in enumerate(str(b.get("head") or "").replace("*", "").split("|")):
                if len(ln.strip()) > 34: E(f"{b['type']}@{b['start']}: head line {i + 1} \"{ln.strip()}\" is {len(ln.strip())} characters; at most 34 in the glow look (it types in word by word): say it shorter")
    lives = sum(1 for b in beats if b.get("type") == "live" or b.get("was_live"))   # a scene that failed its stills and became its fallback card still counts (abc r6 11.12)
    if lera and len(fulls) >= 3:
        avg = sum(b["end"] - b["start"] for b in fulls) / len(fulls)
        if not 2.5 <= avg <= 5.5: E(f"cards are up {avg:.1f} s on average; Lera's pace is ~4 s (2-7 s each): {'merge' if avg < 2.5 else 'split'} them, a new card when the sentence moves to a new thing")
        for b in fulls:
            L = b["end"] - b["start"]
            # a post stays up while it is talked about, read at a line a second (Lera 12.12: "ideally the tweet holds till
            # ~0:13"): up to 13 s; an article 9 s, any other card 7 s
            most = {"tweet": 13.5, "article": 9.5}.get(b["type"], 7.5)
            if L > most: E(f"{b['type']}@{b['start']}: up {L:.1f} s; at most ~7 s a card (an article 9 s, a post 13 s): split it or cut to a `say`")
        # the video opens on its real source when one was found (Nerd 11.12: the article opening 303 at night read
        # stronger than a big "hacked" tile), and the source comes up on the words that bring it in (Lera 12.12: the post
        # came at 2.9 s, before "Last night" at 5.4): the first card by 3 s, the post or the article the first or the
        # second card, so a hook card may come before it
        src = [b for b in fulls if b["type"] in ("tweet", "article")]
        if fulls[0]["start"] > 3.0:
            E(f"the first card comes at {fulls[0]['start']:.1f} s: the first card comes right after the first sentence, by 3 s")
        if src and src[0] not in fulls[:2] and src[0]["start"] <= 15:
            E(f"{src[0]['type']}@{src[0]['start']}: the video opens on its real source - make that {src[0]['type']} the first or the second card, on the words that bring it in, not after a `{fulls[1]['type'] if len(fulls) > 1 else fulls[0]['type']}`")
        elif src and src[0] is not fulls[0] and fulls[0]["type"] == "big" and fulls[0].get("kicker") and src[0]["start"] - fulls[0]["start"] > 6:
            Wn(f"a `big` hook card opens the video though a {src[0]['type']} was found (@{src[0]['start']}): bring the source in sooner, on the words that bring it in")
        if (dur or 0) >= 30 and len(says) < 2: E(f"{len(says)} `say` beat(s): give 3-4 short punchy sentences their `say` between two cards (one every ~10 s)")
        need = 2 if len(fulls) >= 4 else 1   # Nerd 11.12: "живых сцен хочется побольше, от двух в видео"
        # glow (Lera 15.12, 4: "the scenes look like slop"): drawn tiles + plates + arrows read as filler, so at most three
        # live scenes, the real pages, posts, logos and numbers carry the rest
        # Nerd 16.12: numbers are live scenes now (no template number cards in glow), so up to six; each still shows
        # something real (a logo or a number, below)
        most = 6 if plan.get("style") == "glow" else 4
        if lives > most: E(f"{lives} live scenes: at most {most}, each for an idea that truly moves")
        if lives < need and len(fulls) >= 3: E(f"{lives} live scene(s): give {need} of the ideas that move (a process that runs, a thing that fills up, breaks, races; one by one vs all at once) a `live` card written for this video, with its brief and fallback (Nerd 11.12: at least two)")
        # the card fits its words (Nerd 11.12: "визуализации должны по контексту подходить"): something on it is said
        # around it - a name, a number, a word of the sentence - checked in code, not only asked
        stem = lambda w: re.sub(r"[^a-z0-9]", "", w.lower())[:5]
        for b in fulls:
            if b["type"] in ("tweet", "article", "quote", "live", "logos", "browser", "chat", "code", "notify"):
                continue
            shown = {stem(w) for txt in card_texts(b) for w in re.findall(r"[A-Za-z0-9][\w'.%-]*", txt)
                     if len(w) >= 4 or w[:1].isdigit()} - {"", "with", "that", "this", "from", "your", "they", "have", "what"}
            near = {stem(w["w"]) for w in words if b["start"] - 2 <= w["s"] <= b["end"] + 1.5}
            if shown and not shown & near:   # a warning, not an error (Nerd 11.12: it pushed the cards to repeat the words)
                Wn(f"{b['type']}@{b['start']}: nothing on it is said around it ({', '.join(sorted(shown)[:6])}...): a card shows the words of its sentence (their names, numbers, the thing itself), not a loose idea")
        texty = [b for b in fulls if b["type"] in TEXTY]
        # Nerd 10.12: "why do we use only text visualisations?"; Lera 12.12: "graphic visualisations, not text": a third,
        # then (job 412, "снова куча текста": a compare, a roadmap of words and a before/after of labels) two at most
        if len(fulls) >= 3 and len(texty) > min(2, len(fulls) / 3):
            E(f"{len(texty)} of {len(fulls)} cards are rows of text ({', '.join(b['type'] + '@' + str(b['start']) for b in texty)}): at most two in a video; show products as their interfaces (chat, code, browser, notify, apps, logos), real sources, real numbers, live scenes, or leave the idea on the presenter (no card)")
        # the same page twice says nothing new; a page is there while it is talked about, not as wallpaper (job 412:
        # gitlab.com's home page stood 6 s at the start and came back at 24 s, Lera: "бессмысленный")
        seen_pages = {}
        for b in fulls:
            if b["type"] != "browser" or not b.get("url"):
                continue
            u = re.sub(r"^https?://(www\.)?", "", str(b["url"])).rstrip("/")
            if u in seen_pages:
                E(f"browser@{b['start']}: the same page as browser@{seen_pages[u]} ({u}): show it once, or another picture here, or no card")
            seen_pages.setdefault(u, b["start"])
            if b.get("end", 0) - b.get("start", 0) > 4.5 and not (b.get("scroll") or b.get("clicks") or b.get("steps")):
                E(f"browser@{b['start']}: a still page for {b['end'] - b['start']:.1f} s: 4.5 s at most (cut it short, the presenter carries the rest)")
        for b in fulls:   # Lera 12.12: pictures, not words
            if lera and b["type"] == "flow":   # a chain of her phrases is words; a diagram of named things has their marks
                parts = [x for k in ("nodes", "steps", "items") for x in (b.get(k) or []) if isinstance(x, dict)]
                if sum(1 for x in parts if x.get("logo") or x.get("domain") or x.get("icon") or x.get("app")) < 2:
                    E(f"flow@{b['start']}: a chain of words (\"Labs: no name -> NYT\"): a flow joins 2+ named things with their logos; else a live scene, another picture or no card")
            if b["type"] in ("meter", "bars") and b.get("values") is False:
                E(f"{b['type']}@{b['start']}: bars with no real numbers (\"illustrative\") say nothing: real numbers, another picture, or no card")
            if b["type"] == "beforeafter" and not any((b.get(k) or {}).get(f) for k in ("before", "after") for f in ("value", "logo")):
                E(f"beforeafter@{b['start']}: two sentences, no value or logo: a change of wording is a `code` diff (del/add lines); else another picture or no card")
        for k in ("timer", "meter", "compare", "beforeafter", "table", "flow", "stat", "roadmap", "cards", "calendar", "donut",
                  "search", "poll", "checklist"):   # Nerd 10.12: "топчемся на одном месте"
            n = sum(1 for b in fulls if b["type"] == k)
            if n > 1: E(f"{n} `{k}` cards: one per video; give the other moment another kind of picture")
        plain_big = [b for b in fulls if b["type"] == "big" and not b.get("kicker")]
        if len(plain_big) > 1: E(f"{len(plain_big)} `big` number cards besides the hook: at most one")
        said = [re.sub(r"[^a-z0-9']", "", w["w"].lower()) for w in words]
        for b in fulls:
            if b["type"] == "quote":   # only words she says herself (a quote no article backs is shown as she says it)
                q = [x for x in (re.sub(r"[^a-z0-9']", "", w.lower()) for w in str(b.get("text") or "").split()) if x]
                near = {re.sub(r"[^a-z0-9']", "", w["w"].lower()) for w in words if b["start"] - 1.5 <= w["s"] <= b["end"] + 1.5}
                if not q or sum(x in near for x in q) < .85 * len(q): E(f"quote@{b['start']}: its `text` must be the presenter's own words as she says them there (copy them from the word list), with `speaker`")
                if not str(b.get("speaker") or "").strip(): E(f"quote@{b['start']}: say whose words they are (`speaker`)")
        glow = plan.get("style") == "glow"
        # glow draws a `say` / `punch` as the presenter full frame, so they are presenter time, not cards (Nerd 16.12:
        # "the dynamics we wanted are gone" - a worker plan hid 7.7 s of presenter behind two says)
        stacked = sorted([x for x in fulls if not (glow and x["type"] in ("say", "punch"))], key=lambda x: x["start"])
        for i, (x, y) in enumerate(zip(stacked, stacked[1:])):   # the presenter alone for long in the middle (v4: 8 s of lines in a row)
            # glow: something lands every second in the reference; her full frame up to 3 s, up to 5 s only before the
            # last card (Lera 15.12: the question's card waits for the question)
            most = (5.0 if i == len(stacked) - 2 else 3.0) if glow else 2.6
            if y["start"] - x["end"] > most: E(f"{y['start'] - x['end']:.1f} s on the presenter between {x['type']}@{x['start']} and {y['type']}@{y['start']}: at most ~{f'{most:.0f} s in the glow look (a say is her full frame there)' if glow else '2 s (one `say`)'}; give the rest a card")
        if glow and dur:
            # the dynamics (Nerd 16.12): cards hold most of the film, and a card that stays up gets something new about
            # every 1.5 s - a new head, an item on its word, a post, the page's mark - or, for a live scene, several moments
            # timed on her words
            card_time = sum(x["end"] - x["start"] for x in stacked)
            if card_time < 0.65 * dur: E(f"cards hold {card_time:.0f} s of {dur:.0f} s ({card_time / dur:.0%}): in glow at least 65% - something lands every second in the reference; give the presenter-only stretches their cards (a live scene for the idea, the real page, the logos)")
            for x in stacked:
                life = x["end"] - x["start"]
                if life < 3.2 or x["type"] in ("article", "tweet", "browser"): continue   # a page scrolls, its beam and mark land
                if x["type"] == "live":
                    # at plan time a live scene has only its brief (its code is written later, 16.12 worker run: every
                    # scene was rejected for 0 moments and the plan failed): count the brief's timed moments then
                    code = str(x.get("code") or "")
                    if code:
                        n = len(re.findall(r"A\.word\(", code)) + len(set(re.findall(r"A\.(?:pop|prog|spring|type)\(\s*(?:t\s*,\s*)?([0-9.]+)", code)))
                    else:
                        brief = str(x.get("brief") or "")
                        n = max(len(re.findall(r"A\.word\(", brief)), len(re.findall(r"\bat \d+(?:\.\d+)?\b", brief)), len(re.findall(r"\bon \W?[\"'\u201c]", brief)))
                else:
                    n = len(x.get("heads") or []) + sum(1 for k in ("items", "nodes", "tags", "posts", "steps") for it in (x.get(k) or []) if isinstance(it, dict) and it.get("at") is not None) + (1 if x.get("count_at") or x.get("label_at") else 0)
                need = int(life / 1.5)
                if n < need: E(f"{x['type']}@{x['start']}: {life:.1f} s up with {n} timed moment(s) - give it about one every 1.5 s ({need}): items on their words, a second head, a mark; in a live scene moments timed with A.word() (Nerd 16.12: the dynamics)")
        for b in fulls:
            # effects only by the words (Nerd 10.12: a cracked tile over "slower" made no sense): the word that calls for it
            fx = [k for k in ("crack", "stamp", "strike") if b.get(k)] + (["struck before-row"] if b["type"] == "beforeafter" and b.get("strike", True) and b.get("cue_word") is not None else [])
            if fx:
                cw = re.sub(r"[^a-z0-9']", "", str(b.get("cue_word") or "").lower())
                near = {re.sub(r"[^a-z0-9']", "", w["w"].lower()) for w in words if b["start"] - .5 <= w["s"] <= b["end"] + .5}
                if not cw or not any(cw[:5] and x.startswith(cw[:5]) for x in near):
                    E(f"{b['type']}@{b['start']}: {', '.join(fx)} needs `cue_word`, a word said there that calls for it (\"cracked\", \"disputed\", \"replaced\"); without one, drop the effect")
            v = b.get("value")
            if b["type"] == "big" and isinstance(v, (int, float)) and v == int(v) and 1900 <= v <= 2100 and not str(b.get("unit") or b.get("suffix") or "").strip():
                E(f"big@{b['start']}: {int(v)} is a year, not a measure (it reads \"2,012\"); a year goes on a row's note, a `calendar` or a `beforeafter` label")
            if b["type"] == "big" and re.search(r"\bago\b", f"{b.get('unit', '')} {b.get('suffix', '')} {b.get('label', '')}".lower()):
                E(f"big@{b['start']}: \"{b.get('value')} {b.get('unit', '')}\" is a date, not a measure; big shows a count or a size (pages, people, %, $) - a date goes on a row's note")
            if b["type"] == "big" and not b.get("kicker") and not isinstance(b.get("value"), (int, float)):
                E(f"big@{b['start']}: Lera's big card is a number (`value` with its `unit`: \"500+ pages\") said in the words or in a found article; with no number use another card")
            # taste (references/taste.md, Nerd's pairs 11.12): a crack breaks the hook word instead of setting it big; a
            # name or a title set as a quote with a marker over all of it reads as a label, not a quote
            if b.get("crack"): E(f"{b['type']}@{b['start']}: no `crack` in Lera's look (Nerd 11.12): set the word whole and big, the label on the lime band")
            if b["type"] == "quote" and len(str(b.get("text") or "").split()) < 5:
                E(f"quote@{b['start']}: \"{b.get('text')}\" is a name or a label, not a quote (5+ words, a sentence someone says); a short phrase goes on a `big` tile with its `kicker` (\"index.md even says\")")
            if b["type"] == "quote" and b.get("mark") and len(str(b["mark"]).split()) >= max(3, len(str(b.get("text") or "").split()) - 1):
                E(f"quote@{b['start']}: the marker covers the whole line; mark the 2-5 key words inside it")
            if b["type"] == "list" and len(b.get("items") or []) < 3: E(f"list@{b['start']}: {len(b.get('items') or [])} row(s); a list is 3+ named things (else another card)")
            if b["type"] == "poll" and not b.get("source"): E(f"poll@{b['start']}: a poll shows real results: `source` (who ran it, where) from her words or a found page; with no real poll use another card")
            if b["type"] == "poll" and len(b.get("options") or []) < 2: E(f"poll@{b['start']}: 2+ options")
            if b["type"] == "poll" and not any(isinstance(o, dict) and isinstance(o.get("value"), (int, float)) and o["value"] > 0 for o in b.get("options") or []): E(f"poll@{b['start']}: a poll shows its real results: no numbers, no poll (a made-up 'your vote' poll is an empty screen)")
            if b["type"] == "checklist" and len(b.get("items") or []) < 3: E(f"checklist@{b['start']}: {len(b.get('items') or [])} row(s); a checklist is 3+ things")
            if b["type"] not in LERA_TYPES: E(f"{b['type']}@{b['start']}: not a card of Lera's look; use one of {', '.join(sorted(LERA_TYPES))}")
    elif len(fulls) >= 4 and (dur or 0) >= 35 and lives < 2:   # live scenes (Nerd 08.12): new elements for each video
        E(f"{lives} live scene(s): give 2-3 of the ideas that move (a process, filling up, one by one...) a `live` card with its brief and fallback")
    for b in beats:   # a post's words on the marker are the post's own (mark_posts.py drops the rest)
        for p in (b.get("posts") or [b]) if b.get("type") == "tweet" else []:
            if p.get("mark") and " ".join(str(p["mark"]).lower().split()) not in " ".join(str(p.get("text") or "").lower().split()):
                E(f"tweet@{b['start']}: `mark` '{p['mark']}' is not in the post's text: copy 3-8 of its words exactly")
    kinds = [b.get("kind", "rip") for b in beats if b.get("type") == "sticker"]
    # the creator look wants many stickers (Nerd 07.12: "a lot of them"): one at least every ~10 s of the video
    if plan.get("style") == "creator" and dur and len(kinds) < max(3, round(dur / 10)):
        E(f"only {len(kinds)} stickers in {dur:.0f} s: the creator look needs at least {max(3, round(dur / 10))} (marks, emoji, rip, stamp on the presenter moments)")
    for x, y in zip(kinds, kinds[1:]):
        if x == y: Wn(f"two '{x}' stickers in a row: vary the stickers"); break
    from collections import Counter
    most = max(2, round((dur or 60) / 25))
    for kind, n in Counter(b["type"] for b in fulls if b["type"] not in ("tweet", "article", "photo", "video", "image", "live")).items():
        if n > most: E(f"{kind} is used {n} times (at most {most} in {dur:.0f} s): vary the cards")
    if len(fulls) >= 4 and len({b["type"] for b in fulls}) < min(5, len(fulls) - 1):
        Wn(f"only {len({b['type'] for b in fulls})} kinds of card in {len(fulls)} cards: vary them")
    for x, y in zip(fulls, fulls[1:]):
        if y["start"] < x["end"] - .01: E(f"full-screen beats overlap: {x['type']}@{x['start']} and {y['type']}@{y['start']}")
        elif 0.05 < y["start"] - x["end"] < 1.6 and not any(o.get("type") in ("words", "punch", "say", "tiles", "lockup", "sticker", "inset") and o["end"] > x["end"] + .1 and o["start"] < y["start"] - .3 for o in beats): Wn(f"presenter for only {y['start'] - x['end']:.1f} s between {x['type']}@{x['start']} and {y['type']}@{y['start']}: the engine joins the two cards")
    stacked = plan.get("stack") is not False   # 9:16 stack: the presenter stays in a window under the cards
    chain = fulls[:1]
    for y in ([] if stacked else fulls[1:] + [None]):
        if y and y["start"] - chain[-1]["end"] < 1.6: chain.append(y); continue
        if chain and chain[-1]["end"] - chain[0]["start"] > 14: Wn(f"{chain[-1]['end'] - chain[0]['start']:.0f} s of cards without the presenter from {chain[0]['start']:.0f} s: give the viewer the face back")
        chain = [y] if y else []
    for o in (b for b in beats if b.get("type") in OVER and b.get("type") != "subscribe"):
        for f in fulls:
            if o["start"] < f["end"] - .05 and f["start"] < o["end"] - .05: Wn(f"{o['type']}@{o['start']} is hidden under {f['type']}@{f['start']}")

    talk = sorted(plan.get("talk", []), key=lambda k: k["t"])
    for x, y in zip(talk, talk[1:]):
        if abs(x.get("zoom", 1) - y.get("zoom", 1)) < .08: Wn(f"talk {x['t']} -> {y['t']}: zoom {x.get('zoom', 1)} -> {y.get('zoom', 1)} differs too little (reads as a jump)")
    starts = [w["s"] for w in words]
    for k in talk:
        if k.get("zoom", 1) > 1.24: Wn(f"talk {k['t']}: zoom {k['zoom']} is a tight face crop: the engine caps it at 1.24")
        inside = [w for w in words if w["s"] + .06 < k["t"] < w["e"] - .06]
        if inside: Wn(f"talk cut at {k['t']} falls inside the word '{inside[0]['w']}' ({inside[0]['s']}-{inside[0]['e']})")

    # how long the screen stays the same
    events = sorted({0.0, dur} | {k["t"] for k in talk} | {b["start"] for b in beats} | {b["end"] for b in beats if b.get("type") in FULL}
                    | {it["at"] for b in beats for it in (b.get("items") or []) if it.get("at") is not None})
    gaps = [(b - a, a) for a, b in zip(events, events[1:]) if b > a]
    long = [(g, a) for g, a in gaps if g > 6.5]
    for g, a in long: Wn(f"{g:.1f} s without any change from {a:.1f} s")
    for m in errs: print("ERROR", m)
    for m in warns: print("WARN ", m)
    n_full = len(fulls)
    print(f"{len(events) - 2} changes in {dur:.0f} s (one every {dur / max(1, len(events) - 1):.1f} s), "
          f"{n_full} full-screen beats (one every {dur / max(1, n_full):.0f} s), {len(talk)} framings")
    sys.exit(1 if errs else 0)


if __name__ == "__main__":
    main()
