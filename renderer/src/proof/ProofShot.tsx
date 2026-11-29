import React from 'react';
import { CameraMotionBlur } from '@remotion/motion-blur';
import { AbsoluteFill, Audio, interpolate, random, spring, staticFile, useCurrentFrame } from 'remotion';
import { Stage } from './Stage';
import { CUT_CLOSE, CUT_DIVE, CUT_MADE, CUT_VIDEO, FPS, PALETTE, shake } from './anim';
import timings from '../styletest/timings.json';

const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
const CONDENSED = 'Impact, "Arial Narrow", sans-serif';
const BLACK = '"Segoe UI Black", "Arial Black", sans-serif';

const Word: React.FC<{
  index: number;
  x: number;
  y: number;
  size: number;
  hero?: boolean;
  color?: string;
  tilt?: number;
  until: number;
  text?: string;
}> = ({ index, x, y, size, hero = false, color = PALETTE.cream, tilt = 0, until, text }) => {
  const frame = useCurrentFrame();
  const start = Math.round(timings.words[index].start * FPS) - 1;
  if (frame < start || frame >= until) return null;
  const age = frame - start;
  const slam = spring({ frame: age, fps: FPS, config: { damping: 13, stiffness: 220, mass: 0.55 } });
  const leave = interpolate(frame, [until - 4, until], [0, 1], clamp);
  const value = text ?? timings.words[index].text;
  return (
    <div
      style={{
        position: 'absolute',
        left: x,
        top: y,
        fontFamily: hero ? CONDENSED : BLACK,
        fontSize: size,
        lineHeight: 1,
        color,
        whiteSpace: 'nowrap',
        textTransform: hero ? 'uppercase' : 'none',
        opacity: Math.min(1, age / 2) * (1 - leave),
        filter: `blur(${(1 - Math.min(1, age / 4)) * 14 + leave * 18}px)`,
        transformOrigin: '0% 60%',
        transform: [
          `translate(${(1 - slam) * (hero ? 0 : 70) - leave * 160}px, ${(1 - slam) * (hero ? -30 : 46)}px)`,
          `scale(${1 + (1 - slam) * (hero ? 0.9 : 0.2) + age * 0.0012})`,
          `rotate(${tilt}deg)`,
        ].join(' '),
        textShadow: hero
          ? `0 0 38px rgba(255,30,55,.65), 0 10px 0 #4a0009, 0 22px 40px rgba(0,0,0,.7)`
          : '0 5px 0 rgba(0,0,0,.45), 0 0 34px rgba(0,0,0,.85)',
      }}
    >
      {value}
    </div>
  );
};

const Grain: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ opacity: 0.09, mixBlendMode: 'overlay' }}>
      <svg width="100%" height="100%">
        <filter id="proof-grain">
          <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed={Math.floor(random(`g${frame}`) * 999)} />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <rect width="100%" height="100%" filter="url(#proof-grain)" />
      </svg>
    </AbsoluteFill>
  );
};

/** Short bright or red hit on a cut. */
const Hit: React.FC<{ at: number; color: string; strength: number }> = ({ at, color, strength }) => {
  const frame = useCurrentFrame();
  const opacity = interpolate(frame, [at - 1, at, at + 6], [0, strength, 0], clamp);
  return opacity > 0 ? <AbsoluteFill style={{ background: color, opacity, mixBlendMode: 'screen' }} /> : null;
};

const Burst: React.FC<{ at: number }> = ({ at }) => {
  const frame = useCurrentFrame();
  const offset = frame - at;
  if (offset < -3 || offset > 3) return null;
  const coverage = 0.5 * (1 - Math.abs(offset) / 4);
  return (
    <AbsoluteFill>
      {Array.from({ length: 144 }, (_, index) =>
        random(`burst-${at}-${index}-${frame}`) < coverage ? (
          <div
            key={index}
            style={{
              position: 'absolute', left: (index % 16) * 120, top: Math.floor(index / 16) * 120, width: 120, height: 120,
              background: [PALETTE.red, '#5a0610', PALETTE.black, PALETTE.cream][Math.floor(random(`c${index}${frame}`) * 4)],
            }}
          />
        ) : null)}
    </AbsoluteFill>
  );
};

export const ProofShot: React.FC = () => {
  const frame = useCurrentFrame();
  const quake = shake(frame, CUT_MADE, 22);
  return (
    <AbsoluteFill style={{ backgroundColor: PALETTE.black, overflow: 'hidden' }}>
      <Audio src={staticFile('styletest/proof.wav')} />
      <AbsoluteFill style={{ transform: 'scale(1.015)' }}>
        <CameraMotionBlur samples={9} shutterAngle={110}>
          <Stage />
        </CameraMotionBlur>
      </AbsoluteFill>
      {/* Quiet the set behind the captions. */}
      {frame < CUT_VIDEO || (frame >= CUT_MADE && frame < CUT_CLOSE) ? (
        <AbsoluteFill
          style={{ background: 'radial-gradient(ellipse 36% 44% at 75% 36%, rgba(8,2,1,.82), rgba(8,2,1,.5) 55%, transparent 100%)' }}
        />
      ) : null}
      <AbsoluteFill style={{ transform: `translate(${quake}px, ${quake * 0.6}px)` }}>
        <Word index={0} x={1180} y={130} size={104} until={CUT_VIDEO} />
        <Word index={1} x={1175} y={245} size={150} hero color={PALETTE.hot} tilt={-3} until={CUT_VIDEO} />
        <Word index={2} x={1190} y={425} size={92} until={CUT_VIDEO} />
        <Word index={3} x={1420} y={425} size={92} until={CUT_VIDEO} />
        <Word index={4} x={90} y={690} size={290} hero tilt={-5} until={CUT_MADE} />
        <Word index={5} x={1120} y={250} size={110} until={CUT_CLOSE} />
        <Word index={6} x={985} y={390} size={300} hero color={PALETTE.hot} tilt={-6} until={CUT_CLOSE} />
      </AbsoluteFill>
      <Burst at={CUT_VIDEO} />
      <Hit at={CUT_VIDEO} color="#ffd9c2" strength={0.65} />
      <Hit at={CUT_MADE} color={PALETTE.red} strength={0.45} />
      <Burst at={CUT_CLOSE} />
      <Hit at={CUT_CLOSE} color="#ffd9c2" strength={0.35} />
      <Hit at={CUT_DIVE} color={PALETTE.red} strength={0.35} />
      <Hit at={119} color="#c8fff0" strength={1} />
      <Grain />
    </AbsoluteFill>
  );
};
