import React from 'react';
import { Block } from './Blocks';
import { PALETTE } from './anim';

const BODY = '#f8f4ef';
const DARK = '#2a1a1a';
const JOINT = '#4a3c40';

/** Shoulder angles: z raises the arm sideways, x swings it forward. */
const Arm: React.FC<{ side: -1 | 1; lift: number; swing: number; bend: number }> = ({ side, lift, swing, bend }) => (
  <group position={[side * 0.52, 1.02, 0]} rotation={[swing, 0, side * lift]}>
    <Block size={[0.2, 0.2, 0.2]} color={PALETTE.red} bevel={0.08} />
    <Block size={[0.15, 0.38, 0.15]} at={[side * 0.04, -0.24, 0]} color={JOINT} />
    <group position={[side * 0.04, -0.43, 0]} rotation={[-bend, 0, 0]}>
      <Block size={[0.15, 0.32, 0.15]} at={[0, -0.15, 0]} color={JOINT} />
      <Block size={[0.28, 0.26, 0.28]} at={[0, -0.39, 0]} color={BODY} bevel={0.07} />
    </group>
  </group>
);

export type Mood = 'open' | 'blink' | 'happy' | 'wow';

const Face: React.FC<{ mood: Mood }> = ({ mood }) => {
  const eye = (x: number) => {
    if (mood === 'happy') {
      return (
        <group key={x} position={[x, 0.03, 0.502]}>
          <Block size={[0.08, 0.08, 0.02]} at={[-0.075, -0.03, 0]} color={PALETTE.teal} glow={2.6} />
          <Block size={[0.08, 0.08, 0.02]} at={[0, 0.045, 0]} color={PALETTE.teal} glow={2.6} />
          <Block size={[0.08, 0.08, 0.02]} at={[0.075, -0.03, 0]} color={PALETTE.teal} glow={2.6} />
        </group>
      );
    }
    const size: [number, number, number] =
      mood === 'blink' ? [0.19, 0.04, 0.02] : mood === 'wow' ? [0.22, 0.27, 0.02] : [0.18, 0.2, 0.02];
    return <Block key={x} size={size} at={[x, 0.03, 0.502]} color={PALETTE.teal} glow={2.6} />;
  };
  return (
    <>
      {[-0.24, 0.24].map(eye)}
      <Block
        size={mood === 'wow' ? [0.12, 0.12, 0.02] : [0.2, 0.045, 0.02]}
        at={[0, -0.19, 0.502]}
        color={PALETTE.teal}
        glow={2.2}
      />
    </>
  );
};

export type Pose = {
  x: number; y: number; z: number; turn: number; squash: number; leftLift: number; rightLift: number;
  swing: number; bend: number; headTilt: number; headTurn: number; mood: Mood;
};

export const RobotModel: React.FC<Pose & { frame: number }> = ({
  frame, x, y, z, turn, squash, leftLift, rightLift, swing, bend, headTilt, headTurn, mood,
}) => {
  const idle = Math.sin(frame / 8) * 0.025;
  const stretch = 1 / Math.sqrt(squash);
  return (
      <group position={[x, y + 0.05, z]} rotation={[0, turn, 0]} scale={[stretch, squash, stretch]}>
        {[-1, 1].map((side) => (
          <group key={side} position={[side * 0.23, 0, 0]}>
            <Block size={[0.19, 0.35, 0.19]} at={[0, 0.3, 0]} color={JOINT} />
            <Block size={[0.34, 0.17, 0.46]} at={[0, 0.085, 0.06]} color={PALETTE.red} bevel={0.06} />
          </group>
        ))}
        <group position={[0, idle, 0]}>
          <Block size={[0.82, 0.72, 0.6]} at={[0, 0.8, 0]} color={BODY} bevel={0.13} roughness={0.4} />
          <Block size={[0.84, 0.13, 0.62]} at={[0, 0.54, 0]} color={PALETTE.red} />
          <Block size={[0.3, 0.24, 0.04]} at={[0, 0.88, 0.3]} color={DARK} />
          <Block size={[0.12, 0.09, 0.03]} at={[0, 0.88, 0.325]} color={PALETTE.hot} glow={2 + Math.sin(frame / 5)} />
          <Arm side={-1} lift={leftLift} swing={0} bend={0.25} />
          <Arm side={1} lift={rightLift} swing={swing} bend={bend} />
          <group position={[0, 1.22, 0]} rotation={[0, headTurn, headTilt]}>
            <Block size={[0.2, 0.14, 0.2]} at={[0, 0, 0]} color={JOINT} />
            <group position={[0, 0.54, 0]}>
              <Block size={[1.3, 0.98, 0.96]} color={BODY} bevel={0.24} roughness={0.38} />
              <Block size={[1.04, 0.68, 0.06]} at={[0, -0.02, 0.465]} color="#0c1416" bevel={0.03} roughness={0.15} />
              <Face mood={mood} />
              {[-1, 1].map((side) => (
                <Block key={side} size={[0.17, 0.44, 0.44]} at={[side * 0.71, -0.02, 0]} color={PALETTE.red} bevel={0.08} />
              ))}
              <Block size={[0.07, 0.3, 0.07]} at={[0, 0.62, 0]} color={JOINT} />
              <Block size={[0.19, 0.19, 0.19]} at={[0, 0.83, 0]} color={PALETTE.hot} glow={3.4} bevel={0.08} />
            </group>
          </group>
        </group>
      </group>
  );
};
