import React from 'react';
import logo from '../data/logo.json';
import {clamp01, easeOut} from '../theme';

type El = {tag: string; cls: string; hatch: boolean; a: Record<string, string>};
const els = logo.els as unknown as El[];

export const LOGO_ASPECT = 595.28 / 520;

/**
 * The SAVAGE mark, rebuilt from the site's inline SVG with the same order of
 * events as its CSS animation (construction lines -> dots -> fills -> hatch),
 * but driven by the frame so it renders deterministically.
 * `frame` is local; the draw-on completes at about frame 46. Pass a big number for the finished mark.
 * `part`: 'guides' = construction lines only, 'mark' = solid shapes only (also the GLSL texture source).
 */
export const Logo: React.FC<{
  frame: number;
  height: number;
  guides?: number;
  part?: 'all' | 'guides' | 'mark';
  shadow?: boolean;
}> = ({frame, height, guides = 1, part = 'all', shadow = true}) => {
  let lineIdx = 0;
  const fill = easeOut((frame - 26) / 14);
  const dots = easeOut((frame - 22) / 12);
  const hatch = easeOut((frame - 36) / 10);
  const showGuides = part !== 'mark';
  const showMark = part !== 'guides';
  return (
    <svg
      viewBox="0 140 595.28 520"
      height={height}
      width={height * LOGO_ASPECT}
      style={{
        overflow: 'visible',
        display: 'block',
        filter: shadow ? 'drop-shadow(0 0 6px rgba(255,255,255,0.3))' : undefined,
      }}
    >
      {els.map((e, i) => {
        const a = e.a;
        if (e.tag === 'line') {
          const hatched = e.hatch;
          if (hatched ? !showMark : !showGuides) {
            if (!hatched) lineIdx++;
            return null;
          }
          const p = hatched ? hatch : easeOut((frame - lineIdx++ * 1.1) / 22);
          return (
            <line
              key={i}
              x1={a.x1}
              y1={a.y1}
              x2={a.x2}
              y2={a.y2}
              pathLength={1}
              fill="none"
              stroke="#fff"
              strokeWidth={1}
              strokeDasharray={1}
              strokeDashoffset={1 - p}
              opacity={(hatched ? 0.5 : 0.48) * (hatched ? 1 : guides)}
            />
          );
        }
        const stroked = e.cls === 'cls-2';
        if (stroked ? !showGuides : !showMark) return null;
        const common = stroked
          ? {fill: 'none', stroke: '#fff', strokeWidth: 0.4, opacity: 0.8 * clamp01(dots) * guides}
          : {fill: '#fff', fillOpacity: fill};
        if (e.tag === 'circle') return <circle key={i} cx={a.cx} cy={a.cy} r={a.r} {...common} />;
        if (e.tag === 'polygon') return <polygon key={i} points={a.points} {...common} />;
        return <path key={i} d={a.d} {...common} />;
      })}
    </svg>
  );
};

/** 1191x1040 white-on-black raster of the mark: `npm run logo` writes it to public/logo-mark.png. */
export const LogoMark: React.FC = () => (
  <div style={{position: 'absolute', inset: 0, backgroundColor: '#000'}}>
    <Logo frame={999} height={1040} part="mark" shadow={false} />
  </div>
);
