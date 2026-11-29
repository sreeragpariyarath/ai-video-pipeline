import React from 'react';
import { random } from 'remotion';
import { Block } from './Blocks';
import { RobotModel } from './RobotModel';
import { CUT_MADE, CUT_VIDEO, keys, PALETTE, snap, whip } from './anim';

export const Robot: React.FC<{ frame: number }> = ({ frame }) => {
  // Drop in, wave, point at the screen, crouch, jump on "made?", settle.
  const height = keys(frame, [
    [0, 2.1], [9, 0, whip], [CUT_MADE - 5, 0], [CUT_MADE, 0], [CUT_MADE + 9, 1.05, snap], [CUT_MADE + 18, 0, whip],
    [CUT_MADE + 24, 0.18, snap], [CUT_MADE + 29, 0, whip],
  ]);
  const squash = keys(frame, [
    [0, 1.18], [8, 1.2], [10, 0.7], [15, 1.1, snap], [21, 1], [CUT_MADE - 7, 1], [CUT_MADE - 1, 0.68],
    [CUT_MADE + 4, 1.24, snap], [CUT_MADE + 11, 1], [CUT_MADE + 17, 1.1], [CUT_MADE + 19, 0.72], [CUT_MADE + 26, 1.07, snap],
    [CUT_MADE + 33, 1],
  ]);
  const turn = keys(frame, [
    [0, -0.7], [14, 0.18, snap], [CUT_VIDEO - 2, 0.1], [CUT_VIDEO + 6, 0.85, snap], [CUT_MADE - 3, 0.9],
    [CUT_MADE + 8, -0.08, snap], [84, 0.28], [110, 0.62],
  ]);
  const wave = frame > 13 && frame < CUT_VIDEO ? Math.sin((frame - 13) * 0.85) * 0.45 : 0;
  const rightLift = keys(frame, [
    [0, 2.4], [11, 0.2, snap], [16, 2.45, snap], [CUT_VIDEO - 2, 2.45], [CUT_VIDEO + 5, 1.55, snap],
    [CUT_MADE - 2, 0.15], [CUT_MADE + 6, 2.7, snap], [CUT_MADE + 24, 2.6], [CUT_MADE + 34, 0.35, snap], [100, 1.5, snap],
  ]);
  const leftLift = keys(frame, [
    [0, 2.4], [11, 0.15, snap], [CUT_VIDEO + 5, 0.35], [CUT_MADE - 2, 0.15], [CUT_MADE + 6, 2.7, snap],
    [CUT_MADE + 24, 2.6], [CUT_MADE + 34, 0.2, snap],
  ]);
  const headTilt = keys(frame, [
    [0, 0], [18, -0.2, snap], [CUT_VIDEO, 0.06], [CUT_MADE - 3, 0.12], [CUT_MADE + 6, -0.12, snap],
    [CUT_MADE + 30, 0], [CUT_MADE + 40, 0.24, snap],
  ]);
  const headTurn = keys(frame, [
    [0, 0], [CUT_VIDEO + 3, 0], [CUT_VIDEO + 9, -0.15, snap], [CUT_VIDEO + 15, -0.55, snap],
    [CUT_MADE + 4, 0, snap], [86, -0.2], [96, 0.1, snap],
  ]);
  const mood = frame >= CUT_MADE && frame < CUT_MADE + 20 ? 'wow'
    : (frame > 16 && frame < CUT_VIDEO) || (frame >= CUT_MADE + 20 && frame < CUT_MADE + 36) ? 'happy'
      : frame % 47 < 3 ? 'blink' : 'open';

  return (
    <>
      <RobotModel
        frame={frame}
        x={-0.75}
        y={height}
        z={0.55}
        turn={turn}
        squash={squash}
        leftLift={leftLift}
        rightLift={rightLift + wave * 0.5}
        swing={wave * 0.4}
        bend={frame > CUT_VIDEO && frame < CUT_MADE ? 0 : 0.25}
        headTilt={headTilt}
        headTurn={headTurn}
        mood={mood}
      />
      {/* Voxel burst on the key word. */}
      {frame >= CUT_MADE && frame < CUT_MADE + 40
        ? Array.from({ length: 90 }, (_, index) => {
            const t = (frame - CUT_MADE) / 30;
            const angle = random(`a${index}`) * Math.PI * 2;
            const speed = 1.6 + random(`s${index}`) * 3.8;
            const size = (0.04 + random(`z${index}`) * 0.1) * (1 - (frame - CUT_MADE) / 40);
            return (
              <Block
                key={index}
                size={[size, size, size]}
                at={[
                  -0.75 + Math.cos(angle) * speed * t,
                  1.4 + Math.abs(Math.sin(angle)) * speed * t * 1.2 - 3.2 * t * t,
                  -0.2 + (random(`d${index}`) - 0.6) * speed * t,
                ]}
                rotation={[t * speed, t * 3, 0]}
                color={[PALETTE.hot, PALETTE.cream, PALETTE.hot, PALETTE.amber][index % 4]}
                glow={2.4}
                bevel={0.006}
              />
            );
          })
        : null}
    </>
  );
};
