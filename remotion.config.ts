import {Config} from '@remotion/cli/config';

// GLSL needs a real GL backend in headless Chrome.
Config.setChromiumOpenGlRenderer('angle');
Config.setVideoImageFormat('jpeg');
Config.setJpegQuality(95);
Config.setCrf(20);
Config.setOverwriteOutput(true);
