#!/usr/bin/env python3
"""Find the real article a line is about and shoot it: the headline and the quoted paragraph, highlighted.

    python scripts/find_articles.py --moments work/moments.json [--work work]

A moment's `article` candidate carries what to look for, written by the planner:

    {"type": "article", "find": {"query": "Anthropic delays next model Amodei laws", "about": "the delay and why",
     "said": "the presenter's words this card backs up"}}

The Claude Code CLI searches the web (a worker's own sign-in) and answers with the article's URL and one sentence
copied word for word from it. scripts/shoot_page.mjs then opens the page and shoots the headline and the paragraph
with that sentence highlighted; the sentence must be on the page as written, or the article is dropped. What lands on
the candidate (and goes on screen) is only that: the site's own headline and paragraph as pictures, the URL, the
site's name. An `article` candidate nothing could back is removed, so pick_visuals.py chooses another card.
"""
import argparse, json, os, re, shutil, subprocess, sys
from pathlib import Path

HERE = Path(__file__).resolve().parent


def ask_claude(find, n=3):
    exe = os.environ.get("TWEET_SEARCH_CLAUDE") or shutil.which("claude")
    if not exe or os.environ.get("TWEET_SEARCH_CLAUDE") == "off": return []
    prompt = (f"Find up to {n} real news articles or official posts (not on X) that report this: "
              f"{find.get('about') or find.get('query')}. Search terms: {find.get('query', '')}. "
              + (f"The video says: \"{find['said']}\". " if find.get("said") else "")
              + "Open each article and copy ONE sentence from its body, word for word, that backs this up (15-40 words). "
              "Answer only with JSON lines, one per article: {\"url\": \"...\", \"quote\": \"...\"}. Never make up a URL "
              "or a quote; if you find none, answer NONE.")
    cmd = [exe, "-p", "--output-format", "json", "--model", os.environ.get("TWEET_SEARCH_CLAUDE_MODEL", "sonnet"),
           "--tools", "WebSearch,WebFetch", "--allowedTools", "WebSearch,WebFetch", "--strict-mcp-config", "--disable-slash-commands"]
    try:
        r = subprocess.run(cmd, input=prompt, capture_output=True, text=True, timeout=900)
    except (OSError, subprocess.TimeoutExpired) as e:
        print(f"[articles] claude search: {e}", file=sys.stderr); return []
    out = r.stdout
    try: out = json.loads(out).get("result", "")
    except ValueError: pass
    found = []
    for line in (out or "").splitlines():
        line = line.strip().strip(",")
        if line.startswith("{"):
            try:
                d = json.loads(line)
                if re.match(r"https?://", d.get("url", "")) and len(d.get("quote", "")) >= 20 and "x.com/" not in d["url"] and "twitter.com/" not in d["url"]:
                    found.append(d)
            except ValueError:
                pass
    return found


def shoot(art, work, key):
    node = shutil.which("node")
    if not node: return None
    out = Path(work) / "articles" / key
    try:
        r = subprocess.run([node, str(HERE / "shoot_page.mjs"), art["url"], str(out), "--quote", art["quote"]],
                           capture_output=True, text=True, timeout=180)
    except (OSError, subprocess.TimeoutExpired) as e:
        print(f"[articles] {art['url']}: {e}", file=sys.stderr); return None
    if r.returncode != 0:
        print(f"[articles] not used: {art['url']} ({(r.stderr or '').strip()[-200:]})", file=sys.stderr); return None
    d = json.loads(r.stdout.strip().splitlines()[-1])
    rel = lambda p: str(Path(p).relative_to(Path(work))) if p else None
    return {"url": art["url"], "site": d.get("site"), "title": d.get("title"), "date": d.get("date") or "", "quote_text": d.get("quote_text") or art["quote"],
            "quote_img": rel(d["quote"]), "head_img": rel(d.get("head")), "verified": "page"}


def run_moments(path, work):
    moments = json.loads(path.read_text())
    for m in moments:
        for c in list(m.get("candidates") or []):
            if c.get("type") != "article": continue
            got, find = None, c.get("find") or {}
            arts = ask_claude(find)
            if not arts and find.get("about"):   # once more on the idea alone: a narrow query often finds nothing
                arts = ask_claude({"about": find["about"], "query": find["about"]})
            print(f"[articles] {m.get('start')}: the search found {len(arts)} page(s)")
            for i, art in enumerate(arts):
                got = shoot(art, work, f"m{m.get('start', 0):07.2f}-{i}")
                if got: break
            if got:
                c.update(got); print(f"[articles] {m.get('start')}: {got['site']} {got['url']}")
            else:
                m["candidates"].remove(c); print(f"[articles] {m.get('start')}: no article could be shot, candidate dropped")
    path.write_text(json.dumps(moments, ensure_ascii=False, indent=1))


def main():
    ap = argparse.ArgumentParser(); ap.add_argument("--moments", required=True); ap.add_argument("--work")
    a = ap.parse_args()
    path = Path(a.moments)
    run_moments(path, Path(a.work) if a.work else path.parent)


if __name__ == "__main__":
    main()
