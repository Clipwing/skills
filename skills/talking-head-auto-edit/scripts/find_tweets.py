#!/usr/bin/env python3
"""Find real posts on X for `tweet` cards, so a card never shows words a real account did not post.

    python scripts/find_tweets.py --moments work/moments.json      # before pick_visuals.py: tweet candidates
    python scripts/find_tweets.py --plan work/edit.json             # tweet beats with `find` or a bare `url`
    python scripts/find_tweets.py --plan work/edit.json --credits   # "Posts shown" lines into work/credits.txt

What to look for is written by the planner on the candidate (moments) or the beat (plan):

    "find": {"query": "Anthropic Claude agents slow", "from": ["AnthropicAI", "alexalbert__"], "about": "agents
             take minutes on a task", "since": "2026-06-01"}

Search, in order of what is available (keys come from the environment, never from the plan):
  1. X API v2 recent search (`X_BEARER_TOKEN`): `from:` handles and the query, last 7 days, newest first.
  2. Web search through OpenRouter (`OPENROUTER_API_KEY`, or the content factory's server proxy with
     CF_SERVICES_URL / CF_SERVICES_TOKEN; model `TWEET_SEARCH_MODEL`, default `google/gemini-3-flash-preview` (Gemini 3 Flash: current, fast, cheap), `web` plugin).
  3. When those found nothing: the Claude Code CLI with WebSearch (a worker's own sign-in; TWEET_SEARCH_CLAUDE=off
     turns it off). Every search only proposes x.com status links; it never supplies the text.
Every proposed link is then *verified* with X's public oEmbed (publish.twitter.com, no key): author, handle, text and
date come from there and nowhere else. A link that does not resolve is dropped. The user's own links (`url` on a beat)
go through the same check.

The card shows the post itself: X's own embed of it, screenshotted (scripts/shoot_post.mjs, work/tweets/<id>/post.png),
never a post redrawn by us; a post X won't draw gets no card.

Candidates land in work/tweets/<key>/candidates.json (key: the moment's start, or the beat's index). With --pick
(default) the first verified post that fits the card (<= 280 characters after links are stripped), those by a `from`
account first, is written into the beat / the tweet candidate as author, handle, text, date, url. In --moments mode a
tweet candidate with no verified post is removed, so pick_visuals.py chooses another card for the idea.
"""
import argparse, html, json, os, re, shutil, subprocess, sys, time, urllib.parse, urllib.request
from pathlib import Path

UA = {"User-Agent": "talking-head-auto-edit/1.0 (video editing skill)"}
STATUS = re.compile(r"https?://(?:www\.|mobile\.)?(?:x|twitter)\.com/([A-Za-z0-9_]{1,15})/status(?:es)?/(\d{5,25})")
MAX_CHARS = 280


def http_json(url, data=None, headers=None, tries=2, timeout=40):
    body = json.dumps(data).encode() if data is not None else None
    hdr = {**UA, **({"Content-Type": "application/json"} if body else {}), **(headers or {})}
    for k in range(tries):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, data=body, headers=hdr), timeout=timeout) as r:
                return json.loads(r.read().decode())
        except urllib.error.HTTPError as e:
            if e.code in (400, 401, 403, 404): raise
            if k == tries - 1: raise
        except Exception:
            if k == tries - 1: raise
        time.sleep(2 * (k + 1))


# ------------------------------------------------------------------ search: proposes links only
def search_x_api(find, n):
    tok = os.environ.get("X_BEARER_TOKEN")
    if not tok: return []
    q = find.get("query", "")
    if find.get("from"): q = f"({' OR '.join('from:' + h.lstrip('@') for h in find['from'])}) {q}"
    q = f"{q} -is:retweet -is:reply".strip()
    url = "https://api.x.com/2/tweets/search/recent?" + urllib.parse.urlencode(
        {"query": q[:512], "max_results": max(10, min(100, n * 3)), "expansions": "author_id", "user.fields": "username"})
    try:
        r = http_json(url, headers={"Authorization": f"Bearer {tok}"})
    except Exception as e:
        print(f"[tweets] X API: {e}", file=sys.stderr); return []
    users = {u["id"]: u["username"] for u in (r.get("includes") or {}).get("users", [])}
    return [f"https://x.com/{users.get(t.get('author_id'), 'i')}/status/{t['id']}" for t in r.get("data") or []][:n * 2]


