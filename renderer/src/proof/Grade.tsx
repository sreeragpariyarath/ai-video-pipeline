import { useLayoutEffect, useMemo } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import {
  BloomEffect,
  DepthOfFieldEffect,
  EffectComposer,
  EffectPass,
  HueSaturationEffect,
  RenderPass,
  ToneMappingEffect,
  ToneMappingMode,
  VignetteEffect,
} from 'postprocessing';
import { HalfFloatType, Vector3 } from 'three';

/**
 * Depth of field, glow and colour grade. Built synchronously and drawn once per
 * Remotion frame, so even a single still has every effect applied.
 */
export const Grade: React.FC<{ focus: Vector3 }> = ({ focus }) => {
  const gl = useThree((state) => state.gl);
  const scene = useThree((state) => state.scene);
  const camera = useThree((state) => state.camera);
  const size = useThree((state) => state.size);

  const { composer, depth } = useMemo(() => {
    const result = new EffectComposer(gl, { frameBufferType: HalfFloatType, multisampling: 4 });
    const depthOfField = new DepthOfFieldEffect(camera, { worldFocusRange: 3.4, bokehScale: 3.6, height: 720 });
    depthOfField.target = new Vector3();
    result.addPass(new RenderPass(scene, camera));
    result.addPass(new EffectPass(camera, depthOfField));
    result.addPass(
      new EffectPass(
        camera,
        new BloomEffect({ intensity: 0.95, luminanceThreshold: 0.85, luminanceSmoothing: 0.2, mipmapBlur: true, radius: 0.72 }),
        new ToneMappingEffect({ mode: ToneMappingMode.ACES_FILMIC }),
        new HueSaturationEffect({ saturation: 0.1 }),
        new VignetteEffect({ offset: 0.22, darkness: 0.66 }),
      ),
    );
    return { composer: result, depth: depthOfField };
  }, [gl, scene, camera]);

  useLayoutEffect(() => {
    composer.setSize(size.width, size.height, false);
  }, [composer, size.width, size.height]);

  useLayoutEffect(() => () => composer.dispose(), [composer]);

  // A positive priority replaces the default render with the composed one.
  useFrame(() => {
    depth.target?.copy(focus);
    composer.render(1 / 30);
  }, 1);
  return null;
};
