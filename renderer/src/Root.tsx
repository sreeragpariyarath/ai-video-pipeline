import React from 'react';
import { Composition } from 'remotion';
import { ScenePlanVideo } from './ScenePlanVideo';
import {
  assertScenePlan,
  framesForPlan,
  type ScenePlan,
  type VideoProps,
  videoProfileForFormat,
} from './sceneTypes';
import { StyleTest, STYLE_TEST_SECONDS } from './styletest/StyleTest';
import { ProofShot } from './proof/ProofShot';
import { PROOF_FRAMES } from './proof/anim';
import { FullVideo } from './full/FullVideo';
import { TOTAL_FRAMES } from './full/time';
import { StoryVideo, storyFrames, type StoryProps } from './story/StoryVideo';
import story from './story/story.json';
import { ShortVideo, shortFrames, type ShortProps } from './short/ShortVideo';
import short from './short/short.json';

const samplePlan: ScenePlan = {
  scene_plan_id: 'preview-plan',
  script_id: 'preview-script',
  research_id: 'preview-research',
  format: 'short',
  target_seconds: 6,
  planned_seconds: 6,
  created_at: '2026-11-23T00:00:00Z',
  scenes: [
    {
      scene_id: 'preview-scene-1',
      order: 1,
      scene_type: 'title',
      duration_seconds: 6,
      script_segment_ids: ['preview-segment-1'],
      narration_text: 'Every system has a hidden mechanism.',
      visual_description: 'A clean opening card with a calm, cinematic reveal.',
      composition: {
        layout: 'centered',
        alignment: 'center',
        hierarchy: 'text_first',
        viewport: 'static',
      },
      motion: { entrance: 'fade', exit: 'none', emphasis: 'none' },
      on_screen_text: [
        { text: 'The hidden mechanism', role: 'title', start_seconds: null, duration_seconds: null },
        { text: 'Look beneath the surface', role: 'subtitle', start_seconds: null, duration_seconds: null },
      ],
      transition: { type: 'fade', duration_seconds: 0.45 },
    },
  ],
};

const defaultProps: VideoProps = { plan: samplePlan };

export const Root: React.FC = () => (
  <>
    <Composition
      id="FullVideo"
      component={FullVideo}
      fps={30}
      width={1920}
      height={1080}
      durationInFrames={TOTAL_FRAMES}
    />
    <Composition<any, StoryProps>
      id="StoryVideo"
      component={StoryVideo}
      defaultProps={{ story: story as StoryProps['story'] }}
      fps={30}
      width={1920}
      height={1080}
      durationInFrames={storyFrames(story as StoryProps['story'])}
      calculateMetadata={({ props }) => ({ durationInFrames: storyFrames(props.story) })}
    />
    <Composition<any, ShortProps>
      id="ShortVideo"
      component={ShortVideo}
      defaultProps={{ short: short as unknown as ShortProps['short'] }}
      fps={30}
      width={1080}
      height={1920}
      durationInFrames={shortFrames(short as unknown as ShortProps['short'])}
      calculateMetadata={({ props }) => ({ durationInFrames: shortFrames(props.short) })}
    />
    <Composition
      id="ProofShot"
      component={ProofShot}
      fps={30}
      width={1920}
      height={1080}
      durationInFrames={PROOF_FRAMES}
    />
    <Composition
      id="StyleTest"
      component={StyleTest}
      fps={30}
      width={1920}
      height={1080}
      durationInFrames={Math.round(STYLE_TEST_SECONDS * 30)}
    />
    <Composition<any, VideoProps>
      id="Main"
      component={ScenePlanVideo}
      defaultProps={defaultProps}
      fps={30}
      width={1080}
      height={1920}
      durationInFrames={180}
      calculateMetadata={({ props }) => {
        assertScenePlan(props.plan);
        const profile = videoProfileForFormat(props.plan.format);
        const durationInFrames = framesForPlan(props.plan, profile.fps).reduce(
          (sum, duration) => sum + duration,
          0,
        );
        return { ...profile, durationInFrames };
      }}
    />
  </>
);
