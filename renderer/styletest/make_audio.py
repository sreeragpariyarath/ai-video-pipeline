"""Build the style-test soundtrack and word timings.

Usage:
    python styletest/make_audio.py                 # offline Windows placeholder voice
    python styletest/make_audio.py voice.wav words.tsv   # your own voice + "seconds<TAB>word" lines

Music and effects are synthesized here, so there is nothing to license.
"""

from __future__ import annotations

import array
import json
import math
import random
import subprocess
import sys
import tempfile
import wave
from pathlib import Path

RATE = 48_000
ROOT = Path(__file__).resolve().parents[1]
PUBLIC = ROOT / "public" / "styletest"
TIMINGS = ROOT / "src" / "styletest" / "timings.json"

SCRIPT = (
    "Ever wonder how this video was made? "
    "No camera. No editing app. "
    "Just code. "
    "Every word lands on the beat. "
    "And this is only the first test."
)
# Word indexes where a new scene starts.
SCENE_WORDS = {"hook": 0, "card": 7, "code": 12, "outro": 20}
TAIL_SECONDS = 1.2


def read_wav(path: Path) -> list[float]:
    with wave.open(str(path), "rb") as handle:
        if handle.getframerate() != RATE or handle.getsampwidth() != 2:
            raise ValueError("voice must be 48 kHz 16-bit WAV")
        channels = handle.getnchannels()
        data = array.array("h", handle.readframes(handle.getnframes()))
    return [value / 32768 for value in data[::channels]]


def synthesize_voice(folder: Path) -> tuple[Path, Path]:
    text, wav, tsv = folder / "script.txt", folder / "voice.wav", folder / "words.tsv"
    text.write_text(SCRIPT, encoding="utf-8")
    raw = folder / "voice16k.wav"
    subprocess.run(
        ["powershell", "-NoProfile", "-ExecutionPolicy", "Bypass", "-File",
         str(Path(__file__).with_name("tts.ps1")), str(text), str(raw), str(tsv)],
        check=True,
    )
    # Speech runs at its native 16 kHz so word positions are accurate; resample after.
    subprocess.run(
        ["ffmpeg", "-v", "error", "-y", "-i", str(raw), "-ar", str(RATE), "-c:a", "pcm_s16le", str(wav)],
        check=True,
    )
    return wav, tsv


def load_words(tsv: Path) -> list[dict]:
    starts = [float(line.split("\t")[0]) for line in tsv.read_text("utf-8-sig").splitlines() if line.strip()]
    expected = SCRIPT.split()
    if len(starts) != len(expected):
        raise ValueError(f"expected {len(expected)} word timings, got {len(starts)}")
    return [{"text": word, "start": start} for word, start in zip(expected, starts)]


def add(mix: list[float], at: float, samples: list[float], gain: float) -> None:
    offset = int(at * RATE)
    for index, value in enumerate(samples):
        position = offset + index
        if 0 <= position < len(mix):
            mix[position] += value * gain


def whoosh(rng: random.Random, seconds: float = 0.45) -> list[float]:
    total, low, out = int(seconds * RATE), 0.0, []
    for index in range(total):
        t = index / total
        cutoff = 0.02 + 0.35 * math.sin(math.pi * t) ** 2
        low += cutoff * (rng.uniform(-1, 1) - low)
        out.append(low * math.sin(math.pi * t) ** 1.5)
    return out


def boom(seconds: float = 0.7) -> list[float]:
    phase, out = 0.0, []
    for index in range(int(seconds * RATE)):
        t = index / RATE
        phase += 2 * math.pi * (42 + 70 * math.exp(-t * 18)) / RATE
        out.append(math.sin(phase) * math.exp(-t * 6) * min(1.0, t * 400))
    return out


def blip(freq: float, seconds: float = 0.09) -> list[float]:
    return [
        (1 if math.sin(2 * math.pi * freq * i / RATE) > 0 else -1)
        * math.exp(-i / RATE * 45) * min(1.0, i / 90)
        for i in range(int(seconds * RATE))
    ]


def riser(seconds: float) -> list[float]:
    phase, out = 0.0, []
    total = int(seconds * RATE)
    for index in range(total):
        t = index / total
        phase += 2 * math.pi * (180 + 900 * t * t) / RATE
        out.append(math.sin(phase) * t * t * min(1.0, (total - index) / 600))
    return out


