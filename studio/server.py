"""AI Video Studio: a website on this PC for making picture-based reels.

Run:  python studio/server.py        (or double-click Studio.bat)
Then open http://127.0.0.1:8766 . Only this PC can reach it. Python standard library only.

Flow: write or generate a script -> copy each picture prompt into ChatGPT/Gemini -> drop the pictures in
-> Render. The renderer moves the pictures, adds captions, voice and sounds.
"""
from __future__ import annotations

import json
import mimetypes
import os
import re
import subprocess
import sys
import threading
import urllib.error
import urllib.request
import webbrowser
from http import HTTPStatus
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, unquote, urlparse

ROOT = Path(__file__).resolve().parents[1]
STATIC = Path(__file__).resolve().parent / "static"
PROJECTS = ROOT / "projects"
RENDERER = ROOT / "renderer"
VIDEOS = ROOT / "output" / "videos"
HOST, PORT = "127.0.0.1", 8766
ALLOWED_HOSTS = {f"127.0.0.1:{PORT}", f"localhost:{PORT}"}
IMAGE_TYPES = {".jpg", ".jpeg", ".png", ".webp"}
DEFAULT_STYLE = ("Cinematic, richly detailed digital painting, warm natural light, 9:16 vertical portrait, "
                 "space above the subject and the bottom 30% kept calm for captions, no text, no watermark")
mimetypes.add_type("text/javascript", ".js")

JOB = {"running": False, "name": "", "log": [], "ok": None}
LOCK = threading.Lock()


class StudioError(Exception):
    pass


def slugify(text: str) -> str:
    slug = re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")[:40]
    return slug or "reel"


def project_dir(slug: str) -> Path:
    if not re.fullmatch(r"[a-z0-9-]+", slug):
        raise StudioError("Bad project name")
    path = PROJECTS / slug
    if not (path / "project.json").is_file():
        raise StudioError("Project not found")
    return path


def image_of(path: Path, order: int) -> Path | None:
    for suffix in IMAGE_TYPES:
        candidate = path / "images" / f"scene-{order}{suffix}"
        if candidate.exists():
            return candidate
    return None


def load(slug: str) -> dict:
    path = project_dir(slug)
    data = json.loads((path / "project.json").read_text("utf-8"))
    for number, scene in enumerate(data["scenes"], 1):
        scene["hasImage"] = image_of(path, number) is not None
        scene["prompt"] = f"{data['style']}. {scene.get('look') or scene['narration']}"
    data["slug"] = slug
    data["hasVideo"] = (VIDEOS / f"{slug}.mp4").is_file()
    return data


def save(slug: str, data: dict) -> None:
    clean = {"title": data["title"], "style": data["style"], "scenes": [
        {k: v for k, v in scene.items() if k not in ("hasImage", "prompt")} for scene in data["scenes"]]}
    (project_dir(slug) / "project.json").write_text(json.dumps(clean, indent=2, ensure_ascii=False) + "\n", "utf-8")


def new_scene(narration: str, index: int) -> dict:
    return {"narration": narration, "look": "", "camera": "zoom-in" if index % 2 == 0 else "zoom-out",
            "focus": [50, 50], "effects": [], "highlight": [], "captionY": 1560}


def create(title: str, lines: list[str]) -> str:
    lines = [line.strip() for line in lines if line.strip()]
    if not lines:
        raise StudioError("Write at least one line of script")
    slug, n = slugify(title), 2
    while (PROJECTS / slug).exists():
        slug = f"{slugify(title)}-{n}"
        n += 1
    (PROJECTS / slug / "images").mkdir(parents=True)
    data = {"title": title or "Untitled", "style": DEFAULT_STYLE, "scenes": [new_scene(t, i) for i, t in enumerate(lines)]}
    (PROJECTS / slug / "project.json").write_text(json.dumps(data, indent=2, ensure_ascii=False) + "\n", "utf-8")
    return slug


def env_key() -> str:
    for line in (ROOT / ".env").read_text("utf-8-sig").splitlines() if (ROOT / ".env").is_file() else []:
        key, _, value = line.partition("=")
        if key.strip() == "GEMINI_API_KEY" and value.strip():
            return value.strip().strip("\"'")
    return os.environ.get("GEMINI_API_KEY", "")


