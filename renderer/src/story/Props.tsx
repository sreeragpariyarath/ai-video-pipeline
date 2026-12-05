import React from 'react';
import { Easing } from 'remotion';
import { Block, type Vec3 } from '../proof/Blocks';
import { PALETTE } from '../proof/anim';

export type PropKind = 'database' | 'screen' | 'coins' | 'users' | 'globe';
export const PROP_X = 2.2;

const rise = (frame: number, from: number, length = 18) => Easing.out(Easing.back(1.6))(Math.max(0, Math.min(1, (frame - from) / length)));
const TONES = [PALETTE.teal, PALETTE.hot, PALETTE.amber, '#a58bf0', '#7dffb0'];

/** A server rack: stacked drives with blinking lights. */
const Database: React.FC<{ frame: number; t: number }> = ({ frame, t }) => (
  <>
    {[0, 1, 2, 3].map((i) => {
      const g = rise(frame, t + i * 7);
      return (
        <group key={i} position={[0, 0.14 + 0.36 + i * 0.78 + (1 - g) * 2.5, 0]} scale={Math.max(0.001, g)}>
          <Block size={[2.8, 0.62, 1.5]} color="#2f3590" bevel={0.1} />
          <Block size={[2.5, 0.12, 0.06]} at={[0, 0.12, 0.76]} color={TONES[i % TONES.length]} glow={1.4} />
          {[0, 1, 2].map((d) => (
            <Block key={d} size={[0.14, 0.14, 0.06]} at={[-1.0 + d * 0.28, -0.14, 0.76]} color={(frame + d * 9 + i * 5) % 40 < 20 ? '#7dffb0' : '#1d6b4a'} glow={(frame + d * 9 + i * 5) % 40 < 20 ? 1.8 : 0} />
          ))}
        </group>
      );
    })}
    {/* Data blocks drifting out of the stack */}
    {Array.from({ length: 7 }, (_, i) => {
      const age = (frame * 0.012 + i / 7) % 1;
      const angle = i * 0.9 + frame * 0.01;
      return (
        <Block key={i} size={[0.22, 0.22, 0.22]} at={[Math.cos(angle) * (1.9 + age), 0.9 + age * 2.6, Math.sin(angle) * 0.9 + 0.4]} color={TONES[i % TONES.length]} glow={1.3 * (1 - age)} bevel={0.06} />
      );
    })}
  </>
);

/** A TV showing rows of coloured thumbnails that scroll by. */
const Screen: React.FC<{ frame: number; t: number }> = ({ frame, t }) => {
  const g = rise(frame, t, 22);
  return (
    <group scale={Math.max(0.001, g)} position={[0, 0, 0]}>
      <Block size={[0.5, 0.7, 0.8]} at={[0, 0.35, 0]} color="#2a2f7c" bevel={0.1} />
      <Block size={[3.9, 2.4, 0.22]} at={[0, 1.9, 0]} color="#e9dcc6" bevel={0.1} />
      <Block size={[3.62, 2.12, 0.05]} at={[0, 1.9, 0.12]} color="#140c20" />
      {[0, 1].map((row) =>
        [0, 1, 2, 3].map((col) => {
          const scroll = ((frame * 0.02 + row * 0.35) % 1) * 0.9;
          const x = -1.35 + col * 0.92 - scroll * (row ? -0.25 : 0.25);
          return <Block key={`${row}${col}`} size={[0.78, 0.56, 0.04]} at={[x, 2.25 - row * 0.8, 0.16]} color={TONES[(row * 4 + col) % TONES.length]} glow={0.9} />;
        }),
      )}
      <Block size={[0.5, 0.5, 0.04]} at={[0, 1.2, 0.16]} color={PALETTE.hot} glow={1.7} bevel={0.15} />
    </group>
  );
};

/** Coin stacks that grow one after another. */
const Coins: React.FC<{ frame: number; t: number }> = ({ frame, t }) => (
  <>
    {[0, 1, 2, 3].map((col) => {
      const count = 4 + col * 3;
      return Array.from({ length: count }, (_, level) => {
        const g = rise(frame, t + col * 9 + level * 2, 10);
        return <Block key={`${col}${level}`} size={[1.0, 0.16, 1.0]} at={[-1.9 + col * 1.3, 0.22 + level * 0.19 + (1 - g) * 1.4, 0]} color={level % 2 ? '#ffc933' : '#ffb000'} glow={level === count - 1 ? 0.5 : 0} bevel={0.07} />;
      });
    })}
  </>
);

