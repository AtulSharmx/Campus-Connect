import { Composition } from 'remotion';

import { Film, FPS, filmFrames } from './Film';

export const Root = () => (
  <Composition id="CampusConnectFilm" component={Film} width={1920} height={1080} fps={FPS} durationInFrames={filmFrames} />
);
