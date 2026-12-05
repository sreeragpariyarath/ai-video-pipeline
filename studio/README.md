# AI Video Studio

A local website for making picture-based vertical reels. Double-click `Studio.bat` (or run `python studio/server.py`) and open http://127.0.0.1:8766.

1. **New video**: write one narration line per scene, or give a topic and click "Write it with AI" (needs `GEMINI_API_KEY` in `.env`).
2. **Pictures**: for each scene, copy the prompt into ChatGPT or Gemini, then drop the picture onto the scene. The "Picture style" box is added to every prompt so the pictures match.
3. **Render**: the voice (Gemini, or the Windows voice if the quota is used up), sounds, camera moves, effects and word captions are added by `renderer/styletest/make_short.py` and the `ShortVideo` composition.

Projects live in `projects/<name>/` (not in git). Finished videos are in `output/videos/<name>.mp4`.