def music(duration: float, rng: random.Random) -> list[float]:
    beat = 60 / 100
    out = [0.0] * int(duration * RATE)
    roots = [110.0, 87.31, 130.81, 98.0]  # A, F, C, G
    for number in range(int(duration / beat) + 1):
        at = number * beat
        root = roots[(number // 4) % len(roots)]
        add(out, at, boom(0.28), 0.55)
        hat = [rng.uniform(-1, 1) * math.exp(-i / RATE * 90) for i in range(int(0.05 * RATE))]
        add(out, at + beat / 2, hat, 0.12)
        bass = [
            math.sin(2 * math.pi * root / 2 * i / RATE) * math.exp(-i / RATE * 5) * min(1.0, i / 200)
            for i in range(int(beat * RATE))
        ]
        add(out, at + beat / 2, bass, 0.5)
        arp = root * (4, 5, 6, 8)[number % 4]
        add(out, at, blip(arp, 0.16), 0.07)
    return out


def write_wav(path: Path, samples: list[float]) -> None:
    peak = max(1.0, max(abs(value) for value in samples))
    data = array.array("h", (int(value / peak * 32000) for value in samples))
    with wave.open(str(path), "wb") as handle:
        handle.setnchannels(1)
        handle.setsampwidth(2)
        handle.setframerate(RATE)
        handle.writeframes(data.tobytes())


def master(samples: list[float], folder: Path, name: str, boost: float = 1.9, steady: bool = False) -> None:
    """Compress, raise the level, then cap peaks to reach about -14 LUFS.

    steady=True uses one fixed gain for the whole track. The default loudnorm rides the gain and pulls up
    quiet moments, which lifts background music in the gaps between sentences.
    """
    raw = folder / f"raw_{name}"
    write_wav(raw, samples)
    shape = "pan=stereo|c0=c0|c1=c0,acompressor=threshold=-18dB:ratio=3:attack=5:release=150"
    if steady:
        measured = subprocess.run(
            ["ffmpeg", "-hide_banner", "-i", str(raw), "-af", f"{shape},loudnorm=print_format=json", "-f", "null", "-"],
            capture_output=True, text=True, check=True,
        ).stderr
        loudness = float(json.loads(measured[measured.rindex("{"):measured.rindex("}") + 1])["input_i"])
        level = f"volume={-14 - loudness + boost:.2f}dB"
    else:
        level = f"loudnorm=I=-14:TP=-2:LRA=7,volume={boost}dB"
    subprocess.run(
        ["ffmpeg", "-v", "error", "-y", "-i", str(raw), "-af",
         f"{shape},{level},alimiter=limit=0.79:attack=3:release=60:level=false",
         "-ar", str(RATE),
         str(PUBLIC / name)],
        check=True,
    )


def main(argv: list[str]) -> None:
    PUBLIC.mkdir(parents=True, exist_ok=True)
    TIMINGS.parent.mkdir(parents=True, exist_ok=True)
    rng = random.Random(7)
    with tempfile.TemporaryDirectory() as tmp:
        folder = Path(tmp)
        wav, tsv = (Path(argv[0]), Path(argv[1])) if len(argv) == 2 else synthesize_voice(folder)
        voice, words = read_wav(wav), load_words(tsv)

        # Trim trailing silence so the video ends shortly after the last word.
        last = next((i for i in range(len(voice) - 1, -1, -1) if abs(voice[i]) > 0.01), 0)
        duration = max(15.0, round(last / RATE + TAIL_SECONDS, 2))
        cuts = {name: words[index]["start"] for name, index in SCENE_WORDS.items()}

        mix = [0.0] * int(duration * RATE)
        bed = music(duration, rng)
        # Duck the music under the voice with a smoothed envelope.
        envelope = 0.0
        for index in range(len(mix)):
            level = abs(voice[index]) if index < len(voice) else 0.0
            speed = 0.004 if level > envelope else 0.00012
            envelope += speed * (level - envelope)
            fade = min(1.0, (len(mix) - index) / (RATE * 0.8))
            mix[index] = bed[index] * 0.3 * fade / (1 + envelope * 22)
        voice_peak = max(abs(value) for value in voice)
        add(mix, 0, voice, 0.75 / voice_peak)

        add(mix, 0.0, boom(), 0.5)
        for name in ("card", "code", "outro"):
            add(mix, cuts[name] - 0.27, whoosh(rng, 0.5), 0.9)
            add(mix, cuts[name], boom(0.5), 0.4)
        for index in (6, 8, 10, 13, 18, 26):  # keyword hits
            add(mix, words[index]["start"], blip(880 if index % 2 else 660), 0.13)
        scramble_at = words[13]["start"]
        for step in range(7):
            add(mix, scramble_at + step * 0.045, blip(rng.uniform(900, 2400), 0.03), 0.09)
        add(mix, cuts["outro"] - 0.9, riser(0.9), 0.12)

        master(mix, folder, "mix.wav")

        # The proof shot: the opening line with a hit on each change of angle.
        proof = [0.0] * (4 * RATE)
        spoken = voice[: int((words[7]["start"] - 0.05) * RATE)]
        envelope = 0.0
        for index in range(len(proof)):
            level = abs(spoken[index]) if index < len(spoken) else 0.0
            envelope += (0.004 if level > envelope else 0.00012) * (level - envelope)
            proof[index] = bed[index] * 0.36 / (1 + envelope * 18)
        add(proof, 0, spoken, 0.75 / voice_peak)
        add(proof, 0.0, whoosh(rng, 0.45), 0.9)
        add(proof, 0.31, boom(0.5), 0.6)
        for cut in (33 / 30, 51 / 30, 79 / 30, 96 / 30):
            add(proof, cut - 0.24, whoosh(rng, 0.45), 1.1)
            add(proof, cut, boom(0.8), 0.65)
        for step in range(10):
            add(proof, 51 / 30 + step * 0.035, blip(rng.uniform(700, 2200), 0.05), 0.1)
        add(proof, 69 / 30, boom(0.4), 0.45)
        add(proof, 2.9, riser(1.1), 0.22)
        add(proof, 3.55, whoosh(rng, 0.45), 1.2)
        master(proof, folder, "proof.wav", boost=0.0)

    TIMINGS.write_text(
        json.dumps({"durationSeconds": duration, "scenes": cuts, "words": words}, indent=2) + "\n",
        encoding="utf-8",
    )
    print(f"{duration}s, scenes {cuts}")


if __name__ == "__main__":
    main(sys.argv[1:])
