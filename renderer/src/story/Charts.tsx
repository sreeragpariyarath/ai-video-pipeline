import React from 'react';
import { Easing } from 'remotion';
import { Block, type Vec3 } from '../proof/Blocks';
import { PALETTE } from '../proof/anim';

export type Graphic = {
  kind: 'bar_chart' | 'line_graph' | 'progress_bar' | 'percentage_ring' | 'number_counter';
  title: string;
  data: Array<{ label: string; value_text: string }>;
};

/** Where the chart sits in the world; the camera looks at this. */
export const CHART_X = 1.5;
const TONES = [PALETTE.teal, PALETTE.hot, PALETTE.amber, '#a58bf0', '#7dffb0', '#ff9a5a', '#6aa8ff', '#ff7ad9'];
const grow = (frame: number, from: number, length = 20) =>
  Easing.out(Easing.cubic)(Math.max(0, Math.min(1, (frame - from) / length)));

const UNITS: Record<string, number> = { K: 1e3, M: 1e6, B: 1e9, T: 1e12 };
/** "$1,250.5M" -> 1250500000 */
export const parseValue = (text: string): number => {
  const unit = /([KMBT])\s*$/i.exec(text);
  const number = parseFloat(text.replace(/[^0-9.\-]/g, '')) || 0;
  return number * (unit ? UNITS[unit[1].toUpperCase()] : 1);
};
export const percentOf = (text: string): number => Math.max(0, Math.min(100, parseFloat(text.replace(/[^0-9.\-]/g, '')) || 0));

type Anchor = { frame: number; index: number };
type Layout = { x: number; y: number; top: number };

/** Positions of each datum's label and value (used by both the 3D shapes and the text overlay). */
export const layoutOf = (graphic: Graphic): Layout[] => {
  const count = graphic.data.length;
  const values = graphic.data.map((d) => Math.max(0, parseValue(d.value_text)));
  const max = Math.max(...values, 1);
  if (graphic.kind === 'bar_chart' || graphic.kind === 'line_graph') {
    const gap = Math.min(1.1, 5.4 / count);
    return values.map((value, i) => ({ x: CHART_X + (i - (count - 1) / 2) * gap, y: 0, top: 0.25 + (value / max) * 2.6 }));
  }
  return [{ x: CHART_X, y: 0, top: 2 }];
};

export const ChartScene: React.FC<{ graphic: Graphic; frame: number; start: number; starts: number[] }> = ({ graphic, frame, start, starts }) => {
  const layout = layoutOf(graphic);
  const when = (i: number) => starts[i] ?? start + 16 + i * 7;
  const platformWidth = graphic.kind === 'bar_chart' || graphic.kind === 'line_graph' ? 6.2 : 6;
  return (
    <group>
      <Block size={[platformWidth, 0.14, 2.4]} at={[CHART_X, 0.07, 0]} color="#232a6e" bevel={0.06} />
      {[1.1, 2.2, 3.3].map((y) => (
        <Block key={y} size={[platformWidth, 0.025, 0.025]} at={[CHART_X, y, -1.0]} color="#4a4fb0" glow={0.5} />
      ))}
      {graphic.kind === 'bar_chart'
        ? layout.map((item, i) => {
            const height = Math.max(0.01, item.top * grow(frame, when(i), 22));
            const gap = Math.min(1.1, 5.4 / layout.length);
            return (
              <Block key={i} size={[gap * 0.62, height, gap * 0.62]} at={[item.x, 0.14 + height / 2, 0.1]} color={TONES[i % TONES.length]} glow={0.6} bevel={0.07} />
            );
          })
        : null}
      {graphic.kind === 'line_graph' ? <Line layout={layout} frame={frame} when={when} /> : null}
      {graphic.kind === 'progress_bar' ? <Progress value={percentOf(graphic.data[0].value_text)} grown={grow(frame, when(0), 34)} /> : null}
      {graphic.kind === 'percentage_ring' ? <Ring value={percentOf(graphic.data[0].value_text)} grown={grow(frame, when(0), 40)} /> : null}
      {graphic.kind === 'number_counter' ? <Stairs grown={grow(frame, when(0), 30)} /> : null}
    </group>
  );
};

const Line: React.FC<{ layout: Layout[]; frame: number; when: (i: number) => number }> = ({ layout, frame, when }) => (
  <>
    {layout.map((item, i) => {
      const g = grow(frame, when(i), 14);
      const point: Vec3 = [item.x, 0.3 + item.top * 0.75, 0.1];
      const previous = layout[i - 1];
      const from: Vec3 | null = previous ? [previous.x, 0.3 + previous.top * 0.75, 0.1] : null;
      const parts = [<Block key={`p${i}`} size={[0.3 * g + 0.001, 0.3 * g + 0.001, 0.3]} at={point} color={TONES[i % TONES.length]} glow={1.6} bevel={0.08} />];
      if (from) {
        const dx = point[0] - from[0];
        const dy = point[1] - from[1];
        const length = Math.hypot(dx, dy) * g;
        parts.push(
          <Block key={`s${i}`} size={[length + 0.001, 0.09, 0.09]} at={[from[0] + (dx * g) / 2, from[1] + (dy * g) / 2, 0.1]} rotation={[0, 0, Math.atan2(dy, dx)]} color={PALETTE.teal} glow={1.2} />,
        );
      }
      return <React.Fragment key={i}>{parts}</React.Fragment>;
    })}
  </>
);

const Progress: React.FC<{ value: number; grown: number }> = ({ value, grown }) => {
  const width = 5.2 * (value / 100) * grown;
  return (
    <>
      <Block size={[5.4, 0.7, 0.7]} at={[CHART_X, 1.5, 0]} color="#2a2f7c" bevel={0.12} />
      <Block size={[Math.max(0.01, width), 0.52, 0.76]} at={[CHART_X - 2.6 + width / 2, 1.5, 0]} color={PALETTE.teal} glow={1.5} bevel={0.1} />
    </>
  );
};

const Ring: React.FC<{ value: number; grown: number }> = ({ value, grown }) => {
  const segments = 40;
  const lit = Math.round((value / 100) * segments * grown);
  return (
    <>
      {Array.from({ length: segments }, (_, i) => {
        const angle = Math.PI / 2 - (i / segments) * Math.PI * 2;
        return (
          <Block key={i} size={[0.3, 0.3, 0.3]} at={[CHART_X + Math.cos(angle) * 1.55, 1.95 + Math.sin(angle) * 1.55, 0]} rotation={[0, 0, angle]}
            color={i < lit ? PALETTE.teal : '#2a2f7c'} glow={i < lit ? 1.5 : 0} bevel={0.07} />
        );
      })}
    </>
  );
};

const Stairs: React.FC<{ grown: number }> = ({ grown }) => (
  <>
    {Array.from({ length: 6 }, (_, i) => {
      const h = (0.5 + i * 0.5) * Math.max(0.001, Math.min(1, grown * 1.6 - i * 0.12));
      return <Block key={i} size={[0.7, h, 0.7]} at={[CHART_X - 2.2 + i * 0.88, 0.14 + h / 2, 0]} color={TONES[i % TONES.length]} glow={1.1} bevel={0.08} />;
    })}
  </>
);
