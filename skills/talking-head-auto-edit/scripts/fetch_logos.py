#!/usr/bin/env python3
"""Real logos for the plan, from Google's open favicon service (no key): every app or brand a card names is looked up
by its domain and saved as a picture, so no logo is drawn by hand (Nerd 04.12: the GPT mark was not the real one, Slack
used to be drawn).

    python scripts/fetch_logos.py work/edit.json [--work work] [--size 256]

Names come from the plan's logo fields (`logo`, `app`, a logos/apps/tiles item's `text`, a flow step...). A name's
domain is the item's own `domain` when the planner gave one, else the table below. Each logo is saved to
work/logos/<domain>.png and listed in work/logos/index.json ({name: path}); the engine draws these pictures in place of
its built-in marks. Google answers some brands with a small icon (Slack, Gmail: 32 px), so the brand's own home-screen icon from its
site comes next; anything under 64 px is not used. Then the engine shows the official vector glyph when Simple Icons has one, and otherwise the name alone: it
never draws a look-alike mark.
"""
import argparse, json, re, struct, sys, urllib.parse, urllib.request
from pathlib import Path

UA = {"User-Agent": "talking-head-auto-edit/1.0 (video editing skill)"}
# brand sites answer a plain script with 403 or an empty page: their home page is read as a browser reads it
BROWSER = {"User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36",
           "Accept": "text/html,application/xhtml+xml,image/avif,image/webp,image/png,*/*;q=0.8", "Accept-Language": "en-US,en;q=0.9"}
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
    "mit": "mit.edu", "massachusetts institute of technology": "mit.edu", "spotify": "spotify.com", "netflix": "netflix.com", "uber": "uber.com", "airbnb": "airbnb.com", "duolingo": "duolingo.com",
}
# official marks (gilbarbara/logos, CC0, rendered to 256 px PNG) for brands whose sites ship only a small favicon,
# so Google has nothing bigger (Slack: 32 px everywhere, Nerd 04.12)
BRAND = Path(__file__).resolve().parent.parent / "page" / "brand"
# sites whose icon is not the organisation's logo: page/brand holds the official mark (MIT's 2023 logo, Wikimedia Commons)
OFFICIAL = {"mit.edu"}
FIELDS_LIST = {"logos": "items", "apps": "nodes", "tiles": "items", "flow": "steps", "notify": "items", "calendar": "marks", "cards": "items", "live": "logos"}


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
        if t == "article" and b.get("url") and b.get("site"):   # the source's mark on a quote card (Lera's look)
            out.append((b["site"], urllib.parse.urlparse(b["url"]).netloc.removeprefix("www.") or None))
        # a brand named anywhere on the card (a row "Cursor harness", a column "Claude", a kicker): the engine puts its
        # mark beside the words by itself (Nerd 10.12: "where are the logos? I didn't see a single one")
        for text in strings(b):
            low = f" {re.sub(r'[^a-z0-9.]+', ' ', text.lower())} "
            for brand in sorted(DOMAINS, key=len, reverse=True):
                if f" {brand} " in low:
                    out.append((brand, DOMAINS[brand])); low = low.replace(f" {brand} ", " ")
    return out


SKIP_TEXT = {"code", "brief", "url", "shot", "shot_mark", "quote_img", "head_img", "top_img", "type", "verified", "domain"}


def strings(x):
    """Every piece of text a card shows (not its code, its links or its pictures)."""
    if isinstance(x, str):
        yield x
    elif isinstance(x, list):
        for v in x: yield from strings(v)
    elif isinstance(x, dict):
        for k, v in x.items():
            if k not in SKIP_TEXT: yield from strings(v)


def png_size(data):
    if data[:8] == b"\x89PNG\r\n\x1a\n" and data[12:16] == b"IHDR":
        return struct.unpack(">II", data[16:24])
    return (0, 0)


# Google's own product icons (their sites redirect to a sign-in page, whose icon is the plain "G")
GOOGLE_PRODUCTS = {"gmail.com": "gmail", "mail.google.com": "gmail", "drive.google.com": "drive", "docs.google.com": "docs",
                   "sheets.google.com": "sheets", "calendar.google.com": "calendar", "meet.google.com": "meet"}


