import React from 'react';
import { interpolate, random, useCurrentFrame, useVideoConfig } from 'remotion';
import timings from './timings.json';

export const COLORS = { white: '#fbf8ef', mint: '#7cf7d4', coral: '#ff5d73', ink: '#14102b' };

export const wordFrame = (index: number, fps: number): number =>
  Math.round(timings.words[index].start * fps);

export type WordStyle = 'plain' | 'strong' | 'mint' | 'punch' | 'scramble' | 'outline';
export type CaptionWord = {
  /** Index into the spoken words, which decides when this word appears. */
  at: number;
  style?: WordStyle;
  size?: number;
  text?: string;
  tilt?: number;
};

const FONTS = {
  sans: '"Segoe UI", Arial, sans-serif',
  black: '"Segoe UI Black", "Arial Black", sans-serif',
  condensed: 'Impact, "Arial Narrow", sans-serif',
  mono: 'Consolas, monospace',
};
const GLYPHS = '01<>/#{}=+*';

const look = (style: WordStyle): React.CSSProperties => {
  switch (style) {
    case 'strong': return { fontFamily: FONTS.black, color: COLORS.white };
    case 'mint': return { fontFamily: FONTS.black, color: COLORS.mint };
    case 'punch': return { fontFamily: FONTS.condensed, color: COLORS.coral, letterSpacing: 2, textTransform: 'uppercase' };
    case 'scramble': return { fontFamily: FONTS.black, color: COLORS.mint, textTransform: 'uppercase' };
    case 'outline': return { fontFamily: FONTS.black, color: 'transparent', WebkitTextStroke: `3px ${COLORS.white}` };
    default: return { fontFamily: FONTS.sans, fontWeight: 600, color: COLORS.white };
  }
};

const Word: React.FC<CaptionWord> = ({ at, style = 'plain', size = 70, text, tilt = 0 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const age = frame - wordFrame(at, fps);
  const value = text ?? timings.words[at].text;
  const progress = interpolate(age, [0, 7], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const eased = 1 - (1 - progress) ** 3;
  const big = style === 'punch' || style === 'scramble';
  const scrambling = style === 'scramble' && age >= 0 && age < 14;
  const shown = scrambling
    ? [...value].map((char, index) =>
        index < (age / 14) * value.length
          ? char
          : GLYPHS[Math.floor(random(`${at}-${index}-${Math.floor(age / 2)}`) * GLYPHS.length)]).join('')
    : value;

  return (
    <span
      style={{
        display: 'inline-block',
        fontSize: size,
        lineHeight: 1.08,
        whiteSpace: 'pre',
        ...look(style),
        ...(scrambling ? { fontFamily: FONTS.mono, fontWeight: 700 } : null),
        opacity: age < 0 ? 0 : progress,
        filter: `blur(${(1 - eased) * 16}px) brightness(${1 + (1 - eased) * 1.8})`,
        transform: `translateY(${(1 - eased) * 34}px) scale(${1 + (1 - eased) * (big ? 0.5 : 0.12)}) rotate(${tilt}deg)`,
        textShadow: style === 'outline'
          ? 'none'
          : `0 5px 0 rgba(0,0,0,.28), 0 0 ${26 + (1 - eased) * 40}px ${big ? 'rgba(255,255,255,.3)' : 'rgba(0,0,0,.55)'}`,
      }}
    >
      {shown}
    </span>
  );
};

export const Captions: React.FC<{
  lines: CaptionWord[][];
  style: React.CSSProperties;
  align?: 'flex-start' | 'center';
}> = ({ lines, style, align = 'flex-start' }) => (
  <div style={{ position: 'absolute', display: 'flex', flexDirection: 'column', alignItems: align, gap: 6, ...style }}>
    {lines.map((line, index) => (
      <div key={index} style={{ display: 'flex', alignItems: 'baseline', gap: 24 }}>
        {line.map((word) => <Word key={word.at} {...word} />)}
      </div>
    ))}
  </div>
);
