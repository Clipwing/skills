#!/usr/bin/env python3
"""Real logos for the plan, from Google's open favicon service (no key): every app or brand a card names is looked up
by its domain and saved as a picture, so no logo is drawn by hand (Nerd 04.12: the GPT mark was not the real one, Slack
used to be drawn).

    python scripts/fetch_logos.py work/edit.json [--work work] [--size 256]

Names come from the plan's logo fields (`logo`, `app`, a logos/apps/tiles item's `text`, a flow step...). A name's
domain is the item's own `domain` when the planner gave one, else the table below. Each logo is saved to
work/logos/<domain>.png and listed in work/logos/index.json ({name: path}); the engine draws these pictures in place of
its built-in marks. Google answers with a small default globe for a domain it doesn't know: anything under 64 px is
not used. Then the engine shows the official vector glyph when Simple Icons has one, and otherwise the name alone: it
never draws a look-alike mark.
"""
import argparse, json, re, struct, sys, urllib.parse, urllib.request
from pathlib import Path

UA = {"User-Agent": "talking-head-auto-edit/1.0 (video editing skill)"}
DOMAINS = {
    "openai": "openai.com", "chatgpt": "chatgpt.com", "gpt": "openai.com", "chat gpt": "chatgpt.com", "claude": "claude.ai",
    "claude code": "claude.ai", "anthropic": "anthropic.com", "gemini": "gemini.google.com", "google gemini": "gemini.google.com",
    "grok": "grok.com", "xai": "x.ai", "x.ai": "x.ai", "cursor": "cursor.com", "grok build": "cursor.com", "spacex": "spacex.com",
    "x": "x.com", "twitter": "x.com", "x (twitter)": "x.com", "slack": "slack.com", "notion": "notion.so", "figma": "figma.com",
    "github": "github.com", "github copilot": "github.com", "copilot": "copilot.microsoft.com", "microsoft": "microsoft.com",
    "google": "google.com", "gmail": "mail.google.com", "google drive": "drive.google.com", "google docs": "docs.google.com",
    "google sheets": "sheets.google.com", "google calendar": "calendar.google.com", "youtube": "youtube.com", "instagram": "instagram.com",
    "tiktok": "tiktok.com", "facebook": "facebook.com", "linkedin": "linkedin.com", "reddit": "reddit.com", "discord": "discord.com",
    "telegram": "telegram.org", "whatsapp": "whatsapp.com", "zoom": "zoom.us", "teams": "teams.microsoft.com", "microsoft teams": "teams.microsoft.com",
    "outlook": "outlook.com", "excel": "microsoft.com", "word": "microsoft.com", "apple": "apple.com", "meta": "meta.com", "llama": "llama.com",
    "mistral": "mistral.ai", "deepseek": "deepseek.com", "perplexity": "perplexity.ai", "hugging face": "huggingface.co", "vercel": "vercel.com",
    "supabase": "supabase.com", "stripe": "stripe.com", "shopify": "shopify.com", "canva": "canva.com", "capcut": "capcut.com",
    "heygen": "heygen.com", "elevenlabs": "elevenlabs.io", "midjourney": "midjourney.com", "runway": "runwayml.com", "replit": "replit.com",
    "lovable": "lovable.dev", "windsurf": "windsurf.com", "codex": "openai.com", "devin": "devin.ai", "cloudflare": "cloudflare.com",
    "aws": "aws.amazon.com", "amazon": "amazon.com", "nvidia": "nvidia.com", "tesla": "tesla.com", "zapier": "zapier.com", "make": "make.com",
    "n8n": "n8n.io", "airtable": "airtable.com", "trello": "trello.com", "asana": "asana.com", "jira": "atlassian.com", "linear": "linear.app",
    "hubspot": "hubspot.com", "salesforce": "salesforce.com", "buffer": "buffer.com", "substack": "substack.com", "medium": "medium.com",
    "spotify": "spotify.com", "netflix": "netflix.com", "uber": "uber.com", "airbnb": "airbnb.com", "duolingo": "duolingo.com",
}
FIELDS_LIST = {"logos": "items", "apps": "nodes", "tiles": "items", "flow": "steps", "notify": "items", "calendar": "marks", "cards": "items"}


