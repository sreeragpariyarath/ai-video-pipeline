"""Slower soundtrack for the full video: one sentence per scene, with room to read.

Usage: python styletest/make_full_audio.py
"""

from __future__ import annotations

import json
import random
import subprocess
import tempfile
from pathlib import Path

from make_audio import PUBLIC, RATE, ROOT, add, blip, boom, master, music, read_wav, riser, whoosh

# (scene start in seconds, sentence)
SCENES = [
    (0.0, "Ever wonder how this video was made?"),
    (6.0, "No camera. No editing app."),
    (11.5, "Just code."),
    (15.5, "Every word lands on the beat."),
    (21.0, "And this is only the first test."),
]
DURATION = 28.0
LEAD = 0.8
SPEECH_RATE = -2
KEYWORDS = (6, 8, 11, 13, 19, 26)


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
    if len(starts) != len(sentence.split()):
        raise ValueError(f"word timing count mismatch for: {sentence}")
    return read_wav(wav), starts


def main() -> None:
    rng = random.Random(11)
    words: list[dict] = []
    voice = [0.0] * int(DURATION * RATE)
    with tempfile.TemporaryDirectory() as tmp:
        folder = Path(tmp)
        for number, (scene, sentence) in enumerate(SCENES):
            samples, starts = speak(folder, number, sentence)
            add(voice, scene + LEAD, samples, 1.0)
            words += [
                {"text": word, "start": round(scene + LEAD + start, 3)}
                for word, start in zip(sentence.split(), starts)
            ]
        bed = music(DURATION, rng)
        envelope, mix = 0.0, []
        for index, value in enumerate(bed):
            level = abs(voice[index]) if index < len(voice) else 0.0
            envelope += (0.004 if level > envelope else 0.00008) * (level - envelope)
            fade = min(1.0, (len(bed) - index) / (RATE * 1.5))
            mix.append(value * 0.24 * fade / (1 + envelope * 20))
        add(mix, 0, voice, 0.75 / max(abs(value) for value in voice))
        add(mix, 0.1, boom(), 0.4)
        for scene, _ in SCENES[1:]:
            add(mix, scene - 0.3, whoosh(rng, 0.6), 0.8)
            add(mix, scene, boom(0.6), 0.35)
        for index in KEYWORDS:
            add(mix, words[index]["start"], blip(760), 0.08)
        add(mix, SCENES[-1][0] - 1.2, riser(1.2), 0.1)
        master(mix, folder, "full.wav", boost=0.8)

    target = ROOT / "src" / "full" / "timings.json"
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_text(
        json.dumps(
            {"durationSeconds": DURATION, "scenes": [scene for scene, _ in SCENES], "words": words},
            indent=2,
        ) + "\n",
        encoding="utf-8",
    )
    print(" | ".join(f"{word['text']} {word['start']}" for word in words))


if __name__ == "__main__":
    main()
