import React from 'react';
import { AbsoluteFill, Audio, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { Captions, COLORS, wordFrame } from './Captions';
import { Finish, Flash, PixelWipe, Sparks } from './Effects';
import { Mascot, type Pose } from './Mascot';
import { VoxelRoom, type Camera } from './VoxelRoom';
import timings from './timings.json';

const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
const mix = (from: number, to: number, t: number) => from + (to - from) * t;
const ease = (t: number) => 1 - (1 - t) ** 3;

/** Frame progress through a scene, 0 to 1. */
const through = (frame: number, start: number, end: number) =>
  interpolate(frame, [start, end], [0, 1], clamp);

const cameraBetween = (a: Camera, b: Camera, t: number): Camera => ({
  x: mix(a.x, b.x, t), y: mix(a.y, b.y, t), z: mix(a.z, b.z, t),
  yaw: mix(a.yaw, b.yaw, t), pitch: mix(a.pitch, b.pitch, t), focal: mix(a.focal, b.focal, t),
});

/** Picks the latest pose whose word has been spoken. */
const usePose = (steps: Array<[number, Pose]>): { pose: Pose; poseSince: number } => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  let current = { pose: steps[0][1], poseSince: wordFrame(steps[0][0], fps) };
  steps.forEach(([word, pose]) => {
    const since = wordFrame(word, fps);
    if (frame >= since) current = { pose, poseSince: since };
  });
  return current;
};

const Hook: React.FC<{ end: number }> = ({ end }) => {
  const frame = useCurrentFrame();
  const pose = usePose([[0, 'idle'], [4, 'point']]);
  const t = ease(through(frame, 0, end));
  const camera = cameraBetween(
    { x: -3.2, y: 4.6, z: -4.4, yaw: 0.2, pitch: 0.17, focal: 1250 },
    { x: -0.6, y: 3.9, z: -2.2, yaw: 0.04, pitch: 0.14, focal: 1350 },
    t,
  );
  return (
    <AbsoluteFill>
      <VoxelRoom camera={camera} />
      <AbsoluteFill style={{ background: 'linear-gradient(90deg, transparent 36%, rgba(8,8,24,.74) 62%)' }} />
      <Mascot {...pose} frame={frame} x={mix(450, 520, t)} y={990} height={mix(560, 640, t)} />
      <Captions
        style={{ left: 960, top: 150 }}
        lines={[
          [{ at: 0 }, { at: 1, style: 'strong', size: 82 }],
          [{ at: 2 }, { at: 3 }],
          [{ at: 4, style: 'mint', size: 170, text: 'video' }],
          [{ at: 5, size: 80 }],
          [{ at: 6, style: 'punch', size: 240, tilt: -4 }],
        ]}
      />
    </AbsoluteFill>
  );
};

const Crossed: React.FC<{ word: number; label: 'camera' | 'app'; x: number }> = ({ word, label, x }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const since = frame - wordFrame(word, fps);
  if (since < 0) return null;
  const pop = spring({ frame: since, fps, config: { damping: 11, stiffness: 190, mass: 0.6 } });
  const slash = through(since, 6, 12);
  return (
    <svg
      viewBox="0 0 32 32"
      shapeRendering="crispEdges"
      style={{ position: 'absolute', left: x, top: 640, width: 300, height: 300, transform: `scale(${pop})` }}
    >
      {label === 'camera' ? (
        <g fill={COLORS.white}>
          <rect x="4" y="10" width="18" height="14" />
          <path d="M22 15 L29 11 V23 L22 19 Z" />
          <rect x="7" y="6" width="5" height="4" />
          <rect x="15" y="6" width="5" height="4" />
          <rect x="10" y="14" width="6" height="6" fill={COLORS.ink} />
        </g>
      ) : (
        <g fill={COLORS.white}>
          <rect x="3" y="6" width="26" height="21" />
          <rect x="5" y="11" width="22" height="7" fill={COLORS.ink} />
          <rect x="6" y="20" width="9" height="2" fill={COLORS.coral} />
          <rect x="16" y="20" width="10" height="2" fill="#4a5a96" />
          <rect x="9" y="23" width="13" height="2" fill="#2fae7c" />
          <rect x="14" y="10" width="1" height="16" fill={COLORS.ink} />
        </g>
      )}
      <line x1="3" y1="29" x2={3 + 27 * slash} y2={29 - 26 * slash} stroke={COLORS.coral} strokeWidth="3.4" opacity={slash > 0 ? 1 : 0} />
    </svg>
  );
};

