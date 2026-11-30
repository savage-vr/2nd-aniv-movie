import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {ShaderCanvas} from '../gl/ShaderCanvas';
import {PHOTO_FRAG} from '../gl/shaders';
import photos from '../data/photos.json';
import data from '../data/events.json';
import {FG, FPS, MONO, MUTED, SCENES, SERIF, clamp01, easeOut} from '../theme';

const DUR = SCENES.memories.dur;

// Accelerando: every cut is shorter than the one before, down to a 2-frame strobe,
// then the last photo (the group shot) lands and holds.
const CUT_LENGTHS = [21, 17, 14, 11, 9, 7, 6, 5, 4, 3, 3, 2];
const CUTS = CUT_LENGTHS.reduce<number[]>((acc, len) => [...acc, acc[acc.length - 1] + len], [0]);
const LAND = CUTS[CUTS.length - 1]; // frame where the final photo arrives

const events = data.events;
const TOTAL = events.length;

/** Event counter: lingers on Vol.1, then runs away quadratically and lands on the last event at LAND. */
const eventAt = (f: number) => {
  if (f >= LAND) return TOTAL - 1;
  const t = f / LAND;
  return Math.min(TOTAL - 2, Math.floor((TOTAL - 1) * t * t));
};
/** Frame at which event `idx` first appears (inverse of eventAt). */
const eventStart = (idx: number) => (idx >= TOTAL - 1 ? LAND : Math.ceil(LAND * Math.sqrt(idx / (TOTAL - 1))));

export const Memories: React.FC = () => {
  const f = useCurrentFrame();
  let i = 0;
  while (i < CUTS.length - 1 && f >= CUTS[i + 1]) i++;
  const start = CUTS[i];
  const len = (CUTS[i + 1] ?? DUR) - start;
  const prev = Math.max(0, i - 1);
  const prevStart = CUTS[prev];
  const prevLen = CUTS[prev + 1] - prevStart || len;
  const local = f - start;

  const speed = clamp01(f / LAND); // 0 -> 1 as the cuts tighten
  const landed = f >= LAND;
  const sinceLand = f - LAND;
  // the push-in gets more violent as the cuts get shorter
  const zoom = (t: number, sp: number) => 1.04 + (0.05 + 0.3 * sp * sp) * t;

  const cur = photos[i];
  const evIdx = eventAt(f);
  const ev = events[evIdx];
  const sinceEv = f - eventStart(evIdx);
  const tail = clamp01((f - (DUR - 7)) / 7); // dip before the numbers

  // transition has to fit inside the cut: the 2-3 frame strobes switch instantly
  const transition = Math.min(4, Math.max(1, Math.floor(len / 2)));
  const hit = Math.pow(Math.max(0, 1 - local / Math.max(len, 4)), 2); // flash on every cut
  const tick = Math.max(0, 1 - sinceEv / 3); // number kicks on every new event

  return (
    <AbsoluteFill style={{backgroundColor: '#000'}}>
      <ShaderCanvas
        frag={PHOTO_FRAG}
        textures={{uA: photos[prev].src, uB: cur.src}}
        uniforms={{
          uTime: f / FPS,
          uFrame: f,
          uMix: i === 0 ? 1 : easeOut((local + 1) / transition),
          uGlitch:
            (landed
              ? Math.max(0, 1 - sinceLand / 7)
              : Math.max(0, 1 - local / Math.min(6, len * 0.5)) * (i === 0 ? 0.6 : 0.45 + 0.4 * speed)) +
            tail * 0.8,
          uZoomA: zoom((f - prevStart) / prevLen, clamp01(prevStart / LAND)),
          uZoomB: landed ? 1.16 - 0.1 * easeOut(sinceLand / 14) : zoom(local / len, speed),
          uSeed: i * 13 + 1,
          uSat: 0.38,
          uPulse: landed ? Math.max(0, 1 - sinceLand / 8) * 1.4 : hit * (0.35 + 0.9 * speed),
          uDim: 1 - tail * 0.85,
        }}
      />
      <AbsoluteFill
        style={{
          background:
            'linear-gradient(180deg, rgba(0,0,0,0.55) 0%, rgba(0,0,0,0) 22%, rgba(0,0,0,0) 50%, rgba(0,0,0,0.82) 100%)',
        }}
      />
      <AbsoluteFill style={{padding: '64px 84px 70px', opacity: 1 - tail, color: FG}}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            fontFamily: MONO,
            fontSize: 26,
            letterSpacing: '0.28em',
            color: MUTED,
          }}
        >
          <span>ARCHIVE 2024.11 — 2026.12</span>
          <span style={{letterSpacing: '0.14em'}}>{cur.credit ? `PHOTO ${cur.credit}` : ''}</span>
        </div>
        <div style={{flex: 1}} />
        <div style={{display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 40}}>
          <div style={{paddingBottom: 14}}>
            <div style={{fontFamily: MONO, fontSize: 30, letterSpacing: '0.2em', color: MUTED}}>
              {ev.date.replace(/-/g, '.')}
            </div>
            <div style={{fontFamily: SERIF, fontSize: 68, lineHeight: 1.15, marginTop: 6, whiteSpace: 'nowrap'}}>
              {ev.name}
            </div>
          </div>
          {/* the count is the star of this scene */}
          <div
            style={{
              display: 'flex',
              alignItems: 'baseline',
              gap: 14,
              transformOrigin: '100% 100%',
              transform: `scale(${1 + 0.07 * tick + (landed ? 0.14 * Math.max(0, 1 - sinceLand / 9) : 0)})`,
            }}
          >
            <span
              style={{
                fontFamily: SERIF,
                fontSize: 80,
                lineHeight: 0.9,
                fontVariantNumeric: 'tabular-nums',
                textShadow: `0 0 ${20 + 60 * speed}px rgba(255,255,255,${0.15 + 0.45 * speed * speed})`,
              }}
            >
              {String(evIdx + 1).padStart(2, '0')}
            </span>
            <span style={{fontFamily: MONO, fontSize: 30, letterSpacing: '0.14em', color: MUTED}}>/ {TOTAL}</span>
          </div>
        </div>
      </AbsoluteFill>
      {/* progress: fills slowly, then snaps shut */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          bottom: 0,
          height: 6,
          width: `${((evIdx + 1) / TOTAL) * 100}%`,
          backgroundColor: FG,
          opacity: (0.75 + 0.25 * tick) * (1 - tail),
          boxShadow: '0 0 18px rgba(255,255,255,0.7)',
        }}
      />
    </AbsoluteFill>
  );
};
