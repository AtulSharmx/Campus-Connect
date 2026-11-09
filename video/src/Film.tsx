import type { ReactNode } from 'react';
import { AbsoluteFill, Sequence } from 'remotion';

import { Closing, Feature, Montage, Opening, OVERLAP, Statement } from './scenes';
import { C, FPS, useFonts } from './theme';

export { FPS };

// The address on the end card. Not confirmed live yet: check the domain before the final render.
export const DOWNLOAD_URL = 'campusconnets.in/download';

// The 30-second storyboard (see STORYBOARD.md). Each scene names the recording it needs in
// public/recordings; until a recording exists the matching still from public/screens stands in.
const media = (recording: string, still: string) => recording || `screens/${still}.jpg`;
const R = {
  notices: '', // recordings/notices.mp4
  clubs: '', // recordings/clubs.mp4
  askMe: '', // recordings/ask-me.mp4
  places: '', // recordings/places.mp4
  teammates: '', // recordings/teammates.mp4
  lostFound: '', // recordings/lost-found.mp4
  polls: '', // recordings/polls.mp4
  voice: '', // recordings/voice.mp4
};

type Scene = { frames: number; node: ReactNode };
const SCENES: Scene[] = [
  { frames: 96, node: <Opening /> },
  { frames: 105, node: <Feature kicker="Notices" title="Know what's on." note="University and club notices, with the dates that matter." media={media(R.notices, 'notices')} /> },
  { frames: 105, node: <Feature kicker="Clubs" title="Find your club." note="What each club does, and who is taking members." media={media(R.clubs, 'clubs')} /> },
  { frames: 120, node: <Feature kicker="Ask Me" title="Ask like you'd ask a senior." note="In English, Hindi or Hinglish." media={media(R.askMe, 'ask-me')} /> },
  { frames: 105, node: <Feature kicker="Places" title="Find your way." note="Blocks, offices, food and study spots." media={media(R.places, 'places')} /> },
  { frames: 105, node: <Feature kicker="Find teammates" title="Find your team." note="For the hackathon, the project, the idea." media={media(R.teammates, 'teammates')} /> },
  // Polls and Campus Voice have no screenshot yet: the home screen stands in until their recordings exist.
  { frames: 78, node: <Montage title="And the everyday things." items={[
    { media: media(R.lostFound, 'lost-found'), label: 'Lost & Found' },
    { media: media(R.polls, 'home'), label: 'Polls' },
    { media: media(R.voice, 'home'), label: 'Campus Voice' },
  ]} /> },
  { frames: 90, node: <Statement /> },
  { frames: 96, node: <Closing url={DOWNLOAD_URL} /> },
];

/** Plays scenes back to back; each one after the first starts OVERLAP frames early and cross-fades in. */
function Timeline({ scenes }: { scenes: Scene[] }) {
  let start = 0;
  return (
    <AbsoluteFill style={{ background: C.paper }}>
      {scenes.map((s, i) => {
        const from = i === 0 ? 0 : start - OVERLAP;
        const length = s.frames + (i === 0 ? 0 : OVERLAP);
        start += s.frames;
        return <Sequence key={i} from={from} durationInFrames={length}>{s.node}</Sequence>;
      })}
    </AbsoluteFill>
  );
}

export const filmFrames = SCENES.reduce((n, s) => n + s.frames, 0);

export function Film() {
  useFonts();
  return <Timeline scenes={SCENES} />;
}

// The 7-second sample: the opening into Ask Me, made only from assets we have.
const SAMPLE = [SCENES[0], { ...SCENES[3], frames: 114 }];
export const sampleFrames = SAMPLE.reduce((n, s) => n + s.frames, 0);

export function FilmSample() {
  useFonts();
  return <Timeline scenes={SAMPLE} />;
}
