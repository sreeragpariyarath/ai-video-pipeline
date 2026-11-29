import React, { useMemo } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { ThreeCanvas } from '@remotion/three';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { PerspectiveCamera, Vector3 } from 'three';
import { Grade } from './Grade';
import { RoomSet } from './Set';
import { Robot } from './Robot';
import { CUT_CLOSE, CUT_DIVE, CUT_MADE, CUT_VIDEO, keys, PALETTE, shake, snap, whip } from './anim';

type Shot = { position: Vector3; target: Vector3; fov: number; focus: Vector3; roll: number };

/** Three angles, joined by fast whips, ending with a dive into the screen. */
export const cameraAt = (frame: number): Shot => {
  const k = (list: Parameters<typeof keys>[1]) => keys(frame, list);
  let position: [number, number, number];
  let target: [number, number, number];
  let fov: number;
  let roll = 0;
  let focus: [number, number, number] = [-0.75, 1.6, 0.9];

  if (frame < CUT_VIDEO) {
    position = [
      k([[0, -5.5], [15, -0.1, snap], [27, 0.1], [CUT_VIDEO, 2.6, whip]]),
      k([[0, 4.2], [15, 2.05, snap], [CUT_VIDEO, 1.95]]),
      k([[0, 10.5], [15, 6.4, snap], [27, 5.95], [CUT_VIDEO, 5.4, whip]]),
    ];
    target = [k([[0, 0], [15, 0.55, snap], [27, 0.6], [CUT_VIDEO, 3.6, whip]]), 1.45, 0];
    fov = k([[0, 46], [15, 34, snap], [CUT_VIDEO, 32]]);
    roll = k([[0, -0.12], [15, 0, snap]]);
  } else if (frame < CUT_MADE) {
    // The screen is the subject while "video" is spoken.
    position = [
      k([[CUT_VIDEO, -0.6], [CUT_VIDEO + 6, 0.9, snap], [CUT_MADE - 4, 1.25], [CUT_MADE, 3.4, whip]]),
      k([[CUT_VIDEO, 3.1], [CUT_VIDEO + 6, 2.35, snap], [CUT_MADE, 2.2]]),
      k([[CUT_VIDEO, 2.9], [CUT_VIDEO + 6, 1.5, snap], [CUT_MADE - 4, 0.95], [CUT_MADE, 0.9]]),
    ];
    target = [k([[CUT_VIDEO, 1.5], [CUT_VIDEO + 6, 2.1, snap], [CUT_MADE - 4, 2.15], [CUT_MADE, 4.6, whip]]), 1.88, -2.55];
    fov = 36;
    roll = k([[CUT_VIDEO, 0.12], [CUT_VIDEO + 7, 0.03, snap]]);
    focus = [2.15, 2.0, -2.55];
  } else if (frame < CUT_CLOSE) {
    position = [
      k([[CUT_MADE, 2.8], [CUT_MADE + 7, 0.55, snap], [CUT_CLOSE, 0.15]]),
      k([[CUT_MADE, 0.55], [CUT_MADE + 8, 0.8, snap], [CUT_CLOSE, 1.05]]),
      k([[CUT_MADE, 4.4], [CUT_MADE + 7, 6.5, snap], [CUT_CLOSE, 5.7]]),
    ];
    target = [
      k([[CUT_MADE, -0.6], [CUT_MADE + 7, 0.55, snap], [CUT_CLOSE, 0.5]]),
      k([[CUT_MADE, 1.9], [CUT_MADE + 9, 1.75, snap], [CUT_CLOSE, 1.65]]),
      0,
    ];
    fov = k([[CUT_MADE, 46], [CUT_MADE + 8, 36, snap], [CUT_CLOSE, 34]]);
    roll = k([[CUT_MADE, -0.09], [CUT_MADE + 10, -0.025, snap]]);
  } else if (frame < CUT_DIVE) {
    // Close-up on the face.
    position = [
      k([[CUT_CLOSE, 1.1], [CUT_CLOSE + 7, 0.35, snap], [CUT_DIVE, 0.15]]),
      k([[CUT_CLOSE, 1.2], [CUT_CLOSE + 7, 1.45, snap], [CUT_DIVE, 1.6]]),
      k([[CUT_CLOSE, 4.5], [CUT_CLOSE + 7, 3.6, snap], [CUT_DIVE, 3.15]]),
    ];
    target = [-0.3, 1.72, 0.5];
    fov = 32;
    roll = k([[CUT_CLOSE, 0.11], [CUT_CLOSE + 8, 0.045, snap]]);
    focus = [-0.7, 1.8, 1.0];
  } else {
    position = [
      k([[CUT_DIVE, -1.2], [CUT_DIVE + 6, -0.5, snap], [108, -0.2], [119, 1.75, whip]]),
      k([[CUT_DIVE, 1.9], [CUT_DIVE + 6, 1.65, snap], [119, 2.15, whip]]),
      k([[CUT_DIVE, 6.4], [CUT_DIVE + 6, 5.3, snap], [108, 4.8], [119, -1.5, whip]]),
    ];
    target = [
      k([[CUT_DIVE, 0.4], [108, 0.7], [119, 2.25, whip]]),
      k([[CUT_DIVE, 1.5], [119, 2.05, whip]]),
      k([[CUT_DIVE, 0], [108, -0.3], [119, -2.65, whip]]),
    ];
    fov = k([[CUT_DIVE, 38], [119, 28]]);
    if (frame > 108) focus = [2.2, 2.05, -2.6];
  }
  position[0] += shake(frame, 10, 0.05) + shake(frame, CUT_MADE, 0.09);
  position[1] += shake(frame, 10, 0.11) + shake(frame, CUT_MADE + 18, 0.1);
  return {
    position: new Vector3(...position),
    target: new Vector3(...target),
    focus: new Vector3(...focus),
    fov,
    roll,
  };
};

const Rig: React.FC<{ frame: number }> = ({ frame }) => {
  const camera = useThree((state) => state.camera) as PerspectiveCamera;
  useFrame(() => {
    const shot = cameraAt(frame);
    camera.position.copy(shot.position);
    camera.lookAt(shot.target);
    camera.rotateZ(shot.roll);
    camera.fov = shot.fov;
    camera.updateProjectionMatrix();
  });
  return null;
};

const World: React.FC<{ frame: number }> = ({ frame }) => {
  const focus = useMemo(() => cameraAt(frame).focus, [frame]);
  return (
    <>
      <color attach="background" args={[PALETTE.black]} />
      <fog attach="fog" args={[PALETTE.black, 9, 19]} />
      <Rig frame={frame} />
      <hemisphereLight args={['#ffcfa8', '#1a0504', 0.5]} />
      <spotLight
        position={[-3.8, 6.2, 4.8]}
        angle={0.62}
        penumbra={0.85}
        intensity={190}
        color="#ffd9b0"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0004}
      />
      {/* Red rim light separates the character from the wall. */}
      <spotLight position={[3.6, 3.6, -2.2]} angle={0.8} penumbra={0.7} intensity={65} color="#ff1830" />
      <pointLight position={[-4.8, 2.6, -2.4]} color="#ff3a1f" intensity={14} distance={7} />
      <RoomSet frame={frame} />
      <Robot frame={frame} />
      <Grade focus={focus} />
    </>
  );
};

export const Stage: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  return (
    <ThreeCanvas
      width={width}
      height={height}
      shadows="soft"
      flat
      camera={{ fov: 36, near: 0.1, far: 60, position: [0, 2, 7] }}
      style={{ position: 'absolute', inset: 0 }}
    >
      <World frame={frame} />
    </ThreeCanvas>
  );
};
