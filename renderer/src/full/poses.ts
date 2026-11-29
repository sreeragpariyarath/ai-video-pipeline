import { keys } from '../proof/anim';
import type { Pose } from '../proof/RobotModel';
import { FPS, sceneAt, wordFrame } from './time';

const REST: Pose = {
  x: -0.75, y: 0, z: 0.55, turn: 0.15, squash: 1, leftLift: 0.18, rightLift: 0.2,
  swing: 0, bend: 0.25, headTilt: 0, headTurn: 0, mood: 'open',
};

/** A jump with a crouch before it and a soft landing after. */
const jump = (frame: number, from: number, height: number) => ({
  y: keys(frame, [[from, 0], [from + 11, height], [from + 22, 0]]),
  squash: keys(frame, [[from - 12, 1], [from - 3, 0.8], [from + 5, 1.14], [from + 14, 1], [from + 23, 0.82], [from + 32, 1]]),
});

export const robotAt = (frame: number): Pose => {
  const { index, start } = sceneAt(frame);
  const f = frame - start;
  const word = (n: number) => wordFrame(n) - start;
  const k = (list: Parameters<typeof keys>[1]) => keys(f, list);
  const blink = frame % 83 < 4;
  const pose: Pose = { ...REST, mood: blink ? 'blink' : 'open' };

  if (index === 0) {
    const wave = f > 30 && f < word(4) ? Math.sin((f - 30) * 0.38) * 0.35 : 0;
    return {
      ...pose,
      y: k([[0, 1.6], [16, 0]]),
      squash: k([[0, 1.08], [15, 1.08], [19, 0.8], [28, 1.04], [36, 1]]),
      turn: k([[0, -0.3], [28, 0.18], [word(4) - 8, 0.18], [word(4) + 10, 0.75], [word(6) - 6, 0.75], [word(6) + 12, 0.1]]),
      rightLift: k([[0, 1.4], [18, 0.2], [34, 2.4], [word(4) - 10, 2.4], [word(4) + 8, 1.55], [word(6) - 6, 1.55], [word(6) + 14, 0.25]]) + wave,
      bend: k([[word(4) - 10, 0.25], [word(4) + 8, 0], [word(6) + 14, 0.25]]),
      headTilt: k([[30, 0], [50, -0.16], [word(4), 0], [word(6), 0], [word(6) + 16, 0.22]]),
      mood: f > 34 && f < word(4) ? 'happy' : pose.mood,
    };
  }
  if (index === 1) {
    const no = word(10) + 14;
    const shaking = f > no && f < no + 45 ? Math.sin((f - no) * 0.32) * 0.3 : 0;
    return {
      ...pose,
      x: -2.05, z: 0.5,
      turn: k([[0, 0.1], [word(8) - 6, 0.55], [no, 0.55], [no + 16, 0.2]]),
      rightLift: k([[word(7) - 4, 0.2], [word(8) + 8, 1.5], [word(11) + 20, 1.5], [word(11) + 36, 0.25]]),
      bend: 0.1,
      headTurn: shaking,
      headTilt: k([[0, 0], [word(8), -0.1], [no, 0]]),
    };
  }
  if (index === 3) {
    const beat = word(19);
    const hop = jump(f, beat, 0.75);
    return {
      ...pose,
      ...hop,
      x: -1.9, z: 0.5,
      turn: k([[0, 0.65], [beat - 14, 0.65], [beat, 0.1]]),
      rightLift: k([[word(14), 0.2], [word(14) + 12, 1.55], [beat - 10, 1.9], [beat + 8, 2.65], [beat + 55, 2.65], [beat + 70, 0.3]]),
      leftLift: k([[beat - 10, 0.18], [beat + 8, 2.65], [beat + 55, 2.65], [beat + 70, 0.2]]),
      mood: f >= beat ? 'happy' : pose.mood,
    };
  }
  const first = word(25);
  const second = word(26) + Math.round(1.6 * FPS);
  const hop = jump(f, f < second - 15 ? first : second, 0.65);
  return {
    ...pose,
    ...hop,
    turn: k([[0, 0.35], [first - 8, 0.2], [first + 8, 0.05], [second + 30, 0.3]]),
    rightLift: k([[word(23), 0.2], [word(23) + 14, 1.1], [first - 6, 0.2], [first + 10, 2.65]]),
    leftLift: k([[first - 6, 0.18], [first + 10, 2.65]]),
    headTilt: Math.sin(f / 22) * 0.1,
    mood: f >= first ? 'happy' : pose.mood,
  };
};
