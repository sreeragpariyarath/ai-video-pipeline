import { Easing, interpolate } from 'remotion';

export const FPS = 30;
export const PROOF_FRAMES = 120;
/** Frames where the picture changes angle, tied to the spoken words. */
export const CUT_VIDEO = 33;
export const CUT_MADE = 51;
export const CUT_CLOSE = 79;
export const CUT_DIVE = 96;

export const PALETTE = {
  black: '#161c46',
  wood: '#a8683a',
  red: '#ff4d5e',
  hot: '#ff5a6a',
  cream: '#fffaf0',
  teal: '#6ae6ff',
  amber: '#ffc933',
};

type Ease = (t: number) => number;
export const snap: Ease = Easing.bezier(0.12, 0.9, 0.18, 1);
export const whip: Ease = Easing.bezier(0.8, 0, 0.9, 0.35);
export const smooth: Ease = Easing.inOut(Easing.cubic);

/** Piecewise keyframes: [frame, value, easing used to arrive at this key]. */
export const keys = (frame: number, list: Array<[number, number, Ease?]>): number => {
  if (frame <= list[0][0]) return list[0][1];
  for (let index = 1; index < list.length; index += 1) {
    const [at, value, easing = smooth] = list[index];
    if (frame <= at) {
      const [from, start] = list[index - 1];
      return interpolate(frame, [from, at], [start, value], { easing });
    }
  }
  return list[list.length - 1][1];
};

/** A damped shake that starts at a hit frame. */
export const shake = (frame: number, at: number, strength: number): number =>
  frame < at ? 0 : Math.sin((frame - at) * 2.6) * Math.exp(-(frame - at) / 3.5) * strength;
