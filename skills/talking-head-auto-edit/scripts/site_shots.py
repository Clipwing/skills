#!/usr/bin/env python3
"""The real sites of the products a video names, for its browser cards (Nerd 10.12: interfaces, not drawn pages). For
every `browser` beat with a `url` and no `shot`, the site's first screen is shot on this machine (shoot_site.mjs) into
work/sites/<host>.png and set as its `shot`; a site that can't be shown keeps the drawn page.

    python scripts/site_shots.py work/edit.json --work work
"""
import argparse, json, re, shutil, subprocess, sys
from pathlib import Path

HERE = Path(__file__).resolve().parent


def main():
    ap = argparse.ArgumentParser(); ap.add_argument("plan"); ap.add_argument("--work", required=True)
    a = ap.parse_args()
    plan_path, work = Path(a.plan), Path(a.work)
    plan = json.loads(plan_path.read_text(encoding="utf-8"))
    node, got, miss = shutil.which("node"), 0, 0
    for b in plan.get("beats", []):
        if b.get("type") != "browser" or not b.get("url") or b.get("shot"):
            continue
        host = re.sub(r"^https?://", "", str(b["url"])).split("/")[0].removeprefix("www.")
        out = work / "sites" / f"{re.sub(r'[^a-z0-9.-]', '_', host.lower())}.png"
        if not out.is_file() and node:
            r = subprocess.run([node, str(HERE / "shoot_site.mjs"), str(b["url"]), str(out)], capture_output=True, text=True, timeout=150)
            if r.returncode != 0:
                print(f"[site] {b['url']}: {(r.stderr or '').strip()[-200:]}", file=sys.stderr)
        if out.is_file():
            b["shot"] = str(out.relative_to(work)); got += 1
        else:
            miss += 1
    plan_path.write_text(json.dumps(plan, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"[site] {got} site(s) shot, {miss} drawn")


if __name__ == "__main__":
    main()
