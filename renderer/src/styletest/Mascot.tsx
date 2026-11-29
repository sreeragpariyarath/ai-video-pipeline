import React from 'react';

/** "Bit", an original pixel robot built from rectangles on a small grid. */
export type Pose = 'idle' | 'point' | 'cheer' | 'think';

const COLS = 34;
const ROWS = 36;
const BODY = '#ffc857';
const SHADE = '#e09b2d';
const LIGHT = '#ffe39a';
const VISOR = '#14213d';
const EYE = '#7cf7d4';
const LIMB = '#4a5a96';
const HAND = '#f4f1de';
const ACCENT = '#ff6b6b';
const OUTLINE = '#080b18';

type Grid = Map<string, string>;

const rect = (grid: Grid, x: number, y: number, w: number, h: number, color: string) => {
  for (let dx = 0; dx < w; dx += 1) {
    for (let dy = 0; dy < h; dy += 1) grid.set(`${x + dx},${y + dy}`, color);
  }
};

const arm = (grid: Grid, points: Array<[number, number]>) => {
  for (let index = 1; index < points.length; index += 1) {
    const [x0, y0] = points[index - 1];
    const [x1, y1] = points[index];
    const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let step = 0; step <= steps; step += 1) {
      rect(grid, Math.round(x0 + ((x1 - x0) * step) / steps), Math.round(y0 + ((y1 - y0) * step) / steps), 2, 2, LIMB);
    }
  }
  const [hx, hy] = points[points.length - 1];
  rect(grid, hx - 1, hy - 1, 4, 4, HAND);
};

const draw = (pose: Pose, blink: boolean): Grid => {
  const grid: Grid = new Map();
  // Antenna.
  rect(grid, 16, 2, 2, 4, LIMB);
  rect(grid, 15, 1, 4, 3, ACCENT);
  // Head with clipped corners.
  rect(grid, 9, 6, 16, 14, BODY);
  rect(grid, 8, 7, 18, 12, BODY);
  rect(grid, 9, 6, 16, 2, LIGHT);
  rect(grid, 8, 17, 18, 2, SHADE);
  rect(grid, 6, 10, 2, 5, ACCENT);
  rect(grid, 26, 10, 2, 5, ACCENT);
  rect(grid, 10, 9, 14, 8, VISOR);
  // Eyes and mouth.
  if (pose === 'cheer') {
    [[12, 12], [19, 12]].forEach(([x, y]) => {
      rect(grid, x, y, 1, 1, EYE);
      rect(grid, x + 1, y - 1, 1, 1, EYE);
      rect(grid, x + 2, y, 1, 1, EYE);
    });
    rect(grid, 15, 14, 4, 2, EYE);
  } else if (blink) {
    rect(grid, 12, 12, 3, 1, EYE);
    rect(grid, 19, 12, 3, 1, EYE);
  } else {
    const lift = pose === 'think' ? -1 : 0;
    rect(grid, 12, 11 + lift, 3, 3, EYE);
    rect(grid, 19, 11 + lift, 3, 3, EYE);
    rect(grid, 15, 15, 4, 1, EYE);
  }
  // Torso, chest light, legs.
  rect(grid, 15, 20, 4, 1, LIMB);
  rect(grid, 11, 21, 12, 8, BODY);
  rect(grid, 11, 27, 12, 2, SHADE);
  rect(grid, 15, 23, 4, 3, VISOR);
  rect(grid, 16, 24, 2, 1, ACCENT);
  rect(grid, 13, 29, 2, 3, LIMB);
  rect(grid, 19, 29, 2, 3, LIMB);
  rect(grid, 11, 32, 5, 2, VISOR);
  rect(grid, 18, 32, 5, 2, VISOR);

  if (pose === 'cheer') {
    arm(grid, [[9, 23], [4, 19], [2, 8]]);
    arm(grid, [[23, 23], [28, 19], [30, 8]]);
  } else if (pose === 'point') {
    arm(grid, [[9, 22], [7, 25], [7, 28]]);
    arm(grid, [[23, 22], [27, 22], [31, 21]]);
  } else if (pose === 'think') {
    arm(grid, [[9, 22], [7, 25], [7, 28]]);
    arm(grid, [[23, 24], [27, 24], [23, 19]]);
  } else {
    arm(grid, [[9, 22], [7, 25], [7, 28]]);
    arm(grid, [[23, 22], [25, 25], [25, 28]]);
  }

  const outlined: Grid = new Map(grid);
  grid.forEach((_, key) => {
    const [x, y] = key.split(',').map(Number);
    [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dy]) => {
      const next = `${x + dx},${y + dy}`;
      if (!grid.has(next)) outlined.set(next, OUTLINE);
    });
  });
  return outlined;
};

export const Mascot: React.FC<{
  pose: Pose;
  frame: number;
  x: number;
  /** Screen position of the feet. */
  y: number;
  height: number;
  /** Frame of the latest pose change, used for a small squash-and-stretch pop. */
  poseSince?: number;
  flip?: boolean;
}> = ({ pose, frame, x, y, height, poseSince = 0, flip = false }) => {
  const width = (height * COLS) / ROWS;
  const bob = Math.round(Math.sin(frame / 7) * 1.4) * (height / ROWS) * 0.5;
  const age = Math.max(0, frame - poseSince);
  const pop = Math.exp(-age / 4) * Math.cos(age / 1.8) * 0.1;
  const cells = [...draw(pose, frame % 70 < 4)];

  return (
    <>
      <div
        style={{
          position: 'absolute', left: x - width * 0.34, top: y - height * 0.04, width: width * 0.68,
          height: height * 0.09, borderRadius: '50%', background: 'rgba(0,0,0,.5)', filter: 'blur(14px)',
        }}
      />
      <svg
        viewBox={`0 0 ${COLS} ${ROWS}`}
        shapeRendering="crispEdges"
        style={{
          position: 'absolute', left: x - width / 2, top: y - height * (34.5 / ROWS) + bob, width, height,
          transformOrigin: '50% 96%',
          transform: `scale(${(flip ? -1 : 1) * (1 - pop)}, ${1 + pop})`,
          filter: 'drop-shadow(0 0 22px rgba(255,200,87,.28))',
        }}
      >
        {cells.map(([key, color]) => {
          const [cx, cy] = key.split(',').map(Number);
          return <rect key={key} x={cx} y={cy} width={1.03} height={1.03} fill={color} />;
        })}
      </svg>
    </>
  );
};
