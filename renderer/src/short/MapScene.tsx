import React, { useMemo } from 'react';
import { geoMercator, geoPath } from 'd3-geo';
import { feature } from 'topojson-client';
import land from 'world-atlas/land-50m.json';
import { Easing, interpolate } from 'remotion';

export type MapSpec = { points: Array<{ name: string; lat: number; lon: number }> };
const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
const W = 1080;
const H = 1920;

/** A dark satellite-style map with a glowing dashed route that draws itself point by point. */
export const MapScene: React.FC<{ map: MapSpec; local: number; length: number }> = ({ map, local, length }) => {
  const { paths, route, pins, total } = useMemo(() => {
    const coords = map.points.map((p) => [p.lon, p.lat] as [number, number]);
    const hull = { type: 'MultiPoint' as const, coordinates: coords };
    const projection = geoMercator().fitExtent([[110, 560], [W - 110, H - 760]], hull);
    const generator = geoPath(projection);
    const collection = feature(land as never, (land as never as { objects: { land: never } }).objects.land) as never;
    const screen = coords.map((c) => projection(c) as [number, number]);
    return {
      paths: generator(collection) ?? '',
      route: screen.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join(' '),
      pins: screen,
      total: screen.reduce((sum, p, i) => (i ? sum + Math.hypot(p[0] - screen[i - 1][0], p[1] - screen[i - 1][1]) : 0), 0),
    };
  }, [map]);
  const draw = Easing.inOut(Easing.cubic)(Math.max(0, Math.min(1, (local - 14) / (length * 0.7))));
  const zoom = 1 + local / length * 0.08;
  return (
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: 'absolute', inset: 0, transform: `scale(${zoom})`, transformOrigin: '50% 45%' }}>
      <defs>
        <radialGradient id="sea" cx="50%" cy="45%" r="75%"><stop offset="0%" stopColor="#10305a" /><stop offset="100%" stopColor="#040a18" /></radialGradient>
        <filter id="glow"><feGaussianBlur stdDeviation="6" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
      </defs>
      <rect width={W} height={H} fill="url(#sea)" />
      {Array.from({ length: 14 }, (_, i) => <line key={`h${i}`} x1={0} x2={W} y1={i * 140} y2={i * 140} stroke="#1a4a80" strokeOpacity={0.18} />)}
      {Array.from({ length: 9 }, (_, i) => <line key={`v${i}`} y1={0} y2={H} x1={i * 140} x2={i * 140} stroke="#1a4a80" strokeOpacity={0.18} />)}
      <path d={paths} fill="#2b3a30" stroke="#6f8a6a" strokeWidth={1.2} strokeOpacity={0.7} />
      <mask id="reveal">
        <path d={route} fill="none" stroke="#fff" strokeWidth={30} strokeLinecap="round" strokeDasharray={`${total * draw} ${total + 10}`} />
      </mask>
      <path d={route} fill="none" stroke="#7fd4ff" strokeWidth={16} strokeOpacity={0.3} strokeLinecap="round" strokeDasharray={`${total * draw} ${total + 10}`} />
      <path d={route} fill="none" stroke="#ffffff" strokeWidth={7} strokeDasharray="26 22" strokeLinecap="round" filter="url(#glow)" mask="url(#reveal)" />
      {pins.map(([x, y], i) => {
        const shown = interpolate(draw, [Math.max(0, (i - 0.2) / Math.max(1, pins.length - 1)), (i + 0.2) / Math.max(1, pins.length - 1)], [0, 1], clamp);
        return (
          <g key={i} opacity={i === 0 ? 1 : shown} transform={`translate(${x} ${y})`}>
            <circle r={26 * (0.6 + shown * 0.4)} fill="#ff5a6a" fillOpacity={0.25} />
            <circle r={11} fill="#ff5a6a" filter="url(#glow)" />
            <text y={-34} textAnchor="middle" fontFamily='"Segoe UI Black", "Arial Black", sans-serif' fontSize={40} fill="#fff" stroke="#040a18" strokeWidth={6} paintOrder="stroke">{map.points[i].name}</text>
          </g>
        );
      })}
    </svg>
  );
};
