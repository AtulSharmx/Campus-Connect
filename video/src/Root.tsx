import { Composition } from 'remotion';

import { Film, FPS, filmFrames } from './Film';
import { ShareCard } from './ShareCard';

export const Root = () => (
  <>
    <Composition id="CampusConnectFilm" component={Film} width={1920} height={1080} fps={FPS} durationInFrames={filmFrames} />
    <Composition id="ShareCard" component={ShareCard} width={1200} height={630} fps={FPS} durationInFrames={1} />
  </>
);
