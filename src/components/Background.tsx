import React from 'react';
import {useCurrentFrame} from 'remotion';
import {ShaderCanvas} from '../gl/ShaderCanvas';
import {BG_FRAG} from '../gl/shaders';
import {BEAT, FPS, beatPulse} from '../theme';

/** GLSL backdrop. Uses the global frame so the smoke flows continuously across scenes. */
export const Background: React.FC<{
  shards?: number;
  glow?: number;
  lines?: number;
  pulse?: number;
  style?: React.CSSProperties;
}> = ({shards = 0.5, glow = 1, lines = 1, pulse = 1, style}) => {
  const frame = useCurrentFrame();
  return (
    <ShaderCanvas
      frag={BG_FRAG}
      style={style}
      uniforms={{
        uTime: frame / FPS,
        uFrame: frame,
        uBeat: Math.floor(frame / BEAT),
        uPulse: beatPulse(frame) * pulse,
        uShards: shards,
        uGlow: glow,
        uLines: lines,
      }}
    />
  );
};
