import React, { useMemo } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { ThreeCanvas } from '@remotion/three';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { PerspectiveCamera, Vector3 } from 'three';
import { Block, type Vec3 } from '../proof/Blocks';
import { Grade } from '../proof/Grade';
import { Dust, Floor, RoomSet, Rug } from '../proof/Set';
import { PALETTE } from '../proof/anim';
import { RobotModel } from '../proof/RobotModel';
import { robotAt } from './poses';
import { at, ease, FPS, sceneAt, wordFrame } from './time';

type Shot = { from: Vec3; to: Vec3; look: Vec3; lookTo?: Vec3; fov: number; focus: Vec3 };

/** One unhurried camera move per scene. */
const SHOTS: Shot[] = [
  { from: [-1.5, 2.1, 8.2], to: [0.15, 1.35, 5.9], look: [0.3, 1.55, 0], lookTo: [0.55, 1.65, 0], fov: 34, focus: [-0.75, 1.6, 0.9] },
  { from: [-0.5, 2.1, 7.9], to: [0.8, 1.75, 7.1], look: [0.35, 1.8, 0], fov: 36, focus: [0, 1.4, 0.3] },
  { from: [0.2, 2.7, 2.7], to: [1.05, 2.25, 1.3], look: [1.0, 2.0, -2.55], lookTo: [1.3, 2.0, -2.55], fov: 36, focus: [2.15, 2.0, -2.55] },
  { from: [1.4, 1.5, 7.8], to: [-0.2, 1.8, 7.2], look: [0.3, 1.8, 0], fov: 36, focus: [0, 1.3, 0.3] },
  { from: [-0.2, 1.1, 5.1], to: [0.15, 1.85, 6.9], look: [0.5, 1.7, 0], lookTo: [0.55, 1.65, 0], fov: 35, focus: [-0.75, 1.6, 0.9] },
];

const shotAt = (frame: number) => {
  const { index, start, end } = sceneAt(frame);
  const shot = SHOTS[index];
  const t = ease((frame - start) / (end - start));
  const blend = (a: Vec3, b: Vec3) => new Vector3(a[0], a[1], a[2]).lerp(new Vector3(b[0], b[1], b[2]), t);
  return {
    position: blend(shot.from, shot.to),
    target: blend(shot.look, shot.lookTo ?? shot.look),
    fov: shot.fov,
    focus: new Vector3(...shot.focus),
  };
};

const Rig: React.FC<{ frame: number }> = ({ frame }) => {
  const camera = useThree((state) => state.camera) as PerspectiveCamera;
  useFrame(() => {
    const shot = shotAt(frame);
    camera.position.copy(shot.position);
    camera.lookAt(shot.target);
    camera.fov = shot.fov;
    camera.updateProjectionMatrix();
  });
  return null;
};

/** Pops in with a small overshoot at a given frame. */
const Pop: React.FC<{ frame: number; from: number; at: Vec3; children: React.ReactNode }> = ({ frame, from, at: position, children }) => {
  const t = Math.max(0, Math.min(1, (frame - from) / 12));
  const scale = t === 0 ? 0.0001 : 1 + Math.sin(t * Math.PI) * 0.18 - (1 - ease(t));
  return (
    <group position={position} scale={Math.max(0.0001, scale)}>
      {children}
    </group>
  );
};

const Cross: React.FC<{ frame: number; from: number }> = ({ frame, from }) => {
  const grow = ease((frame - from) / 9);
  if (frame < from) return null;
  return (
    <group position={[0, 0, 0.55]}>
      {[0.7, -0.7].map((angle) => (
        <Block key={angle} size={[2.1 * grow + 0.01, 0.13, 0.1]} rotation={[0, 0, angle]} color={PALETTE.red} glow={2.6} />
      ))}
    </group>
  );
};

const CameraProp: React.FC = () => (
  <>
    <Block size={[1.2, 0.78, 0.55]} color="#e9dcc6" bevel={0.1} />
    <Block size={[0.42, 0.52, 0.4]} at={[0.78, 0, 0]} color="#2a1a1a" bevel={0.08} />
    <Block size={[0.12, 0.36, 0.28]} at={[1.02, 0, 0]} color={PALETTE.teal} glow={1.6} />
    <Block size={[0.42, 0.42, 0.2]} at={[-0.28, 0.6, 0]} color="#3a2422" bevel={0.18} />
    <Block size={[0.42, 0.42, 0.2]} at={[0.24, 0.6, 0]} color="#3a2422" bevel={0.18} />
    <Block size={[0.14, 0.14, 0.04]} at={[-0.34, 0.14, 0.3]} color={PALETTE.hot} glow={2.4} />
  </>
);

