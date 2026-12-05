import React, { useMemo } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { ThreeCanvas } from '@remotion/three';
import { AbsoluteFill, Audio, Easing, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { PerspectiveCamera, Vector3 } from 'three';
import { Block, type Vec3 } from '../proof/Blocks';
import { Grade } from '../proof/Grade';
import { RobotModel, type Pose } from '../proof/RobotModel';
import { Dust, Floor, RoomSet, Rug, Wall } from '../proof/Set';
import { keys, PALETTE } from '../proof/anim';
import { PROP_X, PropScene, propFor, type PropKind } from './Props';
import { CHART_X, ChartScene, layoutOf, parseValue, type Graphic } from './Charts';

export type Story = {
  durationSeconds: number;
  audio: string;
  scenes: Array<{ start: number; type: string; graphic?: Graphic | null; onScreen: Array<{ text: string; role: string }> }>;
  words: Array<{ text: string; start: number; scene: number }>;
};
export type StoryProps = { story: Story };

const FPS = 30;
const at = (seconds: number) => Math.round(seconds * FPS);
const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
const ease = (t: number) => Easing.inOut(Easing.cubic)(Math.max(0, Math.min(1, t)));
const BLACK = '"Segoe UI Black", "Arial Black", sans-serif';

export const storyFrames = (story: Story) => at(story.durationSeconds);

const sceneAt = (story: Story, frame: number) => {
  const starts = story.scenes.map((scene) => at(scene.start));
  let index = 0;
  starts.forEach((start, scene) => { if (frame >= start) index = scene; });
  return { index, start: starts[index], end: starts[index + 1] ?? storyFrames(story) };
};

type Shot = { from: Vec3; to: Vec3; look: Vec3; fov: number; focus: Vec3 };
const SHOTS: Shot[] = [
  { from: [-1.5, 2.1, 8.2], to: [0.15, 1.35, 5.9], look: [0.4, 1.6, 0], fov: 34, focus: [-0.75, 1.6, 0.9] },
  { from: [-0.5, 2.1, 7.9], to: [0.8, 1.75, 7.1], look: [0.35, 1.8, 0], fov: 36, focus: [0, 1.4, 0.3] },
  { from: [1.4, 1.5, 7.8], to: [-0.2, 1.8, 7.2], look: [0.3, 1.8, 0], fov: 36, focus: [0, 1.3, 0.3] },
  { from: [-0.2, 1.1, 5.1], to: [0.15, 1.85, 6.9], look: [0.5, 1.7, 0], fov: 35, focus: [-0.75, 1.6, 0.9] },
];

const CHART_SHOT: Shot = { from: [CHART_X - 0.9, 2.5, 9.6], to: [CHART_X - 0.4, 2.35, 8.6], look: [CHART_X - 0.4, 1.7, 0], fov: 36, focus: [CHART_X, 1.7, 0] };

const PROP_SHOT: Shot = { from: [PROP_X - 1.0, 2.4, 9.8], to: [PROP_X - 0.5, 2.3, 8.8], look: [PROP_X - 0.6, 1.6, 0], fov: 36, focus: [PROP_X, 1.6, 0] };

/** Which 3D prop (if any) a scene shows. The first and last scenes stay in the room with the robot. */
const propOf = (story: Story, index: number): PropKind | null => {
  if (index === 0 || index === story.scenes.length - 1 || story.scenes[index].graphic) return null;
  return propFor(story.words.filter((word) => word.scene === index).map((word) => word.text).join(' '));
};

const shotFor = (story: Story, frame: number) => {
  const { index, start, end } = sceneAt(story, frame);
  const shot = story.scenes[index].graphic ? CHART_SHOT : propOf(story, index) ? PROP_SHOT : SHOTS[index % SHOTS.length];
  const t = ease((frame - start) / (end - start));
  return { position: new Vector3(...shot.from).lerp(new Vector3(...shot.to), t), target: new Vector3(...shot.look), fov: shot.fov, focus: shot.focus };
};

const Rig: React.FC<{ story: Story; frame: number }> = ({ story, frame }) => {
  const camera = useThree((state) => state.camera) as PerspectiveCamera;
  useFrame(() => {
    const shot = shotFor(story, frame);
    camera.position.copy(shot.position);
    camera.lookAt(shot.target);
    camera.fov = shot.fov;
    camera.updateProjectionMatrix();
  });
  return null;
};

/** Screen position (in 1920x1080 pixels) of a point in the 3D world. */
const toScreen = (story: Story, frame: number, point: Vec3) => {
  const shot = shotFor(story, frame);
  const camera = new PerspectiveCamera(shot.fov, 16 / 9, 0.1, 60);
  camera.position.copy(shot.position);
  camera.lookAt(shot.target);
  camera.updateMatrixWorld();
  camera.updateProjectionMatrix();
  const v = new Vector3(...point).project(camera);
  return { x: ((v.x + 1) / 2) * 1920, y: ((1 - v.y) / 2) * 1080 };
};

/** Frame at which each datum is first spoken, so its shape grows as the narrator says it. */
const datumStarts = (story: Story, scene: number, graphic: Graphic) => {
  const words = story.words.filter((word) => word.scene === scene);
  return graphic.data.map((datum, i) => {
    const digits = datum.value_text.replace(/[^0-9.]/g, '');
    const hit = words.find((word) => digits && word.text.replace(/[^0-9.]/g, '').includes(digits));
    return hit ? at(hit.start) - 6 : at(story.scenes[scene].start) + 16 + i * 8;
  });
};

const StageSet: React.FC<{ frame: number; bare?: boolean }> = ({ frame, bare }) => (
  <>
    <Floor />
    <Wall />
    <Rug />
    <Dust frame={frame} />
    {(bare ? [] : [-5.2, -3.1, 3.4, 5.5]).map((x, i) => (
      <Block key={x} size={[0.9, 0.9, 0.9]} at={[x, 0.45, -3 - (i % 2)]} color={['#ffc933', '#ff5a6a', '#6ae6ff', '#a58bf0'][i]} bevel={0.14} />
    ))}
  </>
);

const REST: Pose = {
  x: -0.75, y: 0, z: 0.55, turn: 0.15, squash: 1, leftLift: 0.18, rightLift: 0.2,
  swing: 0, bend: 0.25, headTilt: 0, headTurn: 0, mood: 'open',
};

/** The robot waves on the first scene and hops on each scene's key word. */
const robotPose = (story: Story, frame: number): Pose => {
  const { index, start } = sceneAt(story, frame);
  const f = frame - start;
  const key = keyWord(story, index);
  const hit = key ? at(key.start) - start : 40;
  const pose: Pose = { ...REST, mood: frame % 83 < 4 ? 'blink' : 'open', x: index % 2 ? -1.9 : -0.75 };
  if (story.scenes[index].graphic || propOf(story, index)) {
    return { ...pose, x: -1.9, z: 0.9, turn: 0.55, rightLift: 1.5 + Math.sin(f * 0.1) * 0.08, headTilt: Math.sin(f / 25) * 0.08, bend: 0.1, mood: f > 40 ? 'happy' : pose.mood };
  }
  const turn = keys(f, [[0, index % 2 ? 0.55 : -0.2], [20, 0.2], [hit - 8, 0.2], [hit + 8, 0.7], [hit + 40, 0.2]]);
  return {
    ...pose,
    turn,
    y: keys(f, [[hit - 12, 0], [hit - 3, 0], [hit + 8, 0.6], [hit + 19, 0]]),
    squash: keys(f, [[hit - 12, 1], [hit - 3, 0.82], [hit + 5, 1.12], [hit + 14, 1]]),
    rightLift: index === 0 && f < 70 ? 2.2 + Math.sin(f * 0.38) * 0.3 : keys(f, [[hit - 6, 0.2], [hit + 8, 2.1], [hit + 45, 0.3]]),
    mood: f >= hit && f < hit + 50 ? 'happy' : pose.mood,
  };
};

/** The word the scene is about: the longest one, or a number. */
const keyWord = (story: Story, scene: number) => {
  const words = story.words.filter((word) => word.scene === scene);
  const clean = (text: string) => text.replace(/[^\p{L}\p{N}%$]/gu, '');
  return words.reduce<(typeof words)[number] | undefined>((best, word) => {
    const score = (/\d/.test(word.text) ? 20 : 0) + clean(word.text).length;
    return !best || score > (/\d/.test(best.text) ? 20 : 0) + clean(best.text).length ? word : best;
  }, undefined);
};

const World: React.FC<{ story: Story; frame: number }> = ({ story, frame }) => {
  const { index, start } = sceneAt(story, frame);
  const graphic = story.scenes[index].graphic;
  const focus = useMemo(() => new Vector3(...shotFor(story, frame).focus), [index]);
  return (
    <>
      <color attach="background" args={[PALETTE.black]} />
      <fog attach="fog" args={[PALETTE.black, 12, 26]} />
      <Rig story={story} frame={frame} />
      <hemisphereLight args={['#cdd6ff', '#7a5f7e', 1.35]} />
      <spotLight position={[-3.8, 6.2, 4.8]} angle={0.62} penumbra={0.85} intensity={300} color="#fff0dc" castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0004} />
      <spotLight position={[3.6, 3.6, -2.2]} angle={0.8} penumbra={0.7} intensity={70} color="#b58cff" />
      <pointLight position={[-4.8, 2.6, -2.4]} color="#ffb060" intensity={14} distance={8} />
      <pointLight position={[4.5, 2.8, 2.5]} color="#7fb8ff" intensity={12} distance={10} />
      {graphic ? (
        <>
          <StageSet frame={frame} bare />
          <ChartScene graphic={graphic} frame={frame} start={start} starts={datumStarts(story, index, graphic)} />
        </>
      ) : propOf(story, index) ? (
        <>
          <StageSet frame={frame} bare />
          <PropScene kind={propOf(story, index) as PropKind} frame={frame} start={start} />
        </>
      ) : index % 2 === 0 ? <RoomSet frame={frame - start} playAt={999999} playUntil={0} /> : <StageSet frame={frame} />}
      <RobotModel frame={frame} {...robotPose(story, frame)} />
      <Grade focus={focus} />
    </>
  );
};

