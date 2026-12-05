"""Soundtrack for the full video: quicker pacing, varied transition sounds, no beeps.

Scene lengths follow the spoken line, so changing the script or the voice speed retimes everything.

Usage: python styletest/make_full_audio.py
"""

from __future__ import annotations

import json
import random
import subprocess
import tempfile
from pathlib import Path

import sfx
from make_audio import RATE, ROOT, master, read_wav

SENTENCES = [
    "Ever wonder how this video was made?",
    "No camera. No editing app.",
    "Just code.",
    "Every word lands on the beat.",
    "And this is only the first test.",
]
MIN_SECONDS = [3.6, 3.8, 3.4, 4.0, 0.0]
LEAD = 0.45
HOLD = 0.75
END_HOLD = 3.0
SPEECH_RATE = 1
TYPING_SPEED = 0.9  # must match the code-scene factor in Scene3D.tsx
PENTATONIC = [440.0, 523.25, 587.33, 659.25, 783.99, 880.0]


def speak(folder: Path, number: int, sentence: str) -> tuple[list[float], list[float]]:
    text, raw, wav, tsv = (folder / f"{number}{suffix}" for suffix in (".txt", "_16k.wav", ".wav", ".tsv"))
    text.write_text(sentence, encoding="utf-8")
    subprocess.run(
        ["powershell", "-NoProfile", "-ExecutionPolicy", "Bypass", "-File",
         str(Path(__file__).with_name("tts.ps1")), str(text), str(raw), str(tsv), "-Rate", str(SPEECH_RATE)],
        check=True,
    )
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(raw), "-ar", str(RATE), str(wav)], check=True)
    starts = [float(line.split("\t")[0]) for line in tsv.read_text("utf-8-sig").splitlines() if line.strip()]
    count = len(sentence.split())
    if len(starts) != count:
        # The voice may read a token as several words (numbers, symbols): spread the written words over the spoken ones.
        if not starts:
            raise ValueError(f"no word timings for: {sentence}")
        starts = [starts[min(len(starts) - 1, int(i * len(starts) / count))] for i in range(count)]
    samples = read_wav(wav)
    last = next((i for i in range(len(samples) - 1, -1, -1) if abs(samples[i]) > 0.01), len(samples) - 1)
    return samples[: last + int(0.05 * RATE)], starts


SFX_DIR = ROOT / "public" / "sfx"


