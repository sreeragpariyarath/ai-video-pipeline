"""Build the voice, sounds and timing data for a vertical reel project.

Usage: python styletest/make_short.py <project_dir>

A project folder holds project.json (title, scenes) and images/scene-<n>.jpg|png|webp.
Writes <project_dir>/short.json (the props for the ShortVideo composition) and copies the
pictures and voice into renderer/public/short/<project name>/ for Remotion.
"""

from __future__ import annotations

import json
import random
import shutil
import sys
import tempfile
from pathlib import Path

import sfx
from make_audio import PUBLIC, RATE, ROOT, master
from make_story import HOLD, LEAD, MIN_SECONDS, END_HOLD, sound, speak_all

IMAGE_TYPES = (".jpg", ".jpeg", ".png", ".webp")


def find_image(project: Path, order: int) -> Path | None:
    for suffix in IMAGE_TYPES:
        candidate = project / "images" / f"scene-{order}{suffix}"
        if candidate.exists():
            return candidate
    return None


def build(project: Path, log=print) -> Path:
    data = json.loads((project / "project.json").read_text("utf-8"))
    scenes = data["scenes"]
    name = project.name
    public = ROOT / "public" / "short" / name
    public.mkdir(parents=True, exist_ok=True)
    rng = random.Random(5)
    with tempfile.TemporaryDirectory() as tmp:
        folder = Path(tmp)
        log("Recording the voice...")
        spoken, used_gemini = speak_all(folder, [scene["narration"] for scene in scenes])
        log("Voice: Gemini" if used_gemini else "Voice: Windows placeholder (Gemini key missing or quota used up)")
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
            words += [{"text": w, "start": round(start + LEAD + t, 3), "scene": index}
                      for w, t in zip(scene["narration"].split(), word_starts)]
        log("Mixing sounds...")
        mix = [0.0] * len(voice)
        sfx.mix_into(mix, 0, voice, 0.78 / (max(abs(v) for v in voice) or 1.0))
        whooshes = [sound(n, lambda: sfx.sweep_noise(rng, 0.5, 250, 5000, 0.35))
                    for n in ("whoosh_light.mp3", "whoosh_medium.mp3", "whoosh_airy.mp3")]
        hit = sound("hit.mp3", lambda: sfx.impact(rng, 0.8))
        for index, start in enumerate(starts):
            if index:
                sfx.mix_into(mix, max(0.0, start - 0.3), whooshes[index % 3], 0.55)
        sfx.mix_into(mix, starts[-1] + LEAD, hit, 0.4)
        master(mix, folder, f"{name}.wav", boost=0.2)
        (PUBLIC / f"{name}.wav").replace(public / "voice.wav")

    ends = [*starts[1:], duration]
    out_scenes = []
    for order, (scene, start, end) in enumerate(zip(scenes, starts, ends), 1):
        image = find_image(project, order)
        rel = None
        if image:
            shutil.copyfile(image, public / f"scene-{order}{image.suffix}")
            rel = f"short/{name}/scene-{order}{image.suffix}"
        out_scenes.append({
            "order": order, "start": start, "end": end, "image": rel, "prompt": scene.get("prompt", ""),
            "map": scene.get("map"), "camera": scene.get("camera", "zoom-in" if order % 2 else "zoom-out"),
            "focus": scene.get("focus", [50, 50]), "effects": scene.get("effects", []),
            "highlight": scene.get("highlight", []), "captionY": scene.get("captionY", 1560),
        })
    short = {"short": {"durationSeconds": duration, "audio": f"short/{name}/voice.wav", "scenes": out_scenes, "words": words}}
    target = project / "short.json"
    target.write_text(json.dumps(short, indent=2) + "\n", encoding="utf-8")
    log(f"{duration}s, {len(out_scenes)} scenes, {sum(1 for s in out_scenes if s['image'])} pictures")
    return target


if __name__ == "__main__":
    if len(sys.argv) != 2:
        raise SystemExit(__doc__)
    build(Path(sys.argv[1]))
