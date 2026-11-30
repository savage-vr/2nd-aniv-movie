import {loadFont as loadSerif} from '@remotion/google-fonts/IBMPlexSerif';
import {loadFont as loadMono} from '@remotion/google-fonts/IBMPlexMono';

const serif = loadSerif('normal', {weights: ['400', '500'], subsets: ['latin']});
const mono = loadMono('normal', {weights: ['400', '500'], subsets: ['latin']});

// Same faces as savage-vrc.club. Japanese falls back to the system Mincho.
export const SERIF = `${serif.fontFamily}, "Hiragino Mincho ProN", "Yu Mincho", "Noto Serif JP", serif`;
export const MONO = `${mono.fontFamily}, "Hiragino Kaku Gothic ProN", "Noto Sans JP", monospace`;

export const FG = '#f2f2f3';
export const MUTED = '#a1a1a8';
export const DIM = '#7a7a80';

export const FPS = 30;
export const BEAT = 15; // frames per beat @ 120 BPM
export const DURATION = 510; // 17s = 34 beats

/** Scene boundaries in frames (all on the beat grid). */
export const SCENES = {
  intro: {from: 0, dur: 75},
  memories: {from: 75, dur: 120},
  numbers: {from: 195, dur: 75},
  thanks: {from: 270, dur: 60},
  outro: {from: 330, dur: 180}, // ~1s build, then a 5s hold
} as const;

/** 1 on the beat, decaying to 0 before the next one. */
export const beatPulse = (frame: number, sharp = 3) => {
  const p = (((frame % BEAT) + BEAT) % BEAT) / BEAT;
  return Math.pow(1 - p, sharp);
};

export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
export const easeOut = (x: number) => 1 - Math.pow(1 - clamp01(x), 3);
export const easeInOut = (x: number) => {
  const t = clamp01(x);
  return t * t * (3 - 2 * t);
};
/** Deterministic 0..1 hash (never Math.random in a render). */
export const rnd = (n: number) => {
  let x = Math.imul((n | 0) ^ 0x9e3779b9, 0x85ebca6b);
  x ^= x >>> 13;
  x = Math.imul(x, 0xc2b2ae35);
  x ^= x >>> 16;
  return (x >>> 0) / 4294967295;
};
