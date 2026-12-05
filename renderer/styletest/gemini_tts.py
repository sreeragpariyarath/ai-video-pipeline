"""Natural narration from Google's Gemini text-to-speech, with estimated word timings.

Reads GEMINI_API_KEY from the environment or the repository's .env file.
Gemini returns audio only, so word times are spread across the spoken part by letter count,
with extra weight after commas and full stops.
"""

from __future__ import annotations

import base64
import json
import os
import re
import struct
import time
import urllib.error
import urllib.request
from pathlib import Path

MODEL = os.environ.get("GEMINI_TTS_MODEL", "gemini-2.5-flash-preview-tts")
VOICE = os.environ.get("GEMINI_TTS_VOICE", "Kore")
STYLE = "Read this as a warm, clear, upbeat explainer narrator, at a natural, slightly brisk pace: "
SOURCE_RATE = 24_000


def _load_env() -> None:
    for folder in Path(__file__).resolve().parents:
        env = folder / ".env"
        if env.is_file():
            for line in env.read_text("utf-8-sig").splitlines():
                key, sep, value = line.partition("=")
                if sep and not key.lstrip().startswith("#") and value.strip():
                    os.environ.setdefault(key.strip(), value.strip().strip("\"'"))
            return


CACHE = Path(__file__).resolve().parents[1] / ".voice_cache"


def synthesize(text: str) -> list[float]:
    """Return mono float samples at 24 kHz. Results are cached, since the free tier allows few requests a day."""
    import hashlib

    CACHE.mkdir(exist_ok=True)
    cached = CACHE / (hashlib.sha256(f"{MODEL}|{VOICE}|{STYLE}|{text}".encode()).hexdigest()[:24] + ".pcm")
    if cached.exists():
        raw = cached.read_bytes()
        return [value / 32768 for value in struct.unpack(f"<{len(raw) // 2}h", raw)]
    samples, raw = _request(text)
    cached.write_bytes(raw)
    return samples


def split_scenes(samples: list[float], texts: list[str], rate: int = SOURCE_RATE) -> list[list[float]]:
    """Cut one long narration into scenes at the quietest gap nearest each expected boundary."""
    if len(texts) == 1:
        return [samples]
    window = int(0.02 * rate)
    energy = [sum(abs(v) for v in samples[i:i + window]) / window for i in range(0, len(samples) - window, window)]
    weights = [sum(len(re.sub(r"\W", "", w)) + 1.5 + (3.5 if w.endswith((".", "!", "?")) else 0) for w in t.split()) for t in texts]
    first = next((i for i, e in enumerate(energy) if e > 0.01), 0)
    last = next((i for i in range(len(energy) - 1, -1, -1) if energy[i] > 0.01), len(energy) - 1)
    cuts, done = [], 0.0
    for weight in weights[:-1]:
        done += weight
        guess = first + int((last - first) * done / sum(weights))
        low, high = max(first, guess - 60), min(last, guess + 60)  # +-1.2 s
        # pick the middle of the longest quiet run in range
        best, run_start, best_len, best_at = None, None, 0, guess
        for i in range(low, high + 1):
            if energy[i] < 0.008:
                run_start = i if run_start is None else run_start
                if i - run_start + 1 > best_len:
                    best_len, best_at = i - run_start + 1, (run_start + i) // 2
            else:
                run_start = None
        cuts.append(best_at * window)
    edges = [0, *cuts, len(samples)]
    return [samples[a:b] for a, b in zip(edges, edges[1:])]


def _request(text: str) -> tuple[list[float], bytes]:
    _load_env()
    key = os.environ.get("GEMINI_API_KEY") or os.environ.get("GOOGLE_API_KEY")
    if not key:
        raise RuntimeError("GEMINI_API_KEY is not set (add it to .env)")
    body = json.dumps({
        "contents": [{"parts": [{"text": STYLE + text}]}],
        "generationConfig": {
            "responseModalities": ["AUDIO"],
            "speechConfig": {"voiceConfig": {"prebuiltVoiceConfig": {"voiceName": VOICE}}},
        },
    }).encode()
    request = urllib.request.Request(
        f"https://generativelanguage.googleapis.com/v1beta/models/{MODEL}:generateContent",
        data=body, headers={"Content-Type": "application/json", "x-goog-api-key": key},
    )
    for attempt in range(4):
        try:
            with urllib.request.urlopen(request, timeout=120) as response:
                data = json.load(response)
            parts = data["candidates"][0]["content"]["parts"]
            raw = base64.b64decode(next(p["inlineData"]["data"] for p in parts if "inlineData" in p))
            return [value / 32768 for value in struct.unpack(f"<{len(raw) // 2}h", raw)], raw
        except urllib.error.HTTPError as error:
            if error.code in (429, 500, 503) and attempt < 3:
                time.sleep(4 * (attempt + 1))
                continue
            raise RuntimeError(f"Gemini TTS failed with HTTP {error.code}: {error.read()[:300]!r}") from None
        except (KeyError, IndexError, StopIteration):
            if attempt < 3:  # the model sometimes answers with text only; try again
                time.sleep(2)
                continue
            raise RuntimeError("Gemini TTS returned no audio") from None
    raise RuntimeError("unreachable")


def word_starts(text: str, samples: list[float], rate: int = SOURCE_RATE) -> list[float]:
    """Estimate when each word starts, in seconds from the start of `samples`."""
    first = next((i for i, v in enumerate(samples) if abs(v) > 0.015), 0)
    last = next((i for i in range(len(samples) - 1, -1, -1) if abs(samples[i]) > 0.015), len(samples) - 1)
    begin, span = first / rate, max(0.1, (last - first) / rate)
    words = text.split()
    weights = []
    for word in words:
        letters = len(re.sub(r"\W", "", word)) + 1.5
        pause = 3.5 if word.endswith((".", "!", "?")) else 2.0 if word.endswith((",", ";", ":")) else 0.0
        weights.append((letters, pause))
    total = sum(a + b for a, b in weights)
    starts, cursor = [], 0.0
    for letters, pause in weights:
        starts.append(begin + span * cursor / total)
        cursor += letters + pause
    return starts
