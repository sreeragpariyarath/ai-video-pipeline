import React from 'react';
import { random } from 'remotion';
import { Block } from './Blocks';
import { CUT_MADE, CUT_VIDEO, keys, PALETTE, snap } from './anim';

const pick = <T,>(list: T[], seed: string): T => list[Math.floor(random(seed) * list.length)];

export const Floor: React.FC = () => (
  <>
    {Array.from({ length: 16 }, (_, column) =>
      Array.from({ length: 7 }, (_, row) => (
        <Block
          key={`${column}-${row}`}
          size={[0.78, 0.2, 2.35]}
          at={[-6.4 + column * 0.8, -0.1, -5 + row * 2.4 + (column % 2) * 1.1]}
          color={pick(['#6c4a43', '#62423b', '#765249', '#5a3d36'], `floor-${column}-${row}`)}
          roughness={0.5}
        />
      )))}
  </>
);

export const Wall: React.FC = () => (
  <>
    {Array.from({ length: 24 }, (_, index) => (
      <Block
        key={index}
        size={[0.62, 8, 0.3]}
        at={[-7.6 + index * 0.66, 3.8, -4.6 - (index % 2) * 0.09]}
        color={pick(['#2c3670', '#303b76', '#29326a'], `wall-${index}`)}
      />
    ))}
  </>
);

export const Rug: React.FC = () => (
  <>
    {Array.from({ length: 22 * 14 }, (_, index) => {
      const x = (index % 22) - 10.5;
      const z = Math.floor(index / 22) - 6.5;
      const radius = Math.hypot(x / 11, z / 7);
      if (radius > 1) return null;
      const ring = radius > 0.82 || (radius > 0.48 && radius < 0.6);
      return (
        <Block
          key={index}
          size={[0.19, 0.045, 0.19]}
          at={[-0.5 + x * 0.19, 0.02, 0.5 + z * 0.19]}
          color={ring ? '#2f2a78' : pick(['#5b4fc4', '#6a5ad0', '#4f45b5'], `rug-${index}`)}
          bevel={0.015}
          roughness={0.9}
        />
      );
    })}
  </>
);

const Shelf: React.FC<{ x: number; y: number }> = ({ x, y }) => {
  let offset = 0.12;
  const books: React.ReactNode[] = [];
  for (let index = 0; offset < 2.1; index += 1) {
    const seed = `book-${x}-${y}-${index}`;
    const width = 0.11 + random(`${seed}-w`) * 0.12;
    const height = 0.42 + random(`${seed}-h`) * 0.35;
    books.push(
      <Block
        key={index}
        size={[width, height, 0.38]}
        at={[x + offset + width / 2, y + 0.07 + height / 2, -4.12]}
        color={pick(['#ff5a6a', '#ffc933', '#5ab8e6', '#6fd49a', '#f6efe2', '#a58bf0', '#e8884a'], seed)}
        bevel={0.02}
      />,
    );
    offset += width + 0.025;
  }
  return (
    <>
      <Block size={[2.4, 0.12, 0.55]} at={[x + 1.15, y, -4.15]} color="#d9965a" />
      <Block size={[2.3, 0.03, 0.05]} at={[x + 1.15, y - 0.075, -3.9]} color="#ffb457" glow={1.6} />
      {books}
    </>
  );
};

type SetProps = { frame: number; playAt?: number; playUntil?: number };

const Desk: React.FC<SetProps> = ({ frame, playAt = CUT_VIDEO, playUntil = CUT_MADE }) => (
  <group position={[2.1, 0, -2.3]} rotation={[0, -0.28, 0]}>
    <Block size={[3.5, 0.18, 1.5]} at={[0, 1.05, 0]} color="#c98a4b" roughness={0.35} />
    {[[-1.6, -0.6], [1.6, -0.6], [-1.6, 0.6], [1.6, 0.6]].map(([x, z]) => (
      <Block key={`${x}${z}`} size={[0.16, 1, 0.16]} at={[x, 0.5, z]} color="#8a5630" />
    ))}
    {/* Monitor */}
    <Block size={[0.5, 0.08, 0.4]} at={[0, 1.18, -0.25]} color="#15100f" />
    <Block size={[0.16, 0.35, 0.12]} at={[0, 1.34, -0.33]} color="#15100f" />
    <Block size={[2.1, 1.25, 0.14]} at={[0, 2.08, -0.35]} color="#26233a" roughness={0.3} />
    <Block size={[1.94, 1.09, 0.02]} at={[0, 2.08, -0.27]} color="#0f3a55" glow={1.2} />
    {Array.from({ length: 9 }, (_, row) => {
      const typed = Math.max(0, Math.min(1, (frame - 8 - row * 7) / 9));
      const width = (0.35 + random(`code-${row}`) * 1.05) * typed;
      const indent = (row % 3) * 0.14;
      return width > 0.02 ? (
        <Block
          key={row}
          size={[width, 0.05, 0.01]}
          at={[-0.84 + indent + width / 2, 2.5 - row * 0.105, -0.25]}
          color={[PALETTE.teal, PALETTE.cream, PALETTE.hot, PALETTE.amber][row % 4]}
          glow={2.2}
          bevel={0.004}
        />
      ) : null;
    })}
    {/* A play button pops onto the screen on the word "video". */}
    {frame >= playAt && frame < playUntil ? (
      <group position={[0.05, 2.1, -0.2]} scale={keys(frame, [[playAt, 0.1], [playAt + 6, 1.15, snap], [playAt + 10, 1]])}>
        {Array.from({ length: 7 }, (_, column) => (
          <Block key={column} size={[0.075, 0.56 - column * 0.08, 0.05]} at={[-0.24 + column * 0.08, 0, 0]} color={PALETTE.red} glow={3} bevel={0.006} />
        ))}
      </group>
    ) : null}
    <Block size={[1.4, 0.07, 0.45]} at={[-0.1, 1.18, 0.35]} color="#d9cbb5" />
    {Array.from({ length: 30 }, (_, key) => (
      <Block
        key={key}
        size={[0.09, 0.05, 0.09]}
        at={[-0.7 + (key % 10) * 0.133, 1.235, 0.22 + Math.floor(key / 10) * 0.13]}
        color={key % 11 === 0 ? PALETTE.red : '#f3e8d6'}
        bevel={0.012}
      />
    ))}
    <Block size={[0.24, 0.32, 0.24]} at={[1.15, 1.3, 0.3]} color={PALETTE.red} bevel={0.07} />
    {/* Lamp */}
    <Block size={[0.4, 0.08, 0.4]} at={[-1.35, 1.18, 0]} color="#15100f" />
    <Block size={[0.07, 0.95, 0.07]} at={[-1.35, 1.65, 0]} color="#8a6a50" />
    <Block size={[0.62, 0.36, 0.55]} at={[-1.35, 2.22, 0]} color={PALETTE.amber} glow={2.4} bevel={0.09} />
    <pointLight position={[-1.35, 1.85, 0.2]} color="#ff9a3d" intensity={9} distance={6} />
    <pointLight position={[0, 2.1, 0.35]} color={PALETTE.teal} intensity={4.5} distance={5} />
  </group>
);