/** Narration words wrapped into lines; the key word is set large in colour. */
const Captions: React.FC<{ story: Story }> = ({ story }) => {
  const frame = useCurrentFrame();
  const { index, start, end } = sceneAt(story, frame);
  const graphic = story.scenes[index].graphic;
  if (graphic) return <ChartOverlay story={story} graphic={graphic} scene={index} start={start} end={end} />;
  const words = story.words.filter((word) => word.scene === index);
  const key = keyWord(story, index);
  const lines: typeof words[] = [[]];
  words.forEach((word) => {
    const line = lines[lines.length - 1];
    const alone = word === key || line.includes(key as (typeof words)[number]);
    if (line.length && (alone || (line.map((w) => w.text).join(' ') + ' ' + word.text).length > 16)) lines.push([word]);
    else line.push(word);
  });
  const tint = [PALETTE.hot, PALETTE.amber, PALETTE.teal][index % 3];
  const leave = end >= storyFrames(story) ? 0 : interpolate(frame, [end - 12, end - 5], [0, 1], clamp);
  const onProp = propOf(story, index) !== null;
  const x = onProp ? 110 : index % 2 ? 110 : 960;
  return (
    <>
      <AbsoluteFill style={{ background: `radial-gradient(ellipse 40% 48% at ${((x + 380) / 1920) * 100}% 45%, rgba(20,24,70,.42), transparent 100%)` }} />
      <div style={{ position: 'absolute', left: x, top: onProp ? 50 : 540 - lines.length * 60, opacity: 1 - leave, transform: `translateX(${-leave * 70}px)` }}>
        {lines.map((line, row) => (
          <div key={row} style={{ display: 'flex', gap: 24, alignItems: 'baseline', whiteSpace: 'nowrap' }}>
            {line.map((word) => <CaptionWord key={word.start} text={word.text} start={at(word.start)} hero={word === key} tint={tint} fit={Math.min(onProp ? 110 : 150, 900 / (word.text.length * 0.66))} small={onProp} />)}
          </div>
        ))}
      </div>
    </>
  );
};

