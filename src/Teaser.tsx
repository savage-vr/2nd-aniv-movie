import React from 'react';
import {AbsoluteFill, Sequence} from 'remotion';
import {Intro} from './scenes/Intro';
import {Memories} from './scenes/Memories';
import {Numbers} from './scenes/Numbers';
import {Outro} from './scenes/Outro';
import {Thanks} from './scenes/Thanks';
import {SCENES} from './theme';

export const Teaser: React.FC = () => {
  return (
    <AbsoluteFill style={{backgroundColor: '#000'}}>
      <Sequence from={SCENES.intro.from} durationInFrames={SCENES.intro.dur}>
        <Intro />
      </Sequence>
      <Sequence from={SCENES.memories.from} durationInFrames={SCENES.memories.dur}>
        <Memories />
      </Sequence>
      <Sequence from={SCENES.numbers.from} durationInFrames={SCENES.numbers.dur}>
        <Numbers />
      </Sequence>
      <Sequence from={SCENES.thanks.from} durationInFrames={SCENES.thanks.dur}>
        <Thanks />
      </Sequence>
      <Sequence from={SCENES.outro.from} durationInFrames={SCENES.outro.dur}>
        <Outro />
      </Sequence>
    </AbsoluteFill>
  );
};