def search_prompt(find, n):
    who = f" Prefer posts by: {', '.join('@' + h.lstrip('@') for h in find['from'])}." if find.get("from") else ""
    since = f" Recent, around {find['since']} or later (a day or two either way)." if find.get("since") else ""
    return (f"Find up to {n} real posts on X (Twitter) about: {find.get('about') or find.get('query')}. "
            f"Search terms: {find.get('query', '')}.{who}{since} Only original posts by the person or company "
            "themselves, not news articles, not replies. Answer with the x.com status URLs you actually found, one per "
            "line, nothing else. Never make a URL up: if you find none, answer NONE.")


def search_claude(find, n):
    """The Claude Code CLI with its web search (a worker's own sign-in: no extra key). It only proposes links."""
    exe = os.environ.get("TWEET_SEARCH_CLAUDE") or shutil.which("claude")
    if not exe or os.environ.get("TWEET_SEARCH_CLAUDE") == "off": return []
    cmd = [exe, "-p", "--output-format", "json", "--model", os.environ.get("TWEET_SEARCH_CLAUDE_MODEL", "sonnet"),
           "--tools", "WebSearch,WebFetch", "--allowedTools", "WebSearch,WebFetch", "--strict-mcp-config", "--disable-slash-commands"]
    try:
        r = subprocess.run(cmd, input=search_prompt(find, n), capture_output=True, text=True, timeout=600)
    except (OSError, subprocess.TimeoutExpired) as e:
        print(f"[tweets] claude search: {e}", file=sys.stderr); return []
    out = r.stdout
    try: out = json.loads(out).get("result", "")
    except ValueError: pass
    if r.returncode != 0: print(f"[tweets] claude search exited {r.returncode}: {r.stderr[-300:]}", file=sys.stderr)
    return [m.group(0) for m in STATUS.finditer(out or "")]


def search_web(find, n):
    """Web search through OpenRouter: its own key, or the factory's server proxy (CF_SERVICES_URL / _TOKEN)."""
    key, url = os.environ.get("OPENROUTER_API_KEY"), "https://openrouter.ai/api/v1/chat/completions"
    if not key and os.environ.get("CF_SERVICES_URL") and os.environ.get("CF_SERVICES_TOKEN"):
        key, url = os.environ["CF_SERVICES_TOKEN"], os.environ["CF_SERVICES_URL"].rstrip("/") + "/openrouter/chat/completions"
    if not key: return []
    prompt = search_prompt(find, n)
    body = {"model": os.environ.get("TWEET_SEARCH_MODEL", "google/gemini-3-flash-preview"), "plugins": [{"id": "web", "max_results": 8}],
            "messages": [{"role": "user", "content": prompt}], "temperature": 0}
    try:
        r = http_json(url, body, {"Authorization": f"Bearer {key}"}, timeout=120)
    except Exception as e:
        print(f"[tweets] web search: {e}", file=sys.stderr); return []
    msg = (r.get("choices") or [{}])[0].get("message") or {}
    text = (msg.get("content") or "") + " " + " ".join(a.get("url_citation", {}).get("url", "") for a in msg.get("annotations") or [])
    return [m.group(0) for m in STATUS.finditer(text)]


# ------------------------------------------------------------------ verify: the only source of what the card shows
def verify(url):
    m = STATUS.search(url or "")
    if not m: return None
    canon = f"https://x.com/{m.group(1)}/status/{m.group(2)}"
    try:
        r = http_json("https://publish.twitter.com/oembed?" + urllib.parse.urlencode(
            {"url": canon, "omit_script": 1, "dnt": "true", "hide_thread": "true"}), tries=2)
    except Exception:
        return None
    h = r.get("html") or ""
    p = re.search(r"<p[^>]*>(.*?)</p>", h, re.S)
    if not p: return None
    body = re.sub(r"<br\s*/?>", "\n", p.group(1))
    body = re.sub(r"<a [^>]*>(pic\.(?:twitter|x)\.com/\S+|https?://t\.co/\S+)</a>", "", body)   # attached media / links
    body = html.unescape(re.sub(r"<[^>]+>", "", body)).strip()
    dates = re.findall(r"<a [^>]*>([A-Z][a-z]+ \d{1,2}, \d{4})</a>", h)
    handle = (r.get("author_url") or "").rstrip("/").rsplit("/", 1)[-1]
    if not body or not handle: return None
    return {"url": canon, "author": html.unescape(r.get("author_name") or handle), "handle": "@" + handle,
            "text": body, "date": dates[-1] if dates else "", "verified": "oembed"}