def ai_script(topic: str) -> list[str]:
    key = env_key()
    if not key:
        raise StudioError("Add GEMINI_API_KEY to the .env file first")
    prompt = (f"Write a 40 to 55 second narration for a vertical short video about: {topic}. "
              "A hook first, one idea per line, a payoff, a calm last line. 8 to 11 lines, each 6 to 16 words, "
              "plain spoken English, no emojis. Return only a JSON array of strings.")
    body = json.dumps({"contents": [{"parts": [{"text": prompt}]}],
                       "generationConfig": {"responseMimeType": "application/json"}}).encode()
    request = urllib.request.Request(
        "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent",
        data=body, headers={"Content-Type": "application/json", "x-goog-api-key": key})
    try:
        with urllib.request.urlopen(request, timeout=90) as response:
            text = json.load(response)["candidates"][0]["content"]["parts"][0]["text"]
        lines = json.loads(text)
        return [str(line) for line in lines]
    except urllib.error.HTTPError as error:
        raise StudioError(f"Gemini said HTTP {error.code}. If it is 429, the free quota is used up for today.") from None
    except (KeyError, ValueError, IndexError):
        raise StudioError("Gemini did not return a usable script. Try again.") from None


def run_render(slug: str) -> None:
    def say(line: str) -> None:
        with LOCK:
            JOB["log"].append(line)
    try:
        path = project_dir(slug)
        say("Building voice, sounds and timings...")
        subprocess.run([sys.executable, str(RENDERER / "styletest" / "make_short.py"), str(path)], check=True, cwd=RENDERER)
        say("Rendering the video (a few minutes)...")
        VIDEOS.mkdir(parents=True, exist_ok=True)
        command = (f'npx remotion render src/index.ts ShortVideo "{VIDEOS / (slug + ".mp4")}" '
                   f'--props="{path / "short.json"}" --color-space=bt709 --concurrency=2 --timeout=120000')
        process = subprocess.Popen(command, cwd=RENDERER, shell=True, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, errors="replace")
        for line in process.stdout or []:
            if "Rendered" in line or "Encoded" in line:
                with LOCK:  # keep one progress line, not hundreds
                    if JOB["log"] and JOB["log"][-1].startswith(("Rendered", "Encoded")):
                        JOB["log"].pop()
                    JOB["log"].append(line.strip().split(", time")[0][-60:])
        if process.wait() != 0:
            raise RuntimeError("The renderer stopped with an error")
        with LOCK:
            JOB["ok"] = True
        say("Done.")
    except Exception as error:  # noqa: BLE001
        with LOCK:
            JOB["ok"] = False
        say(f"Failed: {error}")
    finally:
        with LOCK:
            JOB["running"] = False


