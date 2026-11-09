import type { ReactNode } from 'react';
import { AbsoluteFill, Sequence } from 'remotion';

import { C, FPS, useFonts } from './theme';
import { Closing, Feature, Opening, OVERLAP, Pair, Statement } from './scenes';
import clipFrames from './clip-frames.json';

export { FPS };

// The film: real recordings cut by edl.json (see EDL.md). A scene that shows a clip lasts the clip's
// length plus a short hold on its last frame, so every line has time to be read; the next scene
// fades in over the final OVERLAP frames. Scene content starts OVERLAP frames in (see FadeIn), so holds
// must be at least OVERLAP.
const hold = (clip: keyof typeof clipFrames, extra: number) => clipFrames[clip] + extra;

// Close-ups (clip frames and clip pixels; the last one runs to the end of the scene, through its hold).
const END = Infinity;
const NOTICES_UP = [
  { from: 144, to: 178, y: 230, h: 470, caption: 'Where is this? opens the place.' },
  { from: 178, to: END, y: 230, h: 470, caption: "I'm going adds you to the count." },
];
const CLUBS_UP = [{ from: 150, to: END, y: 1000, h: 460, caption: 'Follow a club to see its news first.' }];
const ASK_UP = [
  { from: 50, to: 109, y: 560, h: 340, caption: 'A real question, typed in Hinglish.' },
  { from: 131, to: END, y: 84, h: 560, caption: 'Answered from campus info, with Show location.' },
];
const PLACES_UP = [{ from: 40, to: END, y: 470, h: 536, caption: 'Pick a block: where it is, and what is inside.' }];

type Scene = { frames: number; node: ReactNode };
const SCENES: Scene[] = [
  { frames: 105, node: <Opening /> },
  { frames: hold('opening', 20), node: <Feature kicker="Campus Connect" title="One app for campus." note="Notices, clubs, places and people at SGT, in one Android app." clip="opening" bg={C.paper} /> },
  { frames: hold('notices', 20), node: <Feature kicker="Notices" title="Know what's on." note="University and club notices, with the dates and the place." clip="notices" flip closeUps={NOTICES_UP} /> },
  { frames: hold('clubs', 20), node: <Feature kicker="Clubs" title="Find your club." note="What each club does, the time it takes, and who is open now." clip="clubs" closeUps={CLUBS_UP} /> },
  { frames: hold('ask-me', 55), node: <Feature kicker="Ask Me" title="Ask like you'd ask a senior." note="In English or Hinglish." clip="ask-me" flip bg={C.paper} closeUps={ASK_UP} /> },
  { frames: hold('places', 30), node: <Feature kicker="Places" title="Know where to go." note="Find the block, then the place you need." clip="places" closeUps={PLACES_UP} /> },
  { frames: hold('teammates', 20), node: <Feature kicker="Find teammates" title="Find your team." note="Post what you are building. See who wants in." clip="teammates" flip replace /> },
  {
    frames: hold('voice', 24),
    node: <Pair title="Have a say." items={[
      { clip: 'polls', label: 'Polls', line: 'Vote, and see the result.' },
      { clip: 'voice', label: 'Campus Voice', line: 'Tell the team what should get better.' },
    ]} />,
  },
  { frames: hold('lost-found', 35), node: <Feature kicker="Lost & Found" title="Lost it? Found it?" note="Post what you lost, or what you found." clip="lost-found" replace /> },
  { frames: 110, node: <Statement /> },
  { frames: 120, node: <Closing /> },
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
