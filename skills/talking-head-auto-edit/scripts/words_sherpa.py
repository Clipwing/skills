#!/usr/bin/env python3
"""Word timings where faster-whisper cannot get its model (Hugging Face blocked, e.g. a sandbox): sherpa-onnx with
models from GitHub releases. Whisper small.en gives the text (case, punctuation), a zipformer transducer gives the
times; the two word lists are aligned with difflib, word ends are pushed to where the voice really stops.

    python scripts/words_sherpa.py TAKE.mp4 --out words.json [--fix "Grog=Grok,cloud=Claude"]
    python scripts/prepare.py TAKE.mp4 --out work --words words.json

`pip install sherpa-onnx numpy`; the models (~1 GB, English only) download once into
~/.cache/talking-head-auto-edit/sherpa/. prepare.py calls this by itself when faster-whisper is missing or fails.
Brand names an ASR model mishears go in --fix (whole words, case-sensitive; "x=y" pairs) - read the text it prints.
"""
import argparse, difflib, json, re, subprocess, sys, tarfile, urllib.request
from pathlib import Path

REL = "https://github.com/k2-fsa/sherpa-onnx/releases/download/asr-models/"
WHISPER, ZIP = "sherpa-onnx-whisper-small.en", "sherpa-onnx-zipformer-en-2023-06-26"
CACHE = Path.home() / ".cache" / "talking-head-auto-edit" / "sherpa"


def model(name):
    d = CACHE / name
    if not d.is_dir():
        CACHE.mkdir(parents=True, exist_ok=True); tb = CACHE / f"{name}.tar.bz2"
        print(f"[words] downloading {name} (once)", file=sys.stderr)
        urllib.request.urlretrieve(REL + f"{name}.tar.bz2", tb)
        with tarfile.open(tb) as t: t.extractall(CACHE, filter="data")
        tb.unlink()
    return str(d) + "/"


def transcribe(take, fixes=None, max_chunk=25):
    import numpy as np, sherpa_onnx
    sr = 16000
    pcm = subprocess.run(["ffmpeg", "-v", "error", "-i", str(take), "-vn", "-ac", "1", "-ar", str(sr), "-f", "f32le", "-"],
                         capture_output=True, check=True).stdout
    x = np.frombuffer(pcm, dtype=np.float32)
    z, wm = model(ZIP), model(WHISPER)
    zf = sherpa_onnx.OfflineRecognizer.from_transducer(encoder=z + "encoder-epoch-99-avg-1.onnx", decoder=z + "decoder-epoch-99-avg-1.onnx",
                                                       joiner=z + "joiner-epoch-99-avg-1.onnx", tokens=z + "tokens.txt", num_threads=2)
    wh = sherpa_onnx.OfflineRecognizer.from_whisper(encoder=wm + "small.en-encoder.onnx", decoder=wm + "small.en-decoder.onnx",
                                                    tokens=wm + "small.en-tokens.txt", language="en", task="transcribe", num_threads=2)
    # chunks of <= max_chunk s (whisper's window is 30 s), cut at the quietest 50 ms of the last 7 s
    chunks, a = [], 0
    while a < len(x):
        b = min(len(x), a + max_chunk * sr)
        if b < len(x):
            lo = b - 7 * sr; e = np.array([np.abs(x[i:i + 800]).mean() for i in range(lo, b - 800, 400)])
            b = lo + int(e.argmin()) * 400 + 400
        chunks.append((a, b)); a = b
    zw, ww = [], []
    for a, b in chunks:
        s = zf.create_stream(); s.accept_waveform(sr, x[a:b]); zf.decode_stream(s); r = s.result; cur = None
        for tok, t in zip(r.tokens, r.timestamps):
            t += a / sr
            if tok.startswith(("▁", " ")) or cur is None:   # a token that opens a word
                if cur: zw.append(cur)
                cur = {"w": tok.lstrip("▁ "), "s": t, "e": t + .08}
            else:
                cur["w"] += tok; cur["e"] = t + .08
        if cur: zw.append(cur)
        s = wh.create_stream(); s.accept_waveform(sr, x[a:b]); wh.decode_stream(s); ww += s.result.text.split()
    norm = lambda w: re.sub(r"[^a-z0-9]", "", w.lower())
    sm = difflib.SequenceMatcher(a=[norm(w) for w in ww], b=[norm(w["w"]) for w in zw], autojunk=False)
    words = []
    for op, i1, i2, j1, j2 in sm.get_opcodes():
        if op == "equal":
            words += [{"w": ww[i1 + k], "s": zw[j1 + k]["s"]} for k in range(i2 - i1)]
        elif i2 > i1:   # replace / insert: whisper's words spread over the zipformer span (its last words, when longer)
            if j2 > j1:
                j1 = max(j1, j2 - (i2 - i1)); s0, s1 = zw[j1]["s"], zw[j2 - 1]["s"] + .25
            else:
                s0 = words[-1]["s"] + .25 if words else 0; s1 = zw[j1]["s"] if j1 < len(zw) else s0 + .3 * (i2 - i1)
            n = i2 - i1; words += [{"w": ww[i1 + k], "s": s0 + (s1 - s0) * k / n} for k in range(n)]
    # ends: the voice stops (-38 dB) before the next word starts
    env = np.sqrt(np.convolve(x ** 2, np.ones(400) / 400, "same"))[::160]; thr = 10 ** (-32 / 20)   # above room tone: -38 dB ran every word into the next and left no pauses to cut
    for i, w in enumerate(words):
        nxt = words[i + 1]["s"] - .02 if i + 1 < len(words) else w["s"] + 1.0
        k = int((w["s"] + .1) * 100)
        while k < int(nxt * 100) and k < len(env) and env[k:k + 6].max() > thr: k += 1   # 60 ms below = the word ended
        w["e"] = round(max(w["s"] + .1, min(nxt, k / 100)), 3); w["s"] = round(w["s"], 3)
    for w in words:   # brand names the models mishear
        m = re.match(r"^([\w'@.]+?)('s)?([^\w']*)$", w["w"])
        if m and fixes and m.group(1) in fixes: w["w"] = fixes[m.group(1)] + (m.group(2) or "") + m.group(3)
    print(f"[words] sherpa-onnx: {len(words)} words ({sum(1 for o in sm.get_opcodes() if o[0] != 'equal')} blocks re-timed)", file=sys.stderr)
    return words


def main():
    ap = argparse.ArgumentParser(); ap.add_argument("take"); ap.add_argument("--out", required=True); ap.add_argument("--fix", default="")
    a = ap.parse_args()
    fixes = dict(p.split("=", 1) for p in a.fix.split(",") if "=" in p)
    words = transcribe(a.take, fixes)
    Path(a.out).write_text(json.dumps(words, ensure_ascii=False, indent=0))
    print(" ".join(w["w"] for w in words))


if __name__ == "__main__":
    main()