def shoot(tw, work, width=360):
    """The real post as a picture: X's own embed of it, screenshotted (scripts/shoot_post.mjs). The card shows this
    picture and nothing drawn by us; a post X won't draw (deleted, protected, no network) gets no card."""
    tid = tw["url"].rsplit("/", 1)[-1]
    out = Path(work) / "tweets" / tid / f"post{'' if width == 360 else '-' + str(width)}.png"
    node = shutil.which("node")
    if not node:
        print("[tweets] no node: the post can't be shot, no tweet card", file=sys.stderr); return None
    try:
        r = subprocess.run([node, str(Path(__file__).resolve().parent / "shoot_post.mjs"), tw["url"], str(out), "--width", str(width)],
                           capture_output=True, text=True, timeout=180)
    except (OSError, subprocess.TimeoutExpired) as e:
        print(f"[tweets] shot of {tw['url']} failed: {e}", file=sys.stderr); return None
    if r.returncode != 0 or not out.is_file():
        print(f"[tweets] X did not draw {tw['url']}: {(r.stderr or r.stdout)[-300:]}", file=sys.stderr); return None
    tw["shot"] = str(out.relative_to(Path(work)))
    return tw


def first_shot(good, work, width=360):
    for tw in good:
        if shoot(tw, work, width): return tw
    return None


def montage(good, work, n=3):
    """A pile of real posts ("Tech Twitter is talking"): up to n posts X draws, different accounts first."""
    out, seen = [], set()
    for second in (False, True):   # one post per account first, then the rest
        for tw in good:
            if len(out) >= n: return out
            h = tw["handle"].lower()
            if (h in seen) != second or any(o["url"] == tw["url"] for o in out): continue
            if shoot(tw, work, 470):
                out.append(card_fields(tw)); seen.add(h)
    return out


def fits(tw, find):
    return len(tw["text"]) <= MAX_CHARS and tw["text"].count("\n") <= 5


def ranked(cands, find):
    """The posts that fit a card, those by a `from` account first: `from` is the planner's guess of who said it (03.12:
    it guessed @xai, the post was @build's), so it orders the posts and never throws a confirmed one away."""
    want = {h.lstrip("@").lower() for h in find.get("from") or []}
    good = [t for t in cands if fits(t, find)]
    return sorted(good, key=lambda t: t["handle"].lstrip("@").lower() not in want)


def find_posts(find, out_dir, n=6):
    links = search_x_api(find, n) + search_web(find, n)
    if not links: links = search_claude(find, n)   # the last resort costs a CLI run: only when the others found nothing
    links = list(dict.fromkeys(links))
    seen, cands = set(), []
    for u in links:
        tw = verify(u)
        if tw and tw["url"] not in seen:
            seen.add(tw["url"]); cands.append(tw)
        if len(cands) >= n: break
    out_dir.mkdir(parents=True, exist_ok=True)
    (out_dir / "candidates.json").write_text(json.dumps({"find": find, "proposed": links, "verified": cands}, ensure_ascii=False, indent=1))
    return cands


CARD = ("author", "handle", "text", "date", "url", "verified", "shot")


def card_fields(tw):
    return {k: tw[k] for k in CARD if tw.get(k) is not None}


