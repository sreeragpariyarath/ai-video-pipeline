"""Turn a pipeline scene_plan.json into the data and soundtrack for the StoryVideo composition.

Each scene lasts as long as its narration needs. Writes:
  public/story/story.wav   voice + scene-change whooshes + pops
  src/story/story.json     scene starts, on-screen text and word timings

Usage: python styletest/make_story.py <scene_plan.json>
"""

from __future__ import annotations

import json
import random
import sys
import tempfile
from pathlib import Path

import sfx
from make_audio import PUBLIC, RATE, ROOT, master
from make_full_audio import SFX_DIR, load, speak

LEAD = 0.45
HOLD = 0.6
MIN_SECONDS = 2.8
END_HOLD = 2.5


def sound(name: str, fallback) -> list[float]:
    return load(name) if (SFX_DIR / name).exists() else fallback()


def main(plan_path: Path) -> None:
    plan = json.loads(plan_path.read_text("utf-8"))
    scenes = sorted(plan["scenes"], key=lambda scene: scene["order"])
    rng = random.Random(7)
    with tempfile.TemporaryDirectory() as tmp:
        folder = Path(tmp)
        spoken = [speak(folder, number, scene["narration_text"]) for number, scene in enumerate(scenes)]

        starts: list[float] = []
        cursor = 0.0
        for number, (samples, _) in enumerate(spoken):
            starts.append(round(cursor, 3))
            length = LEAD + len(samples) / RATE
            cursor += max(MIN_SECONDS, length + HOLD) if number < len(spoken) - 1 else length + END_HOLD
        duration = round(cursor, 2)

        voice = [0.0] * int(duration * RATE)
        words: list[dict] = []
        for index, (scene, (samples, word_starts), start) in enumerate(zip(scenes, spoken, starts)):
            sfx.mix_into(voice, start + LEAD, samples)
            words += [
                {"text": word, "start": round(start + LEAD + at, 3), "scene": index}
                for word, at in zip(scene["narration_text"].split(), word_starts)
            ]

        mix = [0.0] * len(voice)
        peak = max(abs(v) for v in voice) or 1.0
        sfx.mix_into(mix, 0, voice, 0.78 / peak)

        whooshes = [sound(name, lambda: sfx.sweep_noise(rng, 0.6, 250, 5000, 0.35))
                    for name in ("whoosh_medium.mp3", "whoosh_airy.mp3", "whoosh_light.mp3")]
        pop = sound("pop.mp3", lambda: sfx.pop(1.0))
        hit = sound("hit.mp3", lambda: sfx.impact(rng, 0.8))
        for index, start in enumerate(starts):
            if index:
                whoosh = whooshes[index % len(whooshes)]
                sfx.mix_into(mix, max(0.0, start - 0.45), whoosh, 0.7)
            first = next((w["start"] for w in words if w["scene"] == index), start + LEAD)
            sfx.mix_into(mix, first, pop, 0.6)
        sfx.mix_into(mix, starts[-1] + LEAD, hit, 0.5)

        master(mix, folder, "story.wav", boost=0.2)
        target = ROOT / "public" / "story"
        target.mkdir(parents=True, exist_ok=True)
        (PUBLIC / "story.wav").replace(target / "story.wav")

    story = {
        "durationSeconds": duration,
        "audio": "story/story.wav",
        "scenes": [
            {
                "start": start,
                "type": scene["scene_type"],
                "onScreen": [{"text": item["text"], "role": item["role"]} for item in scene.get("on_screen_text", [])],
            }
            for scene, start in zip(scenes, starts)
        ],
        "words": words,
    }
    out = ROOT / "src" / "story" / "story.json"
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(story, indent=2) + "\n", encoding="utf-8")
    print(f"{duration}s, {len(scenes)} scenes -> {out}")


if __name__ == "__main__":
    if len(sys.argv) != 2:
        raise SystemExit(__doc__)
    main(Path(sys.argv[1]))
