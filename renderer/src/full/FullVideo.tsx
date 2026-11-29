import React from 'react';
import { AbsoluteFill, Audio, interpolate, random, spring, staticFile, useCurrentFrame } from 'remotion';
import { PALETTE } from '../proof/anim';
import { Scene3D } from './Scene3D';
import { FPS, SCENE_STARTS, sceneAt, TOTAL_FRAMES, wordFrame, WORDS } from './time';

const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
const CONDENSED = 'Impact, "Arial Narrow", sans-serif';
const BLACK = '"Segoe UI Black", "Arial Black", sans-serif';

type Line = Array<{ word: number; size: number; style?: 'plain' | 'red' | 'cream' | 'teal'; text?: string }>;

/** Captions per scene. Every word stays on screen until the scene ends. */
const CAPTIONS: Array<{ x: number; y: number; lines: Line[] }> = [
  {
    x: 1030, y: 150,
    lines: [
      [{ word: 0, size: 90 }, { word: 1, size: 90 }],
      [{ word: 2, size: 90 }, { word: 3, size: 90 }],
      [{ word: 4, size: 190, style: 'cream' }],
      [{ word: 5, size: 90 }],
      [{ word: 6, size: 250, style: 'red' }],
    ],
  },
  {
    x: 130, y: 45,
    lines: [
      [{ word: 7, size: 100, text: 'NO' }, { word: 8, size: 145, style: 'red' }],
      [{ word: 9, size: 100, text: 'NO' }, { word: 10, size: 145, style: 'cream' }, { word: 11, size: 145, style: 'red' }],
    ],
  },
  {
    x: 150, y: 260,
    lines: [
      [{ word: 12, size: 150 }],
      [{ word: 13, size: 330, style: 'teal' }],
    ],
  },
  {
    x: 700, y: 80,
    lines: [
      [{ word: 14, size: 110 }, { word: 15, size: 110 }, { word: 16, size: 170, style: 'teal' }],
      [{ word: 17, size: 100 }, { word: 18, size: 100 }, { word: 19, size: 210, style: 'red' }],
    ],
  },
  {
    x: 1040, y: 150,
    lines: [
      [{ word: 20, size: 82 }, { word: 21, size: 82 }, { word: 22, size: 82 }],
      [{ word: 23, size: 100 }, { word: 24, size: 82 }],
      [{ word: 25, size: 270, style: 'red' }],
      [{ word: 26, size: 270, style: 'cream' }],
    ],
  },
];

const Word: React.FC<Line[number]> = ({ word, size, style = 'plain', text }) => {
  const frame = useCurrentFrame();
  const age = frame - wordFrame(word) + 2;
  const rise = spring({ frame: age, fps: FPS, config: { damping: 16, stiffness: 120, mass: 0.7 } });
  const value = text ?? WORDS[word].text;
  const hero = style !== 'plain';
  const glyphs = '01<>/#{}=+';
  // The code word decodes from symbols, slowly enough to be seen.
  const shown = style === 'teal' && word === 13 && age < 22
    ? [...value].map((char, i) => (i < (age / 22) * value.length ? char : glyphs[Math.floor(random(`${i}-${Math.floor(age / 3)}`) * glyphs.length)])).join('')
    : value;
  const color = { plain: PALETTE.cream, cream: PALETTE.cream, red: PALETTE.hot, teal: PALETTE.teal }[style];
  return (
    <span
      style={{
        display: 'inline-block',
        fontFamily: hero ? CONDENSED : BLACK,
        textTransform: hero ? 'uppercase' : 'none',
        fontSize: size,
        lineHeight: 1.08,
        color,
        opacity: age < 0 ? 0 : interpolate(age, [0, 7], [0, 1], clamp),
        filter: `blur(${interpolate(age, [0, 9], [14, 0], clamp)}px)`,
        transform: `translateY(${(1 - rise) * 44}px) scale(${1 + (1 - rise) * (hero ? 0.3 : 0.1)})`,
        textShadow: hero
          ? `0 0 34px ${style === 'red' ? 'rgba(255,30,55,.6)' : style === 'teal' ? 'rgba(84,245,208,.55)' : 'rgba(255,220,180,.35)'}, 0 8px 0 rgba(40,0,4,.9)`
          : '0 5px 0 rgba(0,0,0,.5), 0 0 30px rgba(0,0,0,.9)',
      }}
    >
      {shown}
    </span>
  );
};

const Captions: React.FC = () => {
  const frame = useCurrentFrame();
  const { index, end } = sceneAt(frame);
  const block = CAPTIONS[index];
  const leave = end === TOTAL_FRAMES ? 0 : interpolate(frame, [end - 12, end - 5], [0, 1], clamp);
  return (
    <>
      <AbsoluteFill
        style={{
          background: `radial-gradient(ellipse 40% 48% at ${((block.x + 380) / 1920) * 100}% ${((block.y + 260) / 1080) * 100}%, rgba(8,2,1,.78), rgba(8,2,1,.42) 55%, transparent 100%)`,
        }}
      />
      <div style={{ position: 'absolute', left: block.x, top: block.y, opacity: 1 - leave, transform: `translateX(${-leave * 70}px)` }}>
        {block.lines.map((line, row) => (
          <div key={`${index}-${row}`} style={{ display: 'flex', gap: 30, alignItems: 'baseline', whiteSpace: 'nowrap' }}>
            {line.map((item) => <Word key={item.word} {...item} />)}
          </div>
        ))}
      </div>
    </>
  );
};

/** Pixel blocks cover the picture for an instant while the scene changes. */
const Wipe: React.FC<{ cut: number }> = ({ cut }) => {
  const frame = useCurrentFrame();
  const offset = frame - cut;
  if (Math.abs(offset) > 9) return null;
  const coverage = 1 - Math.abs(offset) / 9;
  return (
    <AbsoluteFill>
      {Array.from({ length: 144 }, (_, index) => {
        const order = ((index % 16) / 16) * 0.55 + random(`w${cut}-${index}`) * 0.4;
        const threshold = offset <= 0 ? order : 0.95 - order;
        if (offset !== 0 && coverage <= threshold) return null;
        const tone = random(`t${cut}-${index}`);
        return (
          <div
            key={index}
            style={{
              position: 'absolute', left: (index % 16) * 120, top: Math.floor(index / 16) * 120, width: 121, height: 121,
              background: tone < 0.6 ? PALETTE.black : tone < 0.8 ? '#5a0610' : tone < 0.96 ? PALETTE.red : PALETTE.cream,
            }}
          />
        );
      })}
    </AbsoluteFill>
  );
};

export const FullVideo: React.FC = () => {
  const frame = useCurrentFrame();
  const fade = interpolate(frame, [0, 12, TOTAL_FRAMES - 18, TOTAL_FRAMES - 1], [1, 0, 0, 1], clamp);
  return (
    <AbsoluteFill style={{ backgroundColor: PALETTE.black, overflow: 'hidden' }}>
      <Audio src={staticFile('styletest/full.wav')} />
      <Scene3D />
      <Captions />
      {SCENE_STARTS.slice(1).map((cut) => <Wipe key={cut} cut={cut} />)}
      <AbsoluteFill style={{ background: '#000', opacity: fade }} />
    </AbsoluteFill>
  );
};
