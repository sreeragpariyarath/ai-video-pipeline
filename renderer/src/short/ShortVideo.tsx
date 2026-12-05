import React from 'react';
import { AbsoluteFill, Audio, Easing, Img, interpolate, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { Effects, type Effect } from './effects';
import { MapScene, type MapSpec } from './MapScene';

export const CAMERAS = ['zoom-in', 'zoom-out', 'pan-left', 'pan-right', 'pan-up', 'still'] as const;
export type Camera = (typeof CAMERAS)[number];
export type Word = { text: string; start: number; scene: number };
export type Scene = {
  order: number;
  start: number;
  end: number;
  image: string | null;
  prompt: string;
  map: MapSpec | null;
  camera: Camera;
  focus: [number, number];
  effects: Effect[];
  highlight: string[];
  captionY: number;
};
export type Short = { durationSeconds: number; audio: string; scenes: Scene[]; words: Word[] };
export type ShortProps = { short: Short };

const FPS = 30;
const W = 1080;
const H = 1920;
const DISSOLVE = 8;
const at = (seconds: number) => Math.round(seconds * FPS);
const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
const FONT = '"Segoe UI", "Helvetica Neue", Arial, sans-serif';
const GOLD = '#FFC93C';
export const shortFrames = (short: Short) => at(short.durationSeconds);

/** The picture's scale and shift at progress p through the scene. */
const move = (camera: Camera, p: number) => {
  const t = Easing.inOut(Easing.sin)(p);
  switch (camera) {
    case 'zoom-in': return { scale: 1.02 + t * 0.13, x: 0, y: 0 };
    case 'zoom-out': return { scale: 1.15 - t * 0.13, x: 0, y: 0 };
    case 'pan-left': return { scale: 1.14, x: -60 + t * 120, y: 0 };
    case 'pan-right': return { scale: 1.14, x: 60 - t * 120, y: 0 };
    case 'pan-up': return { scale: 1.14, x: 0, y: -90 + t * 180 };
    default: return { scale: 1.02, x: 0, y: 0 };
  }
};

const Backdrop: React.FC<{ scene: Scene; frames: number }> = ({ scene, frames }) => {
  const frame = useCurrentFrame();
  const p = Math.min(1, frame / Math.max(1, frames - 1));
  if (scene.map) return <MapScene map={scene.map} local={frame} length={frames} />;
  if (!scene.image) {
    return (
      <AbsoluteFill style={{ background: 'radial-gradient(ellipse 80% 55% at 50% 35%, #2a3f7c, #0b1230 70%)' }}>
        <div style={{ position: 'absolute', top: 820, width: '100%', textAlign: 'center', fontFamily: FONT, fontWeight: 800, fontSize: 44, color: 'rgba(255,255,255,.4)', padding: '0 90px' }}>
          Picture {scene.order} goes here
        </div>
      </AbsoluteFill>
    );
  }
  const { scale, x, y } = move(scene.camera, p);
  const breath = Math.sin((frame / FPS) * Math.PI * 0.7);
  return (
    <AbsoluteFill style={{ transform: `translate(${x}px, ${y + breath * 3}px) scale(${scale})`, transformOrigin: `${scene.focus[0]}% ${scene.focus[1]}%` }}>
      <Img src={staticFile(scene.image)} style={{ position: 'absolute', width: W, height: H, objectFit: 'cover' }} />
    </AbsoluteFill>
  );
};

type Page = Word[];
/** A pause of 0.3 s, or four words, starts a new caption page. */
const toPages = (words: Word[]): Page[] =>
  words.reduce<Page[]>((pages, word) => {
    const page = pages[pages.length - 1];
    const last = page?.[page.length - 1];
    if (page && page.length < 4 && word.start - last.start < 0.9 && !/[.!?]$/.test(last.text)) page.push(word);
    else pages.push([word]);
    return pages;
  }, []);

const Captions: React.FC<{ words: Word[]; sceneStart: number; highlight: string[]; centreY: number }> = ({ words, sceneStart, highlight, centreY }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const now = sceneStart + frame / fps;
  const pages = toPages(words);
  const lead = 1 / fps;
  const index = pages.reduce((found, page, i) => (now >= page[0].start - lead ? i : found), -1);
  if (index < 0) return null;
  const page = pages[index];
  const lastWord = page[page.length - 1];
  const next = pages[index + 1]?.[0].start ?? Infinity;
  const gone = Math.min(next - lead, lastWord.start + 1.5);
  const fade = interpolate(now, [gone - 0.18, gone], [1, 0], clamp);
  if (now >= gone) return null;
  return (
    <div style={{ position: 'absolute', left: 70, right: 70, top: centreY, transform: 'translateY(-50%)', display: 'flex', justifyContent: 'center', opacity: fade }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'baseline', columnGap: 22, rowGap: 2, padding: '18px 40px 22px', borderRadius: 36, background: 'rgba(14, 10, 28, 0.62)', fontFamily: FONT, fontWeight: 800, fontSize: 92, lineHeight: 1.25, color: '#FFF8EC', textTransform: 'uppercase', letterSpacing: -1 }}>
        {page.map((word) => {
          const text = word.text.replace(/[.,!?;:]+$/, '');
          const gold = highlight.some((h) => h.toLowerCase() === text.toLowerCase());
          const since = (now - (word.start - lead)) * 1000;
          const shown = interpolate(since, [0, 110], [0, 1], clamp);
          const pop = gold ? interpolate(since, [0, 140, 420], [0.85, 1.28, 1.16], { ...clamp, easing: Easing.out(Easing.quad) }) : interpolate(since, [0, 140], [0.9, 1], clamp);
          return (
            <span key={word.start} style={{ display: 'inline-block', whiteSpace: 'nowrap', opacity: shown, transform: `translateY(${(1 - shown) * 12}px) scale(${pop})`, // the enlarged gold word grows about 8% past each side; leave that much room
              margin: gold ? `0 ${Math.max(14, Math.round(text.length * 6))}px` : 0, color: gold ? GOLD : undefined, textShadow: gold ? '0 0 26px rgba(255,170,30,.75), 0 4px 8px #000' : '0 4px 8px #000' }}>
              {text}
            </span>
          );
        })}
      </div>
    </div>
  );
};

const SceneView: React.FC<{ scene: Scene; words: Word[]; frames: number }> = ({ scene, words, frames }) => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ backgroundColor: '#000', opacity: interpolate(frame, [0, DISSOLVE], [0, 1], clamp) }}>
      <Backdrop scene={scene} frames={frames} />
      <Effects names={scene.effects} />
      <AbsoluteFill style={{ background: 'radial-gradient(ellipse at 50% 38%, rgba(0,0,0,0) 55%, rgba(8,6,20,0.45) 100%)' }} />
      <Captions words={words} sceneStart={scene.start} highlight={scene.highlight} centreY={scene.captionY} />
    </AbsoluteFill>
  );
};

export const ShortVideo: React.FC<ShortProps> = ({ short }) => (
  <AbsoluteFill style={{ backgroundColor: '#000' }}>
    <Audio src={staticFile(short.audio)} />
    {short.scenes.map((scene, index) => {
      const from = at(scene.start);
      const frames = at(scene.end) - from;
      return (
        <Sequence key={scene.order} name={`Scene ${scene.order}`} from={from} durationInFrames={frames}>
          <SceneView scene={scene} words={short.words.filter((word) => word.scene === index)} frames={frames} />
        </Sequence>
      );
    })}
  </AbsoluteFill>
);