const ChartOverlay: React.FC<{ story: Story; graphic: Graphic; scene: number; start: number; end: number }> = ({ story, graphic, scene, start, end }) => {
  const frame = useCurrentFrame();
  const starts = datumStarts(story, scene, graphic);
  const layout = layoutOf(graphic);
  const leave = end >= storyFrames(story) ? 0 : interpolate(frame, [end - 12, end - 5], [0, 1], clamp);
  const text = (value: string, x: number, y: number, size: number, color: string, opacity = 1) => (
    <div style={{ position: 'absolute', left: x, top: y, transform: 'translate(-50%, -50%)', fontFamily: BLACK, fontSize: size, color, opacity, whiteSpace: 'nowrap', textShadow: '0 4px 0 rgba(25,18,80,.6), 0 0 24px rgba(20,24,70,.6)' }}>{value}</div>
  );
  const bars = graphic.kind === 'bar_chart' || graphic.kind === 'line_graph';
  const progress = Math.max(0, Math.min(1, (frame - starts[0]) / 40));
  const single = graphic.data[0];
  const number = parseValue(single.value_text);
  const shown = (() => {
    const t = single.value_text;
    const prefix = /^[$€£]/.exec(t)?.[0] ?? '';
    const suffix = /(%|[KMBT])\s*$/i.exec(t)?.[0] ?? '';
    const base = parseFloat(t.replace(/[^0-9.\-]/g, '')) || 0;
    const decimals = (t.split('.')[1] ?? '').replace(/\D/g, '').length;
    return `${prefix}${(base * Math.min(1, progress * 1.2)).toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}${suffix}`;
  })();
  void number;
  return (
    <AbsoluteFill style={{ opacity: 1 - leave }}>
      <div style={{ position: 'absolute', left: 960, top: 90, transform: 'translateX(-50%)', fontFamily: BLACK, fontSize: 66, color: '#fff', textAlign: 'center', opacity: interpolate(frame - start, [4, 14], [0, 1], clamp), textShadow: '0 5px 0 rgba(25,18,80,.6)' }}>
        {graphic.title}
      </div>
      {bars
        ? graphic.data.map((datum, i) => {
            const base = toScreen(story, frame, [layout[i].x, -0.05, 0.9]);
            const top = toScreen(story, frame, [layout[i].x, graphic.kind === 'line_graph' ? 0.3 + layout[i].top * 0.75 + 0.45 : layout[i].top + 0.45, 0.1]);
            const shownAt = interpolate(frame, [starts[i] + 14, starts[i] + 24], [0, 1], clamp);
            return (
              <React.Fragment key={datum.label}>
                {text(datum.label, base.x, base.y + 24, Math.min(40, 330 / Math.max(5, datum.label.length)), '#fff', shownAt)}
                {text(datum.value_text, top.x, top.y, 46, PALETTE.amber, shownAt)}
              </React.Fragment>
            );
          })
        : null}
      {graphic.kind === 'percentage_ring' ? (() => { const c = toScreen(story, frame, [CHART_X, 1.95, 0.3]); return <>{text(shown, c.x, c.y, 120, PALETTE.teal)}{text(single.label, c.x, c.y + 95, 38, '#fff')}</>; })() : null}
      {graphic.kind === 'progress_bar' ? (() => { const c = toScreen(story, frame, [CHART_X, 2.5, 0.3]); return <>{text(shown, c.x, c.y, 110, PALETTE.teal)}{text(single.label, c.x, c.y + 85, 38, '#fff')}</>; })() : null}
      {graphic.kind === 'number_counter' ? (() => { const c = toScreen(story, frame, [CHART_X, 3.2, 0.3]); return <>{text(shown, c.x, c.y, 170, PALETTE.amber)}{text(single.label, c.x, c.y + 120, 44, '#fff')}</>; })() : null}
    </AbsoluteFill>
  );
};