const Card: React.FC<{ start: number; end: number }> = ({ start, end }) => {
  const frame = useCurrentFrame();
  const pose = usePose([[7, 'think'], [9, 'point']]);
  const t = through(frame, start, end);
  return (
    <AbsoluteFill style={{ background: 'radial-gradient(circle at 28% 52%, #8b6bff 0%, #4b2fb0 34%, #1c0f4a 82%)' }}>
      <Sparks color="#ffd36b" />
      <AbsoluteFill style={{ transform: `scale(${1 + t * 0.06})` }}>
        <Mascot {...pose} frame={frame} x={390} y={930} height={610} />
        <Captions
          style={{ left: 760, top: 130 }}
          lines={[
            [{ at: 7, style: 'strong', size: 100, text: 'NO' }, { at: 8, style: 'punch', size: 190, text: 'camera.' }],
            [{ at: 9, style: 'strong', size: 100, text: 'NO' }, { at: 10, style: 'outline', size: 120, text: 'EDITING' }],
            [{ at: 11, style: 'punch', size: 190, text: 'app.', tilt: -3 }],
          ]}
        />
        <Crossed word={8} label="camera" x={1080} />
        <Crossed word={10} label="app" x={1450} />
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

const BeatMeter: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const first = wordFrame(14, fps);
  if (frame < first) return null;
  return (
    <div style={{ position: 'absolute', left: 1030, top: 770, display: 'flex', gap: 18, alignItems: 'flex-end' }}>
      {[14, 15, 16, 17, 18, 19].map((word, index) => {
        const lit = frame >= wordFrame(word, fps);
        const hit = lit ? Math.exp(-(frame - wordFrame(word, fps)) / 5) : 0;
        return (
          <div
            key={word}
            style={{
              width: 92,
              height: 54 + index * 22 + hit * 46,
              background: lit ? (word === 19 ? COLORS.coral : COLORS.mint) : 'rgba(124,247,212,.12)',
              border: `4px solid ${COLORS.mint}`,
              boxShadow: lit ? `0 0 ${20 + hit * 50}px ${word === 19 ? COLORS.coral : COLORS.mint}` : 'none',
            }}
          />
        );
      })}
    </div>
  );
};

const Code: React.FC<{ start: number; end: number }> = ({ start, end }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pose = usePose([[12, 'point'], [16, 'idle'], [19, 'cheer']]);
  const t = ease(through(frame, start, end));
  const camera = cameraBetween(
    { x: 0.5, y: 3.4, z: 1.6, yaw: 0, pitch: 0.05, focal: 1450 },
    { x: 2.6, y: 3.9, z: 0.1, yaw: -0.19, pitch: 0.12, focal: 1380 },
    t,
  );
  const lift = ease(through(frame, wordFrame(14, fps) - 6, wordFrame(14, fps) + 4));
  return (
    <AbsoluteFill>
      <VoxelRoom camera={camera} codeProgress={through(frame, start, wordFrame(17, fps))} blur={1.2} />
      <AbsoluteFill style={{ background: 'linear-gradient(90deg, transparent 38%, rgba(8,8,24,.78) 66%)' }} />
      <Mascot {...pose} frame={frame} x={330} y={1010} height={500} />
      <div style={{ opacity: 1 - lift, position: 'absolute', inset: 0 }}>
        <Captions
          style={{ left: 1080, top: 300 }}
          lines={[
            [{ at: 12, size: 90 }],
            [{ at: 13, style: 'scramble', size: 220, text: 'code.' }],
          ]}
        />
      </div>
      <Captions
        style={{ left: 1030, top: 180 }}
        lines={[
          [{ at: 14, style: 'strong', size: 96 }, { at: 15, size: 96 }],
          [{ at: 16, style: 'mint', size: 150 }],
          [{ at: 17 }, { at: 18 }, { at: 19, style: 'punch', size: 180, tilt: -4 }],
        ]}
      />
      <BeatMeter />
    </AbsoluteFill>
  );
};

const Outro: React.FC<{ start: number; end: number }> = ({ start, end }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pose = usePose([[20, 'idle'], [23, 'think'], [26, 'cheer']]);
  const t = ease(through(frame, start, end));
  const camera = cameraBetween(
    { x: -1.2, y: 3.2, z: -1.2, yaw: -0.02, pitch: 0.08, focal: 1500 },
    { x: -0.2, y: 4.4, z: -4.6, yaw: 0.02, pitch: 0.16, focal: 1300 },
    t,
  );
  const tag = spring({ frame: frame - wordFrame(26, fps) - 18, fps, config: { damping: 13 } });
  const since = frame - wordFrame(26, fps) - 12;
  const jump = since > 0 ? Math.abs(Math.sin(since / 7)) * 70 * Math.exp(-since / 60) : 0;
  const push = 1 + through(frame, wordFrame(25, fps), end) * 0.07;
  return (
    <AbsoluteFill style={{ transform: `scale(${push})` }}>
      <VoxelRoom camera={camera} codeProgress={1} blur={7} />
      <AbsoluteFill style={{ background: 'rgba(8,6,26,.5)' }} />
      <Sparks color={COLORS.mint} />
      <Mascot {...pose} frame={frame} x={410} y={960 - jump} height={620} />
      <Captions
        style={{ left: 790, top: 190 }}
        lines={[
          [{ at: 20 }, { at: 21 }, { at: 22 }],
          [{ at: 23, style: 'strong', size: 100 }, { at: 24 }],
          [{ at: 25, style: 'punch', size: 270, tilt: -4 }],
          [{ at: 26, style: 'scramble', size: 210, text: 'test.' }],
        ]}
      />
      <div
        style={{
          position: 'absolute', left: 800, top: 955, transform: `scale(${Math.max(0, tag)})`, transformOrigin: 'left center',
          padding: '16px 30px', background: COLORS.mint, color: COLORS.ink,
          fontFamily: 'Consolas, monospace', fontSize: 34, fontWeight: 700,
        }}
      >
        STYLE TEST · VERSION 1
      </div>
    </AbsoluteFill>
  );
};

export const STYLE_TEST_SECONDS = timings.durationSeconds;

export const StyleTest: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  // Cut slightly before the first word of each scene so it lands on the new picture.
  const cut = (seconds: number) => Math.round(seconds * fps) - 3;
  const card = cut(timings.scenes.card);
  const code = cut(timings.scenes.code);
  const outro = cut(timings.scenes.outro);
  const kick = [card, code, outro].reduce(
    (total, at) => total + (frame >= at ? 0.07 * Math.exp(-(frame - at) / 4) : 0),
    0,
  );

  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.ink, overflow: 'hidden' }}>
      <Audio src={staticFile('styletest/mix.wav')} />
      <AbsoluteFill style={{ transform: `scale(${1 + kick})` }}>
        {frame < card ? <Hook end={card} />
          : frame < code ? <Card start={card} end={code} />
            : frame < outro ? <Code start={code} end={outro} />
              : <Outro start={outro} end={durationInFrames} />}
      </AbsoluteFill>
      <Finish />
      <PixelWipe cut={card} />
      <Flash cut={code} />
      <PixelWipe cut={outro} />
    </AbsoluteFill>
  );
};