def key(s):
    return re.sub(r"\s+", " ", str(s or "").lower().replace("’", "'")).strip()


def names(plan):
    """(name, domain-or-None) for every logo the plan's cards ask for."""
    out = []
    def take(x, *fields):
        if not isinstance(x, dict): return
        for f in fields:
            v = x.get(f)
            if isinstance(v, str) and v.strip(): out.append((v, x.get("domain")))
    for b in plan.get("beats", []):
        t = b.get("type")
        take(b, "logo", "app", "center", "assistant")
        if t in FIELDS_LIST:
            for it in b.get(FIELDS_LIST[t]) or []:
                take(it, "logo", "app", "text")
        for side in ("before", "after", "toast", "left", "right"):
            take(b.get(side), "logo")
        for p in b.get("posts") or []:
            take(p, "logo")
    return out


def png_size(data):
    if data[:8] == b"\x89PNG\r\n\x1a\n" and data[12:16] == b"IHDR":
        return struct.unpack(">II", data[16:24])
    return (0, 0)


def google_urls(domain, size):
    """Google's two open favicon addresses, for the domain and its www. form. s2 answers some big brands (Slack,
    Gmail) with a 32 px icon; faviconV2 usually has the site's large touch icon (Nerd 04.12: Slack came out drawn)."""
    for d in dict.fromkeys([domain, domain if domain.startswith("www.") or domain.count(".") > 1 else "www." + domain]):
        yield "https://www.google.com/s2/favicons?" + urllib.parse.urlencode({"domain": d, "sz": size})
        yield "https://t2.gstatic.com/faviconV2?" + urllib.parse.urlencode({
            "client": "SOCIAL", "type": "FAVICON", "fallback_opts": "TYPE,SIZE,URL", "url": f"https://{d}", "size": size})


def fetch(domain, size):
    """The largest PNG Google has for the domain (stops at the first one of the asked size)."""
    best, errors = b"", []
    for url in google_urls(domain, size):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=30) as r:
                data = r.read()
        except Exception as e:
            errors.append(str(e)); continue
        if min(png_size(data)) > min(png_size(best)):
            best = data
        if min(png_size(best)) >= size:
            break
    if not best and errors:
        raise RuntimeError(errors[-1])
    return best


def main():
    ap = argparse.ArgumentParser(); ap.add_argument("plan"); ap.add_argument("--work"); ap.add_argument("--size", type=int, default=256)
    a = ap.parse_args()
    plan_path = Path(a.plan); work = Path(a.work) if a.work else plan_path.parent
    plan = json.loads(plan_path.read_text())
    folder = work / "logos"; folder.mkdir(parents=True, exist_ok=True)
    index_file = folder / "index.json"
    index = json.loads(index_file.read_text()) if index_file.exists() else {}
    got, missed = 0, []
    for name, domain in dict.fromkeys(names(plan)):
        k = key(name)
        if k in index: continue
        domain = domain or DOMAINS.get(k) or DOMAINS.get(re.sub(r"[^a-z0-9 .]", "", k))
        if not domain: continue   # not a brand we know (a word like "Prompts"): no logo
        dest = folder / f"{domain}.png"
        try:
            data = dest.read_bytes() if dest.exists() else fetch(domain, a.size)
        except Exception as e:
            missed.append(f"{name} ({domain}): {e}"); continue
        w, h = png_size(data)
        if min(w, h) < 64:
            missed.append(f"{name} ({domain}): only {w}x{h}"); continue
        dest.write_bytes(data)
        index[k] = str(dest.relative_to(work)); got += 1
    index_file.write_text(json.dumps(index, indent=1, ensure_ascii=False))
    print(f"[logos] {got} new, {len(index)} in all" + (f"; not used: {'; '.join(missed)}" if missed else ""))


if __name__ == "__main__":
    main()
