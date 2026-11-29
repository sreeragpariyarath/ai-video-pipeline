import React, { useMemo } from 'react';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

export type Vec3 = [number, number, number];

/** A bevelled box, so edges catch the light. */
export const Block: React.FC<{
  size: Vec3;
  at?: Vec3;
  color: string;
  glow?: number;
  roughness?: number;
  bevel?: number;
  rotation?: Vec3;
  shadow?: boolean;
}> = ({ size, at = [0, 0, 0], color, glow = 0, roughness = 0.62, bevel = 0.035, rotation, shadow = true }) => {
  const geometry = useMemo(
    () => new RoundedBoxGeometry(size[0], size[1], size[2], 3, Math.min(bevel, Math.min(...size) / 2.2)),
    [size[0], size[1], size[2], bevel],
  );
  return (
    <mesh position={at} rotation={rotation} geometry={geometry} castShadow={shadow && !glow} receiveShadow={!glow}>
      {glow ? (
        // Values above 1 are what the bloom pass picks up.
        <meshStandardMaterial color="#000000" emissive={color} emissiveIntensity={glow} toneMapped={false} />
      ) : (
        <meshStandardMaterial color={color} roughness={roughness} metalness={0.08} />
      )}
    </mesh>
  );
};
