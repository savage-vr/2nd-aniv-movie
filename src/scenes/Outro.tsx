import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {Background} from '../components/Background';
import {Logo} from '../components/Logo';
import data from '../data/events.json';
import {DIM, FG, MONO, MUTED, SCENES, SERIF, clamp01} from '../theme';

const aniv = data.events[data.events.length - 1];
const byRole = (role: string) => aniv.cast.filter((c) => c.roles.includes(role)).map((c) => c.name);
const WEEKDAYS = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
const [y, m, d] = aniv.date.split('-').map(Number);
const weekday = WEEKDAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];

/** Appears in place: opacity only, no movement. */
const Fade: React.FC<{frame: number; at: number; children: React.ReactNode}> = ({frame, at, children}) => (
  <div style={{opacity: clamp01((frame - at) / 6)}}>{children}</div>
);

const Lineup: React.FC<{role: string; names: string[]}> = ({role, names}) => (
  <div style={{display: 'flex', gap: 30, alignItems: 'baseline'}}>
    <div style={{fontFamily: MONO, fontSize: 24, letterSpacing: '0.3em', color: DIM, flex: '0 0 70px'}}>{role}</div>
    <div style={{fontFamily: SERIF, fontSize: 36, color: FG, lineHeight: 1.35, flex: 1, whiteSpace: 'pre-wrap'}}>
      {names.map((n, i) => (
        <span key={n}>
          {i > 0 ? <span style={{color: DIM}}>{'  /  '}</span> : null}
          {n}
        </span>
      ))}
    </div>
  </div>
);

export const Outro: React.FC = () => {
  const f = useCurrentFrame();
  const fade = clamp01((f - (SCENES.outro.dur - 9)) / 8);
  return (
    <AbsoluteFill style={{backgroundColor: '#000'}}>
      <Background shards={0.45} glow={1} pulse={0.6} />
      <AbsoluteFill style={{flexDirection: 'row', alignItems: 'center', padding: '0 120px', gap: 80}}>
        <div style={{flex: '0 0 auto', opacity: clamp01(f / 8)}}>
          <Logo frame={f * 2.2 + 10} height={400} guides={0.7} />
        </div>
        <div style={{display: 'flex', flexDirection: 'column', gap: 16, flex: 1, minWidth: 0}}>
          <Fade frame={f} at={2}>
            <div style={{fontFamily: MONO, fontSize: 28, letterSpacing: '0.3em', color: MUTED}}>NEXT — VRCHAT</div>
          </Fade>
          <Fade frame={f} at={5}>
            <div style={{fontFamily: SERIF, fontSize: 90, lineHeight: 1.08, color: FG, whiteSpace: 'nowrap'}}>
              {aniv.name}
            </div>
          </Fade>
          <Fade frame={f} at={12}>
            <div style={{fontFamily: MONO, fontSize: 54, letterSpacing: '0.16em', color: FG}}>
              {aniv.date.replace(/-/g, '.')} <span style={{color: MUTED}}>{weekday}</span>
            </div>
          </Fade>
          <div style={{height: 14}} />
          <Fade frame={f} at={20}>
            <Lineup role="DJ" names={byRole('DJ')} />
          </Fade>
          <Fade frame={f} at={25}>
            <Lineup role="VJ" names={byRole('VJ')} />
          </Fade>
        </div>
      </AbsoluteFill>
      <AbsoluteFill style={{justifyContent: 'flex-end', padding: '0 120px 56px'}}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            fontFamily: MONO,
            fontSize: 26,
            letterSpacing: '0.2em',
            color: MUTED,
            borderTop: '1px solid rgba(255,255,255,0.16)',
            paddingTop: 22,
          }}
        >
          <span>savage-vrc.club</span>
          <span>#SAVAGE_vr</span>
          <span>@vrcsavageinfo</span>
        </div>
      </AbsoluteFill>
      <AbsoluteFill style={{backgroundColor: '#000', opacity: fade}} />
    </AbsoluteFill>
  );
};
