import React from 'react';
import {clamp01} from '../theme';

/**
 * Text entrance: appears in place (opacity + a touch of defocus), no movement.
 * `at` and `frame` are in the same (local) timebase.
 */
export const Reveal: React.FC<{
  frame: number;
  at: number;
  dur?: number;
  children: React.ReactNode;
  style?: React.CSSProperties;
}> = ({frame, at, dur = 12, children, style}) => {
  const p = clamp01((frame - at) / Math.min(dur, 7));
  return (
    <div style={{opacity: p, filter: p < 1 ? `blur(${(1 - p) * 6}px)` : undefined, ...style}}>{children}</div>
  );
};
