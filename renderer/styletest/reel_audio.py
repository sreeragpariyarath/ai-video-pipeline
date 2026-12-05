"""Sound design for picture reels: music, transition sounds and per-scene background sounds.

Every sound comes from the project's own audio/ folder (files the person downloaded for this video):
  audio/music.<ext>        played under the whole reel, quieter while the voice speaks
  audio/transition.<ext>   played at each scene change, its loudest moment on the cut
  audio/scene-<n>.<ext>    background or effect for scene n, faded in and out with the scene
Nothing is added when a file is missing, so a reel never gets stray or unlicensed sounds.

Levels are set from loudness (RMS) relative to the voice, so a loud download and a quiet one end up alike.
Volumes are 0-100 in project.json: musicVolume, transitionVolume, and soundVolume on each scene.
"""

from __future__ import annotations

import math
import subprocess
import tempfile
from pathlib import Path

from make_audio import RATE, read_wav

AUDIO_TYPES = (".mp3", ".wav", ".m4a", ".aac", ".ogg", ".flac")
BLOCK = RATE // 100  # 10 ms
DEFAULTS = {"musicVolume": 30, "transitionVolume": 30, "soundVolume": 40}


def find_audio(project: Path, slot: str) -> Path | None:
    for suffix in AUDIO_TYPES:
        candidate = project / "audio" / f"{slot}{suffix}"
        if candidate.exists():
            return candidate
    return None


def decode(path: Path) -> list[float]:
    """Any audio file to mono float samples at RATE."""
    with tempfile.TemporaryDirectory() as tmp:
        wav = Path(tmp) / "x.wav"
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(path), "-ac", "1", "-ar", str(RATE), str(wav)], check=True)
        return read_wav(wav)


def loudness(x: list[float]) -> float:
    """RMS of the parts that are not silent, sampled for speed."""
    picked = [v * v for v in x[::4] if abs(v) > 0.003]
    return math.sqrt(sum(picked) / len(picked)) if picked else 0.0


def scaled(x: list[float], target: float) -> list[float]:
    level = loudness(x)
    return [v * target / level for v in x] if level else x


def peak_loudness(x: list[float]) -> float:
    """RMS of the loudest 100 ms, which is how loud a short hit or whoosh sounds."""
    window = RATE // 10
    best = 0.0
    for i in range(0, max(1, len(x) - window), window // 4):
        seg = x[i:i + window:2]
        best = max(best, sum(v * v for v in seg) / len(seg))
    return math.sqrt(best)


def fade(x: list[float], fade_in: float, fade_out: float) -> list[float]:
    n_in, n_out, total = int(fade_in * RATE), int(fade_out * RATE), len(x)
    out = list(x)
    for i in range(min(n_in, total)):
        out[i] *= i / n_in
    for i in range(min(n_out, total)):
        out[total - 1 - i] *= i / n_out
    return out


def looped(x: list[float], length: int, overlap: float = 1.0) -> list[float]:
    """Repeat a track with a crossfade until it is `length` samples long."""
    if len(x) >= length:
        return x[:length]
    cross = min(int(overlap * RATE), len(x) // 4)
    out = list(x)
    while len(out) < length:
        start = len(out) - cross
        for i in range(cross):
            k = i / cross
            out[start + i] = out[start + i] * (1 - k) + x[i] * k
        out.extend(x[cross:])
    return out[:length]


def speech_curve(voice: list[float], voice_level: float) -> list[float]:
    """0 in silence, 1 while speaking.

    Rises 120 ms before a word, holds through pauses shorter than 0.7 s, then falls slowly, so music stays
    down for a whole sentence and only comes up gently between scenes instead of pumping at every comma.
    """
    blocks = [math.sqrt(sum(v * v for v in voice[i:i + BLOCK]) / BLOCK) for i in range(0, len(voice), BLOCK)]
    talking = [1.0 if b > voice_level * 0.25 else 0.0 for b in blocks]
    ahead, hold = 12, 70
    talking = [max(talking[max(0, i - hold):i + ahead + 1]) for i in range(len(talking))]
    smooth, level = [], 0.0
    for t in talking:
        level += (t - level) * (0.35 if t > level else 0.012)
        smooth.append(level)
    curve = []
    for i in range(len(voice)):
        b = i / BLOCK
        lo = int(b)
        hi = min(lo + 1, len(smooth) - 1)
        curve.append(smooth[lo] + (smooth[hi] - smooth[lo]) * (b - lo))
    return curve


def loudest_moment(x: list[float], within: float = 1.5) -> float:
    """Seconds from the start to the loudest 20 ms of the first `within` seconds."""
    window = RATE // 50
    limit = min(len(x), int(within * RATE))
    best, best_at = -1.0, 0
    for i in range(0, max(1, limit - window), window // 2):
        energy = sum(abs(v) for v in x[i:i + window])
        if energy > best:
            best, best_at = energy, i
    return best_at / RATE


def add(target: list[float], start: float, source: list[float], gains: list[float] | None = None) -> None:
    offset = int(start * RATE)
    for i, value in enumerate(source):
        j = offset + i
        if 0 <= j < len(target):
            target[j] += value * (gains[j] if gains else 1.0)


def mix(project: Path, data: dict, voice: list[float], starts: list[float], duration: float, log=print) -> list[float]:
    """The voice plus whatever sounds the project provides."""
    total = len(voice)
    voice_level = loudness(voice) or 0.1
    out = list(voice)
    curve = speech_curve(voice, voice_level)
    music = find_audio(project, "music")
    if music:
        volume = data.get("musicVolume", DEFAULTS["musicVolume"]) / 100
        track = scaled(looped(decode(music), total), voice_level * volume * 0.85)
        track = fade(track, 1.5, 2.5)
        # under speech the music drops to 30% of its level (about -10 dB), and comes back up between scenes
        add(out, 0, track, [1 - 0.7 * c for c in curve])
        log(f"Music: {music.name} at {round(volume * 100)}")
    transition = find_audio(project, "transition")
    if transition:
        volume = data.get("transitionVolume", DEFAULTS["transitionVolume"]) / 100
        sound = decode(transition)
        peak = loudest_moment(sound)
        sound = fade(sound[: int((peak + 0.9) * RATE)], 0.0, 0.35)
        # set by its loudest 100 ms, so a short whoosh and a long one sound alike
        level = peak_loudness(sound)
        sound = [v * voice_level * volume * 0.9 / level for v in sound] if level else sound
        for cut in starts[1:]:
            begin = cut - peak
            add(out, max(0.0, begin), sound[int(max(0.0, -begin) * RATE):])
        log(f"Transition sound: {transition.name} at {round(volume * 100)}, {len(starts) - 1} cuts")
    ends = [*starts[1:], duration]
    for number, (scene, start, end) in enumerate(zip(data["scenes"], starts, ends), 1):
        found = find_audio(project, f"scene-{number}")
        if not found:
            continue
        volume = scene.get("soundVolume", DEFAULTS["soundVolume"]) / 100
        length = int((end - start + 0.3) * RATE)
        sound = fade(scaled(decode(found)[:length], voice_level * volume * 0.6), 0.25, 0.5)
        add(out, start, sound, [1 - 0.5 * c for c in curve])
        log(f"Scene {number} sound: {found.name} at {round(volume * 100)}")
    return out
