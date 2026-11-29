import React from 'react';

/** A tiny perspective renderer for axis-aligned boxes, drawn as SVG polygons. */
export type Camera = { x: number; y: number; z: number; yaw: number; pitch: number; focal: number };
type Vec = [number, number, number];
export type Box = {
  at: Vec;
  size: Vec;
  color: string;
  /** Painter's order: higher layers are drawn later; ties sort by distance. */
  layer?: number;
  glow?: boolean;
};

const WIDTH = 1920;
const HEIGHT = 1080;

export const project = (camera: Camera, [px, py, pz]: Vec): [number, number, number] => {
  const x = px - camera.x;
  const y = py - camera.y;
  const z = pz - camera.z;
  const rx = x * Math.cos(camera.yaw) - z * Math.sin(camera.yaw);
  const rz = x * Math.sin(camera.yaw) + z * Math.cos(camera.yaw);
  const ry = y * Math.cos(camera.pitch) + rz * Math.sin(camera.pitch);
  const depth = Math.max(0.2, rz * Math.cos(camera.pitch) - y * Math.sin(camera.pitch));
  return [WIDTH / 2 + (camera.focal * rx) / depth, HEIGHT / 2 - (camera.focal * ry) / depth, depth];
};

const shade = (hex: string, factor: number): string => {
  const value = parseInt(hex.slice(1), 16);
  const channel = (shift: number) => Math.min(255, Math.round(((value >> shift) & 255) * factor));
  return `rgb(${channel(16)},${channel(8)},${channel(0)})`;
};

const faces = (camera: Camera, { at: [x, y, z], size: [w, h, d], color, glow }: Box) => {
  const X = x + w;
  const Y = y + h;
  const Z = z + d;
  const list: Array<{ points: Vec[]; light: number }> = [];
  if (camera.x < x) list.push({ points: [[x, y, z], [x, Y, z], [x, Y, Z], [x, y, Z]], light: 0.7 });
  if (camera.x > X) list.push({ points: [[X, y, z], [X, Y, z], [X, Y, Z], [X, y, Z]], light: 0.7 });
  if (camera.y > Y) list.push({ points: [[x, Y, z], [X, Y, z], [X, Y, Z], [x, Y, Z]], light: 1.22 });
  if (camera.y < y) list.push({ points: [[x, y, z], [X, y, z], [X, y, Z], [x, y, Z]], light: 0.55 });
  if (camera.z < z) list.push({ points: [[x, y, z], [X, y, z], [X, Y, z], [x, Y, z]], light: 1 });
  return list.map(({ points, light }) => {
    const fill = glow ? color : shade(color, light);
    return {
      fill,
      path: points.map((point) => project(camera, point).slice(0, 2).join(',')).join(' '),
    };
  });
};