class Handler(BaseHTTPRequestHandler):
    server_version = "AIVideoStudio"

    def log_message(self, *args):
        pass

    def json(self, data, status=HTTPStatus.OK):
        body = json.dumps(data, ensure_ascii=False).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def file(self, path: Path):
        if not path.is_file():
            return self.json({"error": "Not found"}, HTTPStatus.NOT_FOUND)
        size = path.stat().st_size
        start, end, status = 0, size - 1, HTTPStatus.OK
        found = re.match(r"bytes=(\d*)-(\d*)", self.headers.get("Range", ""))
        if found and (found.group(1) or found.group(2)):
            start = int(found.group(1)) if found.group(1) else max(0, size - int(found.group(2)))
            end = min(int(found.group(2)) if found.group(1) and found.group(2) else size - 1, size - 1)
            status = HTTPStatus.PARTIAL_CONTENT
        self.send_response(status)
        if status == HTTPStatus.PARTIAL_CONTENT:
            self.send_header("Content-Range", f"bytes {start}-{end}/{size}")
        self.send_header("Content-Type", mimetypes.guess_type(path.name)[0] or "application/octet-stream")
        self.send_header("Accept-Ranges", "bytes")
        self.send_header("Content-Length", str(end - start + 1))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        with path.open("rb") as handle:
            handle.seek(start)
            self.wfile.write(handle.read(end - start + 1))

    def allowed(self) -> bool:
        if self.headers.get("Host") not in ALLOWED_HOSTS:
            return False
        origin = self.headers.get("Origin")
        return self.command == "GET" or origin is None or origin.split("//", 1)[-1] in ALLOWED_HOSTS

    def body(self) -> bytes:
        return self.rfile.read(int(self.headers.get("Content-Length", 0)))

    def handle_any(self):
        if not self.allowed():
            return self.json({"error": "Refused"}, HTTPStatus.FORBIDDEN)
        url = urlparse(self.path)
        parts = [unquote(p) for p in url.path.strip("/").split("/") if p]
        query = parse_qs(url.query)
        try:
            if not parts:
                return self.file(STATIC / "index.html")
            if parts[0] == "static":
                target = (STATIC / "/".join(parts[1:])).resolve()
                return self.file(target) if STATIC in target.parents else self.json({"error": "Not found"}, 404)
            if parts[0] != "api":
                return self.json({"error": "Not found"}, 404)
            route, method = parts[1:], self.command
            if route == ["projects"] and method == "GET":
                items = []
                for folder in sorted(PROJECTS.glob("*/project.json")):
                    data = json.loads(folder.read_text("utf-8"))
                    items.append({"slug": folder.parent.name, "title": data["title"], "scenes": len(data["scenes"])})
                return self.json(items)
            if route == ["projects"] and method == "POST":
                data = json.loads(self.body())
                return self.json({"slug": create(data.get("title", ""), data.get("script", "").splitlines())})
            if route == ["script"] and method == "POST":
                return self.json({"lines": ai_script(json.loads(self.body()).get("topic", ""))})
            if route == ["job"]:
                with LOCK:
                    return self.json(dict(JOB))
            if len(route) >= 2 and route[0] == "projects":
                slug = route[1]
                if len(route) == 2 and method == "GET":
                    return self.json(load(slug))
                if len(route) == 2 and method == "PUT":
                    save(slug, json.loads(self.body()))
                    return self.json({"ok": True})
                if route[2:] == ["render"] and method == "POST":
                    with LOCK:
                        if JOB["running"]:
                            raise StudioError("A render is already running")
                        JOB.update(running=True, name=slug, log=[], ok=None)
                    threading.Thread(target=run_render, args=(slug,), daemon=True).start()
                    return self.json({"ok": True})
                if route[2:] == ["video"]:
                    return self.file(VIDEOS / f"{slug}.mp4")
                if route[2] == "image" and len(route) == 4:
                    path, order = project_dir(slug), int(route[3])
                    if method == "GET":
                        found = image_of(path, order)
                        return self.file(found) if found else self.json({"error": "No picture"}, 404)
                    if method == "POST":
                        suffix = Path(query.get("name", ["x.png"])[0]).suffix.lower()
                        if suffix not in IMAGE_TYPES:
                            raise StudioError("Use a .jpg, .png or .webp picture")
                        raw = self.body()
                        if len(raw) > 30 * 1024 * 1024:
                            raise StudioError("Picture is over 30 MB")
                        for old in IMAGE_TYPES:
                            (path / "images" / f"scene-{order}{old}").unlink(missing_ok=True)
                        (path / "images" / f"scene-{order}{suffix}").write_bytes(raw)
                        return self.json({"ok": True})
            return self.json({"error": "Not found"}, 404)
        except StudioError as error:
            return self.json({"error": str(error)}, HTTPStatus.BAD_REQUEST)
        except (ValueError, KeyError, json.JSONDecodeError):
            return self.json({"error": "Bad request"}, HTTPStatus.BAD_REQUEST)

    do_GET = do_POST = do_PUT = handle_any


def main() -> None:
    PROJECTS.mkdir(exist_ok=True)
    server = ThreadingHTTPServer((HOST, PORT), Handler)
    print(f"AI Video Studio: http://{HOST}:{PORT}  (close this window to stop)")
    if "--no-browser" not in sys.argv:
        webbrowser.open(f"http://{HOST}:{PORT}")
    server.serve_forever()


if __name__ == "__main__":
    main()