const EditorProp: React.FC = () => (
  <>
    <Block size={[1.75, 1.25, 0.14]} color="#e9dcc6" bevel={0.08} />
    <Block size={[1.58, 1.0, 0.02]} at={[0, -0.05, 0.08]} color="#140c0c" />
    <Block size={[0.9, 0.34, 0.02]} at={[-0.25, 0.18, 0.1]} color="#0d3b34" glow={1.2} />
    {[
      [-0.45, -0.16, 0.55, PALETTE.hot],
      [0.22, -0.16, 0.62, PALETTE.amber],
      [-0.15, -0.3, 0.95, PALETTE.teal],
      [-0.35, -0.44, 0.7, PALETTE.cream],
    ].map(([x, y, width, color]) => (
      <Block key={`${x}${y}`} size={[width as number, 0.09, 0.02]} at={[x as number, y as number, 0.1]} color={color as string} glow={1.3} />
    ))}
    <Block size={[0.035, 0.52, 0.02]} at={[0.05, -0.3, 0.12]} color={PALETTE.cream} glow={2} />
  </>
);

/** Six bars, one for each word of "Every word lands on the beat". */
const BeatBars: React.FC<{ frame: number }> = ({ frame }) => (
  <>
    {[14, 15, 16, 17, 18, 19].map((word, index) => {
      const since = frame - wordFrame(word);
      const grow = ease(since / 10);
      const height = 0.16 + (0.3 + index * 0.27) * grow;
      return (
        <Block
          key={word}
          size={[0.38, height, 0.38]}
          at={[0.05 + index * 0.55, height / 2, 0.1]}
          color={since < 0 ? '#3b1c18' : index === 5 ? PALETTE.red : PALETTE.teal}
          glow={since < 0 ? 0 : 1.1 + Math.exp(-since / 8) * 1.6}
          bevel={0.06}
        />
      );
    })}
  </>
);

/** A bare stage for the title-card style scenes. */
const StageSet: React.FC<{ frame: number }> = ({ frame }) => (
  <>
    <Floor />
    <Rug />
    <Dust frame={frame} />
    {Array.from({ length: 11 }, (_, index) => (
      <Block
        key={index}
        size={[0.07, 1.2 + ((index * 5) % 4) * 0.55, 0.07]}
        at={[-6.5 + index * 1.3, 1.7 + (index % 3) * 0.35, -5.5]}
        color={index % 4 === 1 ? PALETTE.amber : PALETTE.red}
        glow={1.5}
      />
    ))}
  </>
);

const World: React.FC<{ frame: number }> = ({ frame }) => {
  const { index, start } = sceneAt(frame);
  const focus = useMemo(() => shotAt(frame).focus, [frame]);
  const onStage = index === 1 || index === 3;
  return (
    <>
      <color attach="background" args={[PALETTE.black]} />
      <fog attach="fog" args={[PALETTE.black, 9, 19]} />
      <Rig frame={frame} />
      <hemisphereLight args={['#ffe2c4', '#1a0805', 0.65]} />
      <spotLight position={[-3.8, 6.2, 4.8]} angle={0.62} penumbra={0.85} intensity={200} color="#ffe6c8" castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0004} />
      <spotLight position={[3.6, 3.6, -2.2]} angle={0.8} penumbra={0.7} intensity={48} color="#ff1830" />
      <pointLight position={[-4.8, 2.6, -2.4]} color="#ff5a2f" intensity={9} distance={7} />
      {/* A cool fill keeps the set from turning into a single red mass. */}
      <pointLight position={[4.5, 2.8, 2.5]} color="#4ad8ff" intensity={7} distance={9} />
      {onStage ? (
        <StageSet frame={frame} />
      ) : (
        <RoomSet frame={index === 2 ? Math.round((frame - start) * 0.55) : frame} playAt={wordFrame(4)} playUntil={at(5.8)} />
      )}
      {index === 1 ? (
        <>
          <Pop frame={frame} from={wordFrame(8) - 4} at={[0.55, 1.2, 0]}>
            <group rotation={[0, -0.25 + Math.sin(frame / 30) * 0.12, 0]}>
              <CameraProp />
            </group>
            <Cross frame={frame} from={wordFrame(8) + Math.round(0.45 * FPS)} />
          </Pop>
          <Pop frame={frame} from={wordFrame(10) - 4} at={[3.0, 1.2, 0]}>
            <group rotation={[0, -0.3 + Math.sin(frame / 34) * 0.1, 0]}>
              <EditorProp />
            </group>
            <Cross frame={frame} from={wordFrame(11) + Math.round(0.35 * FPS)} />
          </Pop>
        </>
      ) : null}
      {index === 3 ? <BeatBars frame={frame} /> : null}
      {index !== 2 ? <RobotModel frame={frame} {...robotAt(frame)} /> : null}
      <Grade focus={focus} />
    </>
  );
};

export const Scene3D: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  return (
    <ThreeCanvas width={width} height={height} shadows="soft" flat camera={{ fov: 35, near: 0.1, far: 60, position: [0, 2, 7] }} style={{ position: 'absolute', inset: 0 }}>
      <World frame={frame} />
    </ThreeCanvas>
  );
};
