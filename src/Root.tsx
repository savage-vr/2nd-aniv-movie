import React from 'react';
import {Composition} from 'remotion';
import {LogoMark} from './components/Logo';
import {Teaser} from './Teaser';
import {DURATION, FPS} from './theme';

export const Root: React.FC = () => {
  return (
    <>
      <Composition id="Teaser" component={Teaser} durationInFrames={DURATION} fps={FPS} width={1920} height={1080} />
      {/* texture source for the intro's logo shader */}
      <Composition id="LogoMark" component={LogoMark} durationInFrames={1} fps={FPS} width={1191} height={1040} />
    </>
  );
};
