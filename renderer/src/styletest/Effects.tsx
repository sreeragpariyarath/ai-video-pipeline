import React from 'react';
import { AbsoluteFill, interpolate, random, useCurrentFrame } from 'remotion';

const COLUMNS = 16;
const ROWS = 9;
const PALETTE = ['#14102b', '#7cf7d4', '#ff5d73', '#ffc857', '#fbf8ef', '#37306b'];
export const WIPE_HALF = 8;

/** Pixel blocks that fully cover the screen on the cut frame, then clear. */
export const PixelWipe: React.FC<{ cut: number }> = ({ cut }) => {
  const frame = useCurrentFrame();
  const offset = frame - cut;
  if (Math.abs(offset) > WIPE_HALF) return null;
  const coverage = 1 - Math.abs(offset) / WIPE_HALF;

  return (
    <AbsoluteFill>
      {Array.from({ length: COLUMNS * ROWS }, (_, index) => {
        // Blocks sweep left to right with some scatter.
        const order = ((index % COLUMNS) / COLUMNS) * 0.5 + random(`wipe-${cut}-${index}`) * 0.45;
        const threshold = offset <= 0 ? order : 0.95 - order;
        if (coverage <= threshold && offset !== 0) return null;
        const tone = random(`tone-${cut}-${index}-${Math.floor(frame / 3)}`);
        return (
          <div
            key={index}
            style={{
              position: 'absolute',
              left: (index % COLUMNS) * 120,
              top: Math.floor(index / COLUMNS) * 120,
              width: 121,
              height: 121,
              background: PALETTE[tone < 0.55 ? 0 : 1 + Math.floor(((tone - 0.55) / 0.45) * 5)],
            }}
          />
        );
      })}
    </AbsoluteFill>
  );
};

export const Flash: React.FC<{ cut: number }> = ({ cut }) => {
  const frame = useCurrentFrame();
  const opacity = interpolate(frame, [cut - 4, cut, cut + 9], [0, 1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  return opacity > 0 ? <AbsoluteFill style={{ background: '#fffaf0', opacity }} /> : null;
};

export const Finish: React.FC = () => (
  <AbsoluteFill
    style={{ background: 'radial-gradient(ellipse at 50% 46%, transparent 48%, rgba(4,3,14,.72) 100%)' }}
  />
);

export const Sparks: React.FC<{ color: string }> = ({ color }) => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill>
      {Array.from({ length: 36 }, (_, index) => {
        const size = 5 + Math.floor(random(`size-${index}`) * 3) * 4;
        const travel = (random(`y-${index}`) * 1180 - frame * (1 + random(`speed-${index}`) * 2)) % 1180;
        return (
          <div
            key={index}
            style={{
              position: 'absolute',
              left: random(`x-${index}`) * 1920,
              top: travel < 0 ? travel + 1180 : travel,
              width: size,
              height: size,
              background: color,
              opacity: 0.2 + random(`alpha-${index}`) * 0.5,
              boxShadow: `0 0 14px ${color}`,
            }}
          />
        );
      })}
    </AbsoluteFill>
  );
};