def google_urls(domain, size):
    """Google's two open favicon addresses, for the domain and its www. form. s2 answers some big brands (Slack,
    Gmail) with a 32 px icon; faviconV2 usually has the site's large touch icon (Nerd 04.12: Slack came out drawn)."""
    if domain in GOOGLE_PRODUCTS:
        for scale in ("2x", "1x"):
            yield f"https://www.gstatic.com/images/branding/product/{scale}/{GOOGLE_PRODUCTS[domain]}_2020q4_48dp.png"
    for d in dict.fromkeys([domain, domain if domain.startswith("www.") or domain.count(".") > 1 else "www." + domain]):
        yield "https://www.google.com/s2/favicons?" + urllib.parse.urlencode({"domain": d, "sz": size})
        yield "https://t2.gstatic.com/faviconV2?" + urllib.parse.urlencode({
            "client": "SOCIAL", "type": "FAVICON", "fallback_opts": "TYPE,SIZE,URL", "url": f"https://{d}", "size": size})


def as_png(data):
    """PNG bytes for any picture Pillow reads (Google sometimes answers with an ICO or a JPEG); else the bytes as they are."""
    if data[:8] == b"\x89PNG\r\n\x1a\n":
        return data
    try:
        import io
        from PIL import Image
        im = Image.open(io.BytesIO(data))
        if getattr(im, "ico", None):   # the largest picture in an .ico
            im = im.ico.getimage(max(im.ico.sizes()))
        out = io.BytesIO(); im.convert("RGBA").save(out, "PNG"); return out.getvalue()
    except Exception:
        return data


def site_icons(domain):
    """The brand's own home-screen icons, from its home page: apple-touch-icon / icon links with the largest sizes
    first, then /apple-touch-icon.png. These are the real marks the site ships (Slack's is 180 px)."""
    try:
        with urllib.request.urlopen(urllib.request.Request(f"https://{domain}/", headers=BROWSER), timeout=20) as r:
            base, html = r.geturl(), r.read(400_000).decode("utf-8", "replace")
    except Exception:
        base, html = f"https://{domain}/", ""
    links = []
    for tag in re.findall(r"<link\b[^>]*>", html, re.I):
        rel = (re.search(r'rel=["\']([^"\']+)', tag, re.I) or [None, ""])[1].lower()
        href = (re.search(r'href=["\']([^"\']+)', tag, re.I) or [None, ""])[1]
        if not href or not ("apple-touch-icon" in rel or rel.split() == ["icon"] or "shortcut" in rel): continue
        sz = max([int(n) for n in re.findall(r"(\d+)x\d+", (re.search(r'sizes=["\']([^"\']+)', tag, re.I) or [None, ""])[1])] or [180 if "apple" in rel else 32])
        links.append((sz, urllib.parse.urljoin(base, href)))
    # the bigger square marks a site also ships: its web app manifest, the Windows tile, the share picture (Slack's
    # favicon is 32 px everywhere, its share picture is the 256 px mark); a picture that is not square is skipped
    for tag in re.findall(r"<meta\b[^>]*>", html, re.I):
        name = (re.search(r'(?:property|name)=["\']([^"\']+)', tag, re.I) or [None, ""])[1].lower()
        content = (re.search(r'content=["\']([^"\']+)', tag, re.I) or [None, ""])[1]
        if content and name in ("msapplication-tileimage", "og:image", "twitter:image"):
            links.append((150 if "tile" in name else 100, urllib.parse.urljoin(base, content)))
    man = re.search(r'<link\b[^>]*rel=["\']manifest["\'][^>]*href=["\']([^"\']+)|<link\b[^>]*href=["\']([^"\']+)["\'][^>]*rel=["\']manifest', html, re.I)
    if man:
        try:
            murl = urllib.parse.urljoin(base, man.group(1) or man.group(2))
            with urllib.request.urlopen(urllib.request.Request(murl, headers=BROWSER), timeout=20) as r:
                for ic in json.loads(r.read(200_000)).get("icons", []):
                    sz = max([int(n) for n in re.findall(r"(\d+)x\d+", ic.get("sizes", ""))] or [0])
                    if ic.get("src") and not str(ic.get("type", "")).endswith("svg+xml"):
                        links.append((sz, urllib.parse.urljoin(murl, ic["src"])))
        except Exception:
            pass
    for _, url in sorted(links, reverse=True)[:6]:
        yield url
    yield urllib.parse.urljoin(base, "/apple-touch-icon.png")
    yield f"https://icon.horse/icon/{domain}"   # an open service that returns the site's largest icon