const buildRoom = (): Box[] => {
  const boxes: Box[] = [];
  for (let x = -12; x < 12; x += 1) {
    for (let z = -1; z < 11; z += 1) {
      const tone = (x + z) % 2 === 0 ? '#2b2148' : '#261d40';
      boxes.push({ at: [x, -0.1, z], size: [1, 0.1, 1], color: tone, layer: 0 });
    }
    boxes.push({ at: [x, 0, 11], size: [0.96, 9, 0.2], color: x % 2 === 0 ? '#1d2b4f' : '#1a2747', layer: 1 });
  }
  const books = ['#ff6b6b', '#ffc857', '#4ecdc4', '#7b6cf6', '#f4f1de', '#2f9e8f'];
  [2.4, 3.9, 5.4].forEach((height, row) => {
    [-8.4, 4.6].forEach((start, side) => {
      boxes.push({ at: [start, height, 10.3], size: [3.8, 0.18, 0.7], color: '#6b4226', layer: 2 });
      let offset = 0.15;
      for (let index = 0; offset < 3.4; index += 1) {
        const seed = (index * 7 + row * 5 + side * 3) % 11;
        const width = 0.22 + (seed % 3) * 0.08;
        boxes.push({
          at: [start + offset, height + 0.18, 10.45],
          size: [width, 0.65 + (seed % 4) * 0.13, 0.45],
          color: books[seed % books.length],
          layer: 3,
        });
        offset += width + 0.06;
      }
    });
  });
  // Rug, desk, monitor, keyboard.
  boxes.push({ at: [-4.6, 0.01, 2.4], size: [6, 0.05, 4], color: '#7a2e5d', layer: 4 });
  boxes.push({ at: [-4.2, 0.06, 2.8], size: [5.2, 0.03, 3.2], color: '#a23e6e', layer: 5 });
  [[-1.9, 6.3], [2.7, 6.3], [-1.9, 7.9], [2.7, 7.9]].forEach(([x, z]) =>
    boxes.push({ at: [x, 0, z], size: [0.25, 1.6, 0.25], color: '#5a361f', layer: 6 }));
  boxes.push({ at: [-2.1, 1.6, 6.1], size: [5.3, 0.25, 2.3], color: '#9a6234', layer: 7 });
  boxes.push({ at: [0.2, 1.85, 7.5], size: [0.6, 0.5, 0.3], color: '#11162a', layer: 8 });
  boxes.push({ at: [-1.1, 2.3, 7.4], size: [3.2, 2, 0.25], color: '#11162a', layer: 9 });
  boxes.push({ at: [-0.97, 2.43, 7.36], size: [2.94, 1.74, 0.04], color: '#10314a', layer: 10, glow: true });
  boxes.push({ at: [-0.5, 1.85, 6.4], size: [2, 0.14, 0.7], color: '#d8dce8', layer: 11 });
  boxes.push({ at: [1.9, 1.85, 6.5], size: [0.35, 0.4, 0.35], color: '#ff6b6b', layer: 11 });
  // Lamp and plant.
  boxes.push({ at: [-1.75, 1.85, 7.3], size: [0.14, 1.3, 0.14], color: '#c9cede', layer: 12 });
  boxes.push({ at: [-2.05, 3.1, 7.05], size: [0.75, 0.55, 0.65], color: '#ffd36b', layer: 13, glow: true });
  boxes.push({ at: [4.2, 0, 6.6], size: [0.9, 0.9, 0.9], color: '#b5563a', layer: 12 });
  [[4.35, 0.9, 6.8, 0.6], [4.05, 1.4, 6.7, 0.55], [4.75, 1.65, 6.75, 0.55], [4.4, 2.1, 6.8, 0.5]].forEach(
    ([x, y, z, s]) => boxes.push({ at: [x, y, z], size: [s, s, s], color: '#2fae7c', layer: 13 }));
  return boxes;
};

const ROOM = buildRoom();
const CODE_WIDTHS = [1.5, 2.1, 1.1, 1.9, 0.8, 2.3, 1.4];
const CODE_COLORS = ['#7cf7d4', '#ffc857', '#f4f1de', '#ff8a80'];

export const VoxelRoom: React.FC<{ camera: Camera; codeProgress?: number; blur?: number }> = ({
  camera,
  codeProgress = 0.35,
  blur = 2.2,
}) => {
  const code: Box[] = CODE_WIDTHS.slice(0, Math.ceil(codeProgress * CODE_WIDTHS.length)).map((width, row) => ({
    at: [-0.8 + (row % 3) * 0.2, 3.93 - row * 0.23, 7.32],
    size: [width, 0.09, 0.02],
    color: CODE_COLORS[row % CODE_COLORS.length],
    layer: 11,
    glow: true,
  }));
  const distance = ({ at: [x, y, z], size: [w, h, d] }: Box) =>
    Math.hypot(x + w / 2 - camera.x, y + h / 2 - camera.y, z + d / 2 - camera.z);
  const sorted = [...ROOM, ...code].sort(
    (a, b) => (a.layer ?? 0) - (b.layer ?? 0) || distance(b) - distance(a),
  );
  const glows: Array<{ at: Vec; radius: number; color: string }> = [
    { at: [-1.7, 3.2, 7], radius: 480, color: '#ffb347' },
    { at: [0.5, 3.3, 7.3], radius: 420, color: '#38e1ff' },
  ];

  return (
    <svg
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', filter: `blur(${blur}px)`, background: '#0d1024' }}
    >
      {sorted.map((box, index) =>
        faces(camera, box).map((face, side) => (
          <polygon key={`${index}-${side}`} points={face.path} fill={face.fill} stroke={face.fill} strokeWidth={0.8} />
        )))}
      <defs>
        {glows.map((glow, index) => (
          <radialGradient key={index} id={`room-glow-${index}`}>
            <stop offset="0" stopColor={glow.color} stopOpacity={0.42} />
            <stop offset="1" stopColor={glow.color} stopOpacity={0} />
          </radialGradient>
        ))}
      </defs>
      {glows.map((glow, index) => {
        const [x, y, depth] = project(camera, glow.at);
        return (
          <circle key={index} cx={x} cy={y} r={(glow.radius * 9) / depth} fill={`url(#room-glow-${index})`} style={{ mixBlendMode: 'screen' }} />
        );
      })}
    </svg>
  );
};