/** A crowd of little people that light up one by one. */
const Users: React.FC<{ frame: number; t: number }> = ({ frame, t }) => (
  <>
    {Array.from({ length: 10 }, (_, i) => {
      const g = rise(frame, t + i * 4, 14);
      const x = -2.2 + (i % 5) * 1.1;
      const z = i < 5 ? 0.5 : -0.7;
      const lit = g > 0.2;
      return (
        <group key={i} position={[x, 0.14 + (1 - g) * 1.5, z]} scale={Math.max(0.001, g)}>
          <Block size={[0.62, 0.8, 0.45]} at={[0, 0.4, 0]} color={lit ? TONES[i % TONES.length] : '#2a2f7c'} bevel={0.14} />
          <Block size={[0.5, 0.5, 0.5]} at={[0, 1.05, 0]} color="#f8f4ef" bevel={0.14} />
        </group>
      );
    })}
  </>
);

/** A planet with markers that pop up around it. */
const Globe: React.FC<{ frame: number; t: number }> = ({ frame, t }) => {
  const g = rise(frame, t, 24);
  const spin = frame * 0.012;
  return (
    <group position={[0, 2.1, 0]} scale={Math.max(0.001, g)}>
      <mesh rotation={[0.3, spin, 0]} castShadow>
        <sphereGeometry args={[1.5, 40, 28]} />
        <meshStandardMaterial color="#2d6fd8" roughness={0.7} />
      </mesh>
      <mesh rotation={[0.3, spin, 0]}>
        <sphereGeometry args={[1.53, 24, 16]} />
        <meshStandardMaterial color="#000" emissive="#6ae6ff" emissiveIntensity={0.5} wireframe toneMapped={false} />
      </mesh>
      {Array.from({ length: 9 }, (_, i) => {
        const lat = Math.asin(((i * 37) % 17) / 8.5 - 1) * 0.9;
        const lon = i * 2.4 + spin;
        const shown = rise(frame, t + 10 + i * 5, 10);
        const p: Vec3 = [Math.cos(lat) * Math.sin(lon) * 1.62, Math.sin(lat) * 1.62, Math.cos(lat) * Math.cos(lon) * 1.62];
        return Math.cos(lat) * Math.cos(lon) > -0.15 ? <Block key={i} size={[0.2, 0.2, 0.2]} at={p} color={PALETTE.hot} glow={2 * shown} bevel={0.05} /> : null;
      })}
    </group>
  );
};

export const PropScene: React.FC<{ kind: PropKind; frame: number; start: number }> = ({ kind, frame, start }) => {
  const t = start + 12;
  return (
    <group position={[PROP_X, 0, 0]}>
      <Block size={[5.6, 0.14, 2.6]} at={[0, 0.07, 0]} color="#232a6e" bevel={0.06} />
      {kind === 'database' ? <Database frame={frame} t={t} /> : null}
      {kind === 'screen' ? <Screen frame={frame} t={t} /> : null}
      {kind === 'coins' ? <Coins frame={frame} t={t} /> : null}
      {kind === 'users' ? <Users frame={frame} t={t} /> : null}
      {kind === 'globe' ? <Globe frame={frame} t={t} /> : null}
    </group>
  );
};

const KEYWORDS: Array<[PropKind, RegExp]> = [
  ['database', /\b(databases?|data|records?|catalogs?|librar(?:y|ies)|titles|servers?|storage|archive)\b/gi],
  ['coins', /\b(price|prices|cost|costs|dollars?|money|revenue|profits?|billions?|cash|pay|paid|cheap|cheaper|expensive|\$)\b/gi],
  ['users', /\b(subscribers?|users?|people|customers?|households?|audience|viewers?|members?|fans)\b/gi],
  ['globe', /\b(worldwide|global|world|countries|country|international|planet)\b/gi],
  ['screen', /\b(netflix|streaming|stream|videos?|tv|shows?|movies?|films?|watch|episodes?)\b/gi],
];

/** Picks the 3D prop that best matches what a scene is talking about. */
export const propFor = (text: string): PropKind | null => {
  let best: PropKind | null = null;
  let top = 0;
  for (const [kind, pattern] of KEYWORDS) {
    const hits = (text.match(pattern) ?? []).length;
    if (hits > top) { top = hits; best = kind; }
  }
  return best;
};
