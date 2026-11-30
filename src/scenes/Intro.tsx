import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {Background} from '../components/Background';
import {LOGO_ASPECT, Logo} from '../components/Logo';
import {Reveal} from '../components/Reveal';
import {ShaderCanvas} from '../gl/ShaderCanvas';
import {LOGO_FRAG} from '../gl/shaders';
import {FG, FPS, MONO, MUTED, SERIF, clamp01, easeInOut, easeOut, rnd} from '../theme';

// Beats land on 0 / 15 / 30 / 45 / 60.
const IGNITE = 30; // the mark lights up
const SPLIT = 45; // logo slides left, wordmark arrives
const EXIT = 66;

const CX_CENTER = 960;
const CX_FINAL = 470;
const TEXT_LEFT = 880;
const WORD = 'SAVAGE'.split('');

export const Intro: React.FC = () => {
  const f = useCurrentFrame();
  const lit = f - IGNITE;
  const move = easeInOut((f - (SPLIT - 4)) / 13);
  const out = clamp01((f - EXIT) / 9);

  // camera: slow push while the lines draw, punch on ignition, settle to the lockup
  const punch = lit >= 0 ? 0.16 * (1 - easeOut(lit / 12)) : 0;
  const height = (590 + 26 * clamp01(f / IGNITE)) * (1 + punch) * (1 - 0.1 * move) * (1 + out * 0.1);
  const cx = CX_CENTER + (CX_FINAL - CX_CENTER) * move;
  const width = height * LOGO_ASPECT;

  const exitGlitch = f >= EXIT ? 0.35 + 0.65 * rnd(f * 7) : 0;
  const flicker = f >= EXIT ? (rnd(f * 13) > 0.4 ? 1 : 0.3) : 1;
  // a couple of dead frames before ignition makes the hit land harder
  const preBlink = f === IGNITE - 2 || f === IGNITE - 1 ? 0.25 : 1;

  return (
    <AbsoluteFill style={{backgroundColor: '#000'}}>
      <Background
        shards={lit < 0 ? 0.12 : 0.75}
        glow={0.25 * clamp01(f / 20) + (lit >= 0 ? 0.85 * easeOut(lit / 8) : 0)}
        lines={clamp01(f / 12) * (lit < 0 ? 1.6 : 1)}
        pulse={lit < 0 ? 0.2 : 1}
      />

      {/* construction lines: drawn first, then recede behind the lit mark */}
      <div
        style={{
          position: 'absolute',
          left: cx - width / 2,
          top: 540 - height / 2,
          opacity: (lit < 0 ? 1 : 0.55) * preBlink * flicker,
        }}
      >
        <Logo frame={f * 1.7} height={height} part="guides" guides={1.5} />
      </div>

      {/* the mark itself is GLSL */}
      {lit >= -1 ? (
        <ShaderCanvas
          frag={LOGO_FRAG}
          style={{mixBlendMode: 'screen', opacity: flicker}}
          textures={{uLogo: 'logo-mark.png'}}
          uniforms={{
            uTime: f / FPS,
            uFrame: f,
            uCenter: [cx, 540],
            uHeight: height,
            uReveal: easeOut(lit / 9),
            uGlitch: Math.max(0, 1 - lit / 9) * 0.9 + exitGlitch,
            uFlash: Math.max(0, 1 - lit / 7),
            uGlow: 0.9,
            uSweep: ((f - SPLIT - 6) / 20) * 1.4 - 0.2,
            uRing: Math.max(0, lit) * 85,
            uRingAmp: lit >= 0 ? Math.max(0, 1 - lit / 16) * 0.8 : 0,
          }}
        />
      ) : null}

      {/* wordmark */}
      <div
        style={{
          position: 'absolute',
          left: TEXT_LEFT,
          top: 0,
          bottom: 0,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          gap: 16,
          opacity: flicker,
          transform: `scale(${1 + out * 0.06})`,
          transformOrigin: '0% 50%',
        }}
      >
        <Reveal frame={f} at={SPLIT + 8} dur={9}>
          <div style={{fontFamily: MONO, fontSize: 30, letterSpacing: '0.32em', color: MUTED}}>
            VRCHAT CLUB EVENT
          </div>
        </Reveal>
        <div
          style={{
            fontFamily: SERIF,
            fontSize: 190,
            lineHeight: 1,
            color: FG,
            display: 'flex',
            textShadow: '0 0 28px rgba(255,255,255,0.28)',
          }}
        >
          {WORD.map((ch, i) => {
            const p = easeOut((f - SPLIT - i * 1.6) / 9);
            return (
              <span
                key={i}
                style={{
                  display: 'inline-block',
                  opacity: p,
                  filter: `blur(${(1 - p) * 18}px)`,
                  marginRight: '0.012em',
                }}
              >
                {ch}
              </span>
            );
          })}
        </div>
        <Reveal frame={f} at={SPLIT + 12} dur={9}>
          <div style={{fontFamily: SERIF, fontWeight: 500, fontSize: 58, color: MUTED}}>“FLEX the chaos”</div>
        </Reveal>
      </div>

      {/* ignition flash, and the cut into the photo rush */}
      <AbsoluteFill style={{backgroundColor: '#fff', opacity: lit >= 0 ? 0.5 * Math.max(0, 1 - lit / 4) : 0}} />
      <AbsoluteFill style={{backgroundColor: '#fff', opacity: f >= 72 ? 0.85 : 0}} />
    </AbsoluteFill>
  );
};