# ------------------------------------------------------------------ modes
def run_moments(path, work, pick):
    moments = json.loads(path.read_text())
    for m in moments:
        for c in list(m.get("candidates") or []):
            if c.get("type") != "tweet": continue
            if c.get("url") and not c.get("find"):
                tw = verify(c["url"]); cands = [tw] if tw else []
            elif c.get("find"):
                cands = find_posts(c["find"], work / "tweets" / f"m{m.get('start', 0):07.2f}")
            else:
                cands = []
            good = ranked(cands, c.get("find") or {})
            f0 = c.get("find") or {}
            if not good and f0.get("about"):   # once more, wider: the idea itself and the accounts it names (09.12: the post
                # behind the whole story was found on one run and missed on the next)
                more = find_posts({"query": f0["about"], "about": f0["about"], "from": f0.get("from") or []}, work / "tweets" / f"m{m.get('start', 0):07.2f}-2")
                good = ranked(more, f0)
            if c.get("montage") and pick:   # 3+ real posts in a row, each on its own screen
                posts = montage(good, work, 3)
                if len(posts) >= 2:
                    c["posts"] = posts; c.update({k: posts[0][k] for k in posts[0]})
                    print(f"[tweets] {m.get('start')}: montage of {len(posts)} posts"); continue
                print(f"[tweets] {m.get('start')}: {len(posts)} posts for a montage, too few: one post instead")
            got = first_shot(good, work, 470 if c.get("screen") else 360) if pick else (good[0] if good else None)
            if pick and got:
                c.update(card_fields(got)); print(f"[tweets] {m.get('start')}: {got['handle']} {got['url']}")
            elif not got:
                m["candidates"].remove(c); print(f"[tweets] {m.get('start')}: no verified post, tweet candidate dropped")
    path.write_text(json.dumps(moments, ensure_ascii=False, indent=1))


def run_plan(path, work, pick, drop=False):
    plan = json.loads(path.read_text())
    for i, b in enumerate(plan.get("beats", [])):
        if b.get("type") != "tweet" or b.get("verified") or b.get("posts"): continue   # a pile is filled post by post by hand
        if b.get("url") and not b.get("find"):
            tw = verify(b["url"]); cands = [tw] if tw else []
        elif b.get("find"):
            cands = find_posts(b["find"], work / "tweets" / f"b{i:02d}")
        else:
            print(f"[tweets] beat {i}: no `find` and no `url`: a tweet card needs a real post (or drop the beat)"); continue
        good = ranked(cands, b.get("find") or {})
        got = first_shot(good, work) if pick else None
        if got:
            b.update(card_fields(got)); print(f"[tweets] beat {i}: {got['handle']} {got['url']}")
        else:
            print(f"[tweets] beat {i}: no verified post ({len(cands)} found, none fits): choose another card")
    if drop:   # an unattended run: a tweet card nobody could back goes; the presenter carries that moment
        keep = [b for b in plan.get("beats", []) if b.get("type") != "tweet" or (b.get("url") and b.get("verified") == "oembed" and b.get("shot"))]
        if len(keep) < len(plan.get("beats", [])): print(f"[tweets] dropped {len(plan['beats']) - len(keep)} tweet card(s) with no verified post")
        plan["beats"] = keep
    path.write_text(json.dumps(plan, ensure_ascii=False, indent=1))


def write_credits(path, work):
    plan = json.loads(path.read_text())
    lines = [f"- {b['author']} ({b['handle']}), {b.get('date') or 'post'}: {b['url']}" for b in plan.get("beats", [])
             if b.get("type") == "tweet" and b.get("url")]
    cred = work / "credits.txt"; old = cred.read_text() if cred.exists() else ""
    old = re.sub(r"\n?Posts shown:\n(?:- .*\n?)*", "", old)
    cred.write_text(old + (("\n" if old and not old.endswith("\n") else "") + "Posts shown:\n" + "\n".join(lines) + "\n" if lines else ""))
    print(f"[tweets] {len(lines)} post line(s) in {cred}")


def main():
    ap = argparse.ArgumentParser()
    g = ap.add_mutually_exclusive_group(required=True); g.add_argument("--moments"); g.add_argument("--plan")
    ap.add_argument("--work"); ap.add_argument("--credits", action="store_true")
    ap.add_argument("--no-pick", action="store_true", help="only write candidates; choose by hand")
    ap.add_argument("--drop", action="store_true", help="--plan: remove tweet beats with no verified post")
    a = ap.parse_args()
    path = Path(a.moments or a.plan); work = Path(a.work) if a.work else path.parent
    if not (os.environ.get("X_BEARER_TOKEN") or os.environ.get("OPENROUTER_API_KEY") or os.environ.get("CF_SERVICES_TOKEN") or shutil.which("claude")):
        print("[tweets] no X_BEARER_TOKEN, OPENROUTER_API_KEY, factory service token or claude CLI: only links already in the plan are checked", file=sys.stderr)
    if a.credits: return write_credits(path, work)
    if a.moments: run_moments(path, work, not a.no_pick)
    else: run_plan(path, work, not a.no_pick, a.drop)


if __name__ == "__main__":
    main()
