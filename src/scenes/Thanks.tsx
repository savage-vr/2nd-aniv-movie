import React from 'react';
import {AbsoluteFill, Img, staticFile, useCurrentFrame} from 'remotion';
import {Background} from '../components/Background';
import {Reveal} from '../components/Reveal';
import flyers from '../data/flyers.json';
import {FG, MONO, MUTED, SERIF, beatPulse, clamp01, easeOut, rnd} from '../theme';

const COLS = 7; // 21 flyers = 7 x 3, each 3:4

// Several flyers share a template (Vol.2/3, Vol.4/5, Vol.7/#injellycore/Vol.9, the two LOCKED SUMMERs,
// wave.16/17, wave.23/24/26/27). Hand-placed so no two of a family touch, diagonals included.
// Numbers are 1-based positions in flyers.json (chronological).
const LAYOUT = [
  [2, 4, 7, 10, 13, 17, 1],
  [6, 18, 11, 20, 12, 8, 15],
  [3, 9, 5, 16, 14, 19, 21],
];
const tiles = LAYOUT.flat().map((n) => flyers[n - 1]);

export const Thanks: React.FC = () => {
  const f = useCurrentFrame();
  const pulse = beatPulse(f, 3);
  return (
    <AbsoluteFill style={{backgroundColor: '#000'}}>
      <div
        style={{
          position: 'absolute',
          inset: 0,
          display: 'grid',
          gridTemplateColumns: `repeat(${COLS}, 1fr)`,
          gridTemplateRows: 'repeat(3, 1fr)',
          transform: `scale(${1.12 - 0.06 * easeOut(f / 60)})`,
          filter: `grayscale(1) contrast(1.15) brightness(${0.27 + 0.2 * pulse})`,
        }}
      >
        {tiles.map((src, i) => {
          const at = rnd(i * 31 + 5) * 14;
          const on = f >= at;
          const blink = on && f < at + 3 ? 1.8 : 1;
          return (
            <div key={src} style={{overflow: 'hidden', opacity: on ? Math.min(1, blink) : 0}}>
              <Img src={staticFile(src)} style={{width: '100%', height: '100%', objectFit: 'cover', display: 'block'}} />
            </div>
          );
        })}
      </div>
      <Background shards={1} glow={0.7} lines={1.4} style={{mixBlendMode: 'screen', opacity: 0.85}} />
      <AbsoluteFill
        style={{background: 'radial-gradient(ellipse at 50% 50%, rgba(0,0,0,0.72) 0%, rgba(0,0,0,0.2) 75%)'}}
      />
      <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', color: FG, textAlign: 'center'}}>
        <Reveal frame={f} at={2} dur={8}>
          <div style={{fontFamily: MONO, fontSize: 30, letterSpacing: '0.34em', color: MUTED}}>
            2024.11.12 → 2026.12.10
          </div>
        </Reveal>
        <Reveal frame={f} at={0} dur={10}>
          <div
            style={{
              fontFamily: SERIF,
              fontSize: 250,
              lineHeight: 1.08,
              letterSpacing: `${0.02 + 0.03 * clamp01(f / 60)}em`,
              textShadow: `0 0 ${30 + 50 * pulse}px rgba(255,255,255,${0.25 + 0.3 * pulse})`,
            }}
          >
            THANK YOU
          </div>
        </Reveal>
        <Reveal frame={f} at={15} dur={10}>
          <div style={{fontFamily: SERIF, fontWeight: 500, fontSize: 64, letterSpacing: '0.18em', marginTop: 6}}>
            2周年、ありがとう。
          </div>
        </Reveal>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
