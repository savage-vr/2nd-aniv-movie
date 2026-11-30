import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {Background} from '../components/Background';
import {Reveal} from '../components/Reveal';
import data from '../data/events.json';
import tweets from '../data/tweets.json';
import {BEAT, DIM, FG, MONO, MUTED, SERIF, clamp01, easeOut} from '../theme';

const ROWS = 6;
const rows: string[][] = Array.from({length: ROWS}, () => []);
data.artists.forEach((name, i) => rows[i % ROWS].push(name));

const Stat: React.FC<{frame: number; at: number; value: number; label: string; sub?: string}> = ({
  frame,
  at,
  value,
  label,
  sub,
}) => {
  const n = Math.round(value * easeOut((frame - at) / 14));
  return (
    <Reveal frame={frame} at={at} dur={10}>
      <div style={{display: 'flex', alignItems: 'baseline', gap: 28}}>
        <div
          style={{
            fontFamily: SERIF,
            fontSize: 190,
            lineHeight: 1.02,
            color: FG,
            minWidth: 330,
            textAlign: 'right',
            fontVariantNumeric: 'tabular-nums',
          }}
        >
          {n.toLocaleString('en-US')}
        </div>
        <div>
          <div style={{fontFamily: MONO, fontSize: 40, letterSpacing: '0.3em', color: FG}}>{label}</div>
          {sub ? (
            <div style={{fontFamily: MONO, fontSize: 22, letterSpacing: '0.16em', color: DIM, marginTop: 6}}>
              {sub}
            </div>
          ) : null}
        </div>
      </div>
    </Reveal>
  );
};

export const Numbers: React.FC = () => {
  const f = useCurrentFrame();
  const stats = tweets.stats;
  return (
    <AbsoluteFill style={{backgroundColor: '#000'}}>
      <Background shards={0.9} glow={1.1} />
      {/* everyone who has played, drifting behind */}
      <AbsoluteFill
        style={{justifyContent: 'space-between', padding: '28px 0', opacity: 0.9 * clamp01(f / 10)}}
        hidden
      >
        {rows.map((names, r) => {
          const dir = r % 2 === 0 ? -1 : 1;
          const line = [...names, ...names, ...names].join('   /   ');
          return (
            <div
              key={r}
              style={{
                fontFamily: SERIF,
                fontSize: 96,
                lineHeight: 1.5,
                whiteSpace: 'nowrap',
                color: 'transparent',
                WebkitTextStroke: '1.5px rgba(255,255,255,0.24)',
                transform: `translateX(${dir * (f * 5 + r * 130) - (dir > 0 ? 2600 : 200)}px)`,
              }}
            >
              {line}
            </div>
          );
        })}
      </AbsoluteFill>
      <AbsoluteFill
        style={{background: 'radial-gradient(ellipse at 50% 50%, rgba(0,0,0,0.25) 0%, rgba(0,0,0,0.78) 100%)'}}
      />
      <AbsoluteFill
        style={{flexDirection: 'row', alignItems: 'center', padding: '0 110px', gap: 70}}
      >
        <div style={{display: 'flex', flexDirection: 'column', gap: 6, flex: '0 0 auto'}}>
          <Stat frame={f} at={0} value={2} label="YEARS" sub="SINCE 2024.11.12" />
          <Stat frame={f} at={BEAT} value={data.events.length} label="EVENTS" sub="VOL.1 → 2ND ANNIVERSARY" />
          <Stat frame={f} at={BEAT * 2} value={data.artists.length} label="ARTISTS" sub="DJ / VJ" />
        </div>
        <div style={{flex: 1, display: 'flex', flexDirection: 'column', gap: 26, alignItems: 'flex-end'}}>
          <Reveal frame={f} at={BEAT * 3} dur={10}>
            <div style={{textAlign: 'right'}}>
              <div style={{fontFamily: SERIF, fontSize: 120, color: FG, lineHeight: 1.1}}>#SAVAGE_vr</div>
              <div style={{fontFamily: MONO, fontSize: 30, letterSpacing: '0.2em', color: MUTED, marginTop: 14}}>
                {stats.posts.toLocaleString('en-US')} POSTS · {stats.people} PEOPLE · {stats.likes.toLocaleString('en-US')} LIKES
              </div>
            </div>
          </Reveal>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