const CaptionWord: React.FC<{ text: string; start: number; hero: boolean; tint: string; fit: number; small?: boolean }> = ({ text, start, hero, tint, fit, small }) => {
  const frame = useCurrentFrame();
  const age = frame - start + 2;
  const rise = spring({ frame: age, fps: FPS, config: { damping: 16, stiffness: 120, mass: 0.7 } });
  return (
    <span
      style={{
        display: 'inline-block', fontFamily: BLACK, lineHeight: 1.1,
        fontSize: hero ? fit : small ? 66 : 84, color: hero ? tint : '#ffffff', textTransform: hero ? 'uppercase' : 'none',
        opacity: age < 0 ? 0 : interpolate(age, [0, 7], [0, 1], clamp),
        filter: `blur(${interpolate(age, [0, 9], [14, 0], clamp)}px)`,
        transform: `translateY(${(1 - rise) * 44}px) scale(${1 + (1 - rise) * 0.2})`,
        textShadow: '0 5px 0 rgba(25,18,80,.55), 0 0 26px rgba(20,24,70,.55)',
      }}
    >
      {text}
    </span>
  );
};

export const StoryVideo: React.FC<StoryProps> = ({ story }) => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const total = storyFrames(story);
  const fade = interpolate(frame, [0, 12, total - 18, total - 1], [1, 0, 0, 1], clamp);
  return (
    <AbsoluteFill style={{ backgroundColor: PALETTE.black, overflow: 'hidden' }}>
      <Audio src={staticFile(story.audio)} />
      <ThreeCanvas width={width} height={height} shadows="soft" flat camera={{ fov: 35, near: 0.1, far: 60, position: [0, 2, 7] }} style={{ position: 'absolute', inset: 0 }}>
        <World story={story} frame={frame} />
      </ThreeCanvas>
      <Captions story={story} />
      <AbsoluteFill style={{ background: PALETTE.black, opacity: fade }} />
    </AbsoluteFill>
  );
};
