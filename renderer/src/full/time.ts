import { Easing } from 'remotion';
import timings from './timings.json';

export const FPS = 30;
export const at = (seconds: number): number => Math.round(seconds * FPS);
export const TOTAL_FRAMES = at(timings.durationSeconds);
export const SCENE_STARTS = timings.scenes.map(at);
export const WORDS = timings.words;
export const wordFrame = (index: number): number => at(timings.words[index].start);

export const sceneAt = (frame: number) => {
  let index = 0;
  SCENE_STARTS.forEach((start, scene) => {
    if (frame >= start) index = scene;
  });
  return { index, start: SCENE_STARTS[index], end: SCENE_STARTS[index + 1] ?? TOTAL_FRAMES };
};

/** Smooth start and stop, clamped to 0..1. */
export const ease = (t: number): number => Easing.inOut(Easing.cubic)(Math.max(0, Math.min(1, t)));
