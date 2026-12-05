import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';

/** Things drifting over a picture. Positions come from the item's number, so renders repeat exactly. */
const W = 1080;
const H = 1920;
export const EFFECTS = ['sparkles', 'dust', 'embers', 'snow', 'glow'] as const;
export type Effect = (typeof EFFECTS)[number];

const rand = (seed: number, i: number) => {
  const v = Math.sin(seed * 127.1 + i * 311.7) * 43758.5453;
  return v - Math.floor(v);
};
const wrap = (v: number, span: number) => ((v % span) + span) % span;
const useTime = () => useCurrentFrame() / useVideoConfig().fps;

const Drift: React.FC<{ count: number; colour: string; speed: number; size: number; seed: number; rise?: boolean }> = ({ count, colour, speed, size, seed, rise = true }) => {
  const time = useTime();
  return (
    <g>
      {Array.from({ length: count }, (_, i) => {
        const x = rand(seed, i) * W + Math.sin(time * 0.8 + i) * 28;
        const travel = wrap(rand(seed + 1, i) * H + time * (speed + (i % 5) * 8), H + 80);
        const y = rise ? H - travel : travel - 40;
        return <circle key={i} cx={x} cy={y} r={size + (i % 3) * size * 0.5} fill={colour} opacity={0.3 + Math.sin(time * 2 + i * 2.3) * 0.25} />;
      })}
    </g>
  );
};

export const Effects: React.FC<{ names: Effect[] }> = ({ names }) => {
  const time = useTime();
  const set = new Set(names);
  return (
    <>
      {set.has('glow') && (
        <div style={{ position: 'absolute', inset: 0, mixBlendMode: 'soft-light', opacity: 0.55 + Math.sin(time * 1.3) * 0.15, background: 'radial-gradient(circle at 80% 18%, #ffd27a 0%, rgba(255,170,80,0) 55%)' }} />
      )}
      <svg width="100%" height="100%" viewBox={`0 0 ${W} ${H}`} style={{ position: 'absolute', inset: 0, filter: 'blur(1.4px)' }}>
        {set.has('sparkles') && <Drift count={22} colour="#fff3b0" speed={26} size={3} seed={11} />}
        {set.has('dust') && <Drift count={30} colour="#ffffff" speed={14} size={2.2} seed={21} />}
        {set.has('embers') && <Drift count={24} colour="#ff9a3c" speed={70} size={3.2} seed={31} />}
        {set.has('snow') && <Drift count={40} colour="#ffffff" speed={60} size={3.5} seed={41} rise={false} />}
      </svg>
    </>
  );
};