def fetch(domain, size, tried=None):
    """The largest picture for the domain: Google's two addresses first, then the brand's own site. `tried` collects
    "url: WxH or error" for the log."""
    tried = [] if tried is None else tried
    best = b""
    def take(url):
        nonlocal best
        try:
            hdr = UA if ("google.com" in url or "gstatic.com" in url) else BROWSER
            with urllib.request.urlopen(urllib.request.Request(url, headers=hdr), timeout=30) as r:
                data = as_png(r.read())
        except Exception as e:
            tried.append(f"{url.split('?')[0]}: {e}"); return False
        w, h = png_size(data); tried.append(f"{url.split('?')[0]}: {w}x{h}")
        if w and abs(w - h) > .1 * max(w, h):   # a banner, not a mark
            return False
        if min(w, h) > min(png_size(best)): best = data
        return min(png_size(best)) >= min(size, 96 if "gstatic.com/images/branding" in url else 180)
    for url in google_urls(domain, size):
        if take(url): return best
    if min(png_size(best)) < 64 and domain not in GOOGLE_PRODUCTS:
        if not any(x.startswith("https://" + domain) for x in tried): tried.append(f"https://{domain}/: home page read")
        for url in site_icons(domain):
            if take(url): break
    return best


def wikidata_logo(name, domain, tried):
    """The organisation's official logo from Wikidata (property P154, the file on Wikimedia Commons, rendered to a
    512 px PNG) - for an organisation that is not in our brand table, whose site icon is often not its logo (Lera 15.12:
    MIT's favicon is not MIT's logo). The entity is found by its name and must have the same official website (P856)
    as `domain`, so "MIT" is the institute and not the licence."""
    api = "https://www.wikidata.org/w/api.php?"
    def get(params):
        with urllib.request.urlopen(urllib.request.Request(api + urllib.parse.urlencode(params), headers=UA), timeout=30) as r:
            return json.loads(r.read())
    try:
        hits = get({"action": "wbsearchentities", "search": name, "language": "en", "limit": 6, "format": "json"}).get("search", [])
        ids = "|".join(h["id"] for h in hits)
        if not ids: tried.append("wikidata: no entity"); return b""
        ents = get({"action": "wbgetentities", "ids": ids, "props": "claims", "format": "json"}).get("entities", {})
    except Exception as e:
        tried.append(f"wikidata: {e}"); return b""
    host = lambda u: re.sub(r"^www\.", "", urllib.parse.urlparse(u).hostname or "")
    want = re.sub(r"^www\.", "", domain)
    for qid in ids.split("|"):
        claims = ents.get(qid, {}).get("claims", {})
        sites = [c["mainsnak"].get("datavalue", {}).get("value", "") for c in claims.get("P856", [])]
        logos = [c["mainsnak"].get("datavalue", {}).get("value", "") for c in claims.get("P154", [])]
        if not logos or not any(host(x) == want or host(x).endswith("." + want) for x in sites if x): continue
        url = "https://commons.wikimedia.org/wiki/Special:FilePath/" + urllib.parse.quote(logos[0].replace(" ", "_")) + "?width=512"
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=30) as r:
                data = as_png(r.read())
        except Exception as e:
            tried.append(f"wikidata {qid}: {e}"); continue
        w, h = png_size(data); tried.append(f"wikidata {qid} {logos[0]}: {w}x{h}")
        if min(w, h) >= 64 and max(w, h) <= 3.2 * min(w, h): return data   # a mark or a short wordmark, not a banner
    return b""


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
        tried = []
        # where a site's icon is not the organisation's logo, the official mark kept with the skill wins (OFFICIAL);
        # an organisation outside the brand table gets its official logo from Wikidata (Lera 15.12: MIT's real logo)
        known = domain in DOMAINS.values()
        kept = BRAND / f"{domain}.png"
        data = (dest.read_bytes() if dest.exists() else kept.read_bytes() if domain in OFFICIAL and kept.exists()
                else b"" if known else wikidata_logo(name, domain, tried))
        if not data: data = fetch(domain, a.size, tried)
        w, h = png_size(data)
        if min(w, h) < 64 and (BRAND / f"{domain}.png").exists():   # the official mark kept with the skill
            data = (BRAND / f"{domain}.png").read_bytes(); w, h = png_size(data); tried.append("page/brand")
        if min(w, h) < 64:
            missed.append(f"{name} ({domain}): only {w}x{h} [{', '.join(tried)}]"); continue
        dest.write_bytes(data)
        index[k] = str(dest.relative_to(work)); got += 1
    index_file.write_text(json.dumps(index, indent=1, ensure_ascii=False))
    print(f"[logos] {got} new, {len(index)} in all" + (f"; not used: {'; '.join(missed)}" if missed else ""))


if __name__ == "__main__":
    main()
