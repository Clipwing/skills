#!/usr/bin/env python3
"""The key words of a real post on the marker (Lera 09.12: in her video the important words of posts and articles are
highlighted as they are said). For every tweet card (and each of its `posts`) with a `mark` - words copied from the
post's own text - X's embed is shot again with those words on the lime marker (shoot_post.mjs --mark); the card fades
to that shot at `mark_at`. A mark that is not in the post is dropped: nothing is highlighted that the post doesn't say.

    python scripts/mark_posts.py work/edit.json --work work
"""
import argparse, json, re, shutil, subprocess, sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
norm = lambda s: re.sub(r"\s+", " ", str(s).replace("’", "'").replace("‘", "'").replace("“", '"').replace("”", '"')).strip().lower()


def main():
    ap = argparse.ArgumentParser(); ap.add_argument("plan"); ap.add_argument("--work", required=True)
    a = ap.parse_args()
    plan_path, work = Path(a.plan), Path(a.work)
    plan = json.loads(plan_path.read_text(encoding="utf-8"))
    node, done, dropped = shutil.which("node"), 0, 0
    for b in plan.get("beats", []):
        if b.get("type") != "tweet":
            continue
        for p in (b.get("posts") or [b]):
            mark = str(p.get("mark") or "").strip()
            if not mark:
                continue
            if not p.get("shot") or not p.get("url") or norm(mark) not in norm(p.get("text") or ""):
                print(f"[mark] {p.get('url')}: '{mark}' is not in the post's text, no marker", file=sys.stderr)
                p.pop("mark", None); dropped += 1; continue
            out = work / p["shot"]
            width = "470" if b.get("screen") else "360"
            r = subprocess.run([node or "node", str(HERE / "shoot_post.mjs"), p["url"], str(out), "--width", width, "--mark", mark],
                               capture_output=True, text=True, timeout=180) if node else None
            mo = out.with_name(out.stem + "-mark.png")
            if r and r.returncode == 0 and mo.is_file():
                p["shot_mark"] = str(mo.relative_to(work)); done += 1
                if p.get("mark_at") is None:
                    p["mark_at"] = round((p.get("at") or b["start"]) + 1.5, 2)
            else:
                print(f"[mark] {p['url']}: no marked shot ({(r.stderr if r else 'no node')[-200:]})", file=sys.stderr); dropped += 1
    plan_path.write_text(json.dumps(plan, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"[mark] {done} post(s) marked, {dropped} not")


if __name__ == "__main__":
    main()
