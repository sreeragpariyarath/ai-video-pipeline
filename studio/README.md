# AI Video Studio

A local website for making picture-based vertical reels. Double-click `Studio.bat` (or run `python studio/server.py`) and open http://127.0.0.1:8766.

Who does what:

| Who | Job |
|---|---|
| Claude (in the chat session) | Writes the script, one line per scene, and can add it to the Studio |
| You | Make a picture for each scene in ChatGPT or Gemini and drop it in |
| Gemini | Reads the script aloud (voice only) |
| The renderer | Camera moves, effects, word captions, sounds, final video |

Steps:

1. Ask Claude for a script on a topic. Paste it into **New video** (or ask Claude to create the project for you).
2. **Pictures** tab: click **Copy prompt** on a scene, paste it into your image tool, then drop the picture onto the scene. **Add several** takes many pictures at once: files named `3.png` or `scene-3.jpg` go to that scene, others fill the empty scenes in name order. The "Picture style" box is added to every prompt so the pictures match.
3. **Sound** tab (optional): drop in background music, a transition whoosh, and a sound for any scene. Each has a volume slider.
4. **Render** tab: check the list, then click **Render video** and watch the progress bar. The voice uses `GEMINI_API_KEY` from `.env`; if the quota is used up it falls back to the Windows voice. The finished video plays there with a **Download MP4** button.

Projects live in `projects/<name>/` (not in git). Finished videos are in `output/videos/<name>.mp4`.