const Plant: React.FC = () => (
  <group position={[4.7, 0, -1.4]}>
    <Block size={[0.7, 0.65, 0.7]} at={[0, 0.33, 0]} color="#e8884a" />
    {Array.from({ length: 22 }, (_, index) => {
      const height = 0.75 + (index / 22) * 1.35;
      const spread = 0.55 * (1 - index / 30);
      return (
        <Block
          key={index}
          size={[0.28, 0.2, 0.28]}
          at={[(random(`leaf-x${index}`) - 0.5) * 2 * spread, height, (random(`leaf-z${index}`) - 0.5) * 2 * spread]}
          color={pick(['#35b373', '#46c986', '#2a9962'], `leaf-${index}`)}
        />
      );
    })}
  </group>
);

const WallArt: React.FC = () => (
  <>
    <Block size={[1.9, 2.5, 0.12]} at={[5.25, 3.3, -4.34]} color="#d9965a" />
    <Block size={[1.66, 2.26, 0.05]} at={[5.25, 3.3, -4.27]} color="#1c2358" />
    <mesh position={[5.5, 3.2, -4.12]} castShadow>
      <sphereGeometry args={[0.44, 28, 20]} />
      <meshStandardMaterial color="#ff9a6a" emissive="#ff7a55" emissiveIntensity={0.55} roughness={0.7} />
    </mesh>
    <Block size={[1.15, 0.05, 0.05]} at={[5.5, 3.12, -4.1]} color="#ffc9a8" rotation={[0, 0, -0.35]} />
    {[[4.7, 4.1], [5.9, 4.25], [4.85, 2.55], [5.95, 3.0], [5.05, 3.7]].map(([x, y]) => (
      <Block key={`${x}${y}`} size={[0.06, 0.06, 0.03]} at={[x, y, -4.2]} color="#fff3c9" glow={2} bevel={0.01} />
    ))}
    <Block size={[1.25, 1.55, 0.1]} at={[-0.7, 3.25, -4.38]} color="#d9965a" />
    <Block size={[1.05, 1.35, 0.04]} at={[-0.7, 3.25, -4.31]} color="#3a2f8a" />
    <Block size={[0.45, 0.45, 0.04]} at={[-0.7, 3.4, -4.28]} color={PALETTE.amber} glow={1.4} />
  </>
);

export const Dust: React.FC<{ frame: number }> = ({ frame }) => (
  <>
    {Array.from({ length: 34 }, (_, index) => (
      <Block
        key={index}
        size={[0.022, 0.022, 0.022]}
        at={[
          (random(`dx${index}`) - 0.5) * 11 + Math.sin(frame / 40 + index) * 0.2,
          ((random(`dy${index}`) * 4.5 + frame * (0.002 + random(`ds${index}`) * 0.006)) % 4.5) + 0.1,
          (random(`dz${index}`) - 0.5) * 8,
        ]}
        color={PALETTE.amber}
        glow={1.8}
        bevel={0.004}
      />
    ))}
  </>
);

export const RoomSet: React.FC<SetProps> = (props) => (
  <>
    <Floor />
    <Wall />
    <Rug />
    <Shelf x={-5.3} y={1.5} />
    <Shelf x={-5.3} y={2.7} />
    <Shelf x={-5.3} y={3.9} />
    <Shelf x={1.5} y={3.75} />
    <Desk {...props} />
    <Plant />
    <WallArt />
    <Dust frame={props.frame} />
  </>
);