def load(name: str, peak_at: bool = False):
    """Decode a licensed mp3 to mono samples; optionally return where its loudest moment is."""
    out = subprocess.run(["ffmpeg", "-v", "error", "-i", str(SFX_DIR / name), "-ac", "1", "-ar", str(RATE), "-f", "wav", "-"],
                         check=True, capture_output=True).stdout
    with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as handle:
        handle.write(out)
    samples = read_wav(Path(handle.name))
    Path(handle.name).unlink()
    top = max(abs(v) for v in samples) or 1.0
    samples = [v / top for v in samples]
    if not peak_at:
        return samples
    window = int(0.05 * RATE)
    energy = [sum(abs(v) for v in samples[i:i + window]) for i in range(0, len(samples) - window, window // 2)]
    return samples, energy.index(max(energy)) * (window // 2) / RATE


def main() -> None:
    rng = random.Random(11)
    with tempfile.TemporaryDirectory() as tmp:
        folder = Path(tmp)
        spoken = [speak(folder, number, sentence) for number, sentence in enumerate(SENTENCES)]

        # Each scene lasts as long as its line needs, with a short beat before the next.
        starts: list[float] = []
        cursor = 0.0
        for number, (samples, _) in enumerate(spoken):
            starts.append(round(cursor, 3))
            length = len(samples) / RATE
            cursor += max(MIN_SECONDS[number], LEAD + length + HOLD) if number < len(spoken) - 1 else LEAD + length + END_HOLD
        duration = round(cursor, 2)

        words: list[dict] = []
        voice = [0.0] * int(duration * RATE)
        for scene, (samples, word_starts), sentence in zip(starts, spoken, SENTENCES):
            sfx.mix_into(voice, scene + LEAD, samples)
            words += [
                {"text": word, "start": round(scene + LEAD + start, 3)}
                for word, start in zip(sentence.split(), word_starts)
            ]
        at = [word["start"] for word in words]

        # Music: a quiet pad, ducked under the voice.
        bed = sfx.music_bed(duration, rng)
        envelope, mix = 0.0, []
        for index, value in enumerate(bed):
            level = abs(voice[index])
            envelope += (0.004 if level > envelope else 0.00008) * (level - envelope)
            fade = min(1.0, (len(bed) - index) / (RATE * 1.8))
            mix.append(value * fade / (1 + envelope * 14))
        peak = max(abs(value) for value in voice)
        sfx.mix_into(mix, 0, voice, 0.78 / peak)

        def put(seconds: float, sound: list[float], gain: float) -> None:
            sfx.mix_into(mix, seconds, sound, gain)

        # Scene changes: real whooshes, each landing its loudest moment on the cut.
        c1, c2, c3, c4 = starts[1:]
        for cut, name, gain, hit in ((c1, "whoosh_medium.mp3", 0.8, 0.0), (c2, "whoosh_airy.mp3", 0.7, 0.0),
                                      (c3, "whoosh_light.mp3", 0.8, 0.0), (c4, "whoosh_airy.mp3", 0.8, 0.5)):
            sound, peak = load(name, True)
            put(cut - peak, sound, gain)
            if hit:
                put(cut, load("hit.mp3"), hit)
        hit_sound = load("hit.mp3")
        pop_sound = load("pop.mp3")
        typing = load("typing.mp3")

        # Scene 1: the robot drops in.
        put(0.0, load("whoosh_light.mp3"), 0.5)
        put(16 / 30, sfx.thump(0.4, 100, 45, 9), 0.55)
        put(at[4], pop_sound, 0.7)
        put(at[6], sfx.shimmer(784, 1.1), 0.13)
        put(at[6], sfx.thump(0.5, 95, 42, 7), 0.4)

        # Scene 2: props pop in and get crossed out.
        for word, tone in ((8, 1.0), (10, 1.25)):
            put(at[word] - 4 / 30, pop_sound, 0.7)
        for word, delay in ((8, 0.45), (11, 0.35)):
            put(at[word] + delay, load("whoosh_light.mp3"), 0.35)
            put(at[word] + delay + 0.05, sfx.thump(0.3, 90, 50, 12), 0.35)

        # Scene 3: the word decodes, then code is typed.
        put(at[13], pop_sound, 0.6)
        put(starts[2] + 8 / TYPING_SPEED / 30, typing, 0.7)

        # Scene 4: a note for each bar, then a hit on "beat".
        for step, word in enumerate(range(14, 20)):
            put(at[word], sfx.pluck(PENTATONIC[step], 0.9, 0.45, step + 1), 0.4)
        put(at[19], hit_sound, 0.6)
        put(at[19] + 22 / 30, sfx.thump(0.4, 90, 45, 9), 0.4)

        # Finale.
        put(at[25] - 0.05, pop_sound, 0.7)
        put(at[25] + 22 / 30, sfx.thump(0.4, 90, 45, 9), 0.4)
        put(at[26], sfx.shimmer(1174, 1.8), 0.2)
        put(at[26], hit_sound, 0.7)
        put(at[26] + 1.6 + 22 / 30, sfx.thump(0.4, 90, 45, 9), 0.4)
        put(at[26] + 1.5, pop_sound, 0.5)

        master(mix, folder, "full.wav", boost=0.2)

    target = ROOT / "src" / "full" / "timings.json"
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_text(
        json.dumps({"durationSeconds": duration, "scenes": starts, "words": words}, indent=2) + "\n",
        encoding="utf-8",
    )
    print(f"{duration}s, scenes {starts}")


if __name__ == "__main__":
    main()
