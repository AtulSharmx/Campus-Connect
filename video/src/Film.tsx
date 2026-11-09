import { useEffect, useState } from 'react';
import {
  AbsoluteFill, Img, OffthreadVideo, Sequence, continueRender, delayRender, interpolate, spring, staticFile,
  useCurrentFrame, useVideoConfig,
} from 'remotion';

export const FPS = 30;

// The film, scene by scene. Each feature shows one phone screen: a still from public/screens today.
// When the screen recordings arrive, drop them in public/recordings and point `media` at the .mp4.
const SCENES = [
  { media: 'screens/ask-me.jpg', title: 'Ask like you would ask a senior.', note: 'English, Hindi or Hinglish' },
  { media: 'screens/notices.jpg', title: 'Notices worth knowing.', note: 'University and club updates in one list' },
  { media: 'screens/clubs.jpg', title: 'Find your club.', note: 'Who is taking members, and what it takes' },
  { media: 'screens/places.jpg', title: 'Find your way.', note: 'Blocks, offices, food and study spots' },
  { media: 'screens/teammates.jpg', title: 'Find your team.', note: 'For the hackathon, the project, the idea' },
  { media: 'screens/lost-found.jpg', title: 'Find what you lost.', note: 'Handovers happen in person' },
];
const TITLE = 3 * FPS;
const SCENE = 4 * FPS;
const END = 4 * FPS;
export const filmFrames = TITLE + SCENES.length * SCENE + END;

const NAVY = '#163b5e';
const SIGNAL = '#0097ff';
const PAPER = '#ffffff';
const MIST = '#eef3f8';

// Fonts must be loaded before a frame is captured, or the render falls back to a system font.
export function useFonts() {
  const [handle] = useState(() => delayRender('fonts'));
  useEffect(() => {
    const faces = [
      new FontFace('Newsreader', `url(${staticFile('fonts/Newsreader-latin.woff2')})`, { weight: '400 700' }),
      new FontFace('General Sans', `url(${staticFile('fonts/GeneralSans-Medium.otf')})`, { weight: '500' }),
    ];
    Promise.all(faces.map((f) => f.load().then(() => document.fonts.add(f)))).then(() => continueRender(handle));
  }, [handle]);
}

const rise = (frame: number, fps: number, delay = 0) => {
  const s = spring({ frame: frame - delay, fps, config: { damping: 200 } });
  return { opacity: s, transform: `translateY(${interpolate(s, [0, 1], [30, 0])}px)` };
};

function Title() {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return (
    <AbsoluteFill style={{ background: PAPER, justifyContent: 'center', padding: '0 180px' }}>
      <Img src={staticFile('logo-mark.png')} style={{ width: 96, marginBottom: 48, ...rise(frame, fps) }} />
      <div style={{ font: '600 132px/1 Newsreader', color: NAVY, letterSpacing: '-0.025em', ...rise(frame, fps, 6) }}>Find your people.</div>
      <div style={{ font: '600 132px/1.1 Newsreader', color: NAVY, letterSpacing: '-0.025em', ...rise(frame, fps, 12) }}>Find your way.</div>
    </AbsoluteFill>
  );
}

function Screen({ media, title, note }: (typeof SCENES)[number]) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = spring({ frame, fps, config: { damping: 200 } });
  const src = staticFile(media);
  return (
    <AbsoluteFill style={{ background: MIST, flexDirection: 'row', alignItems: 'center', gap: 120, padding: '0 180px' }}>
      <div style={{ flex: 1 }}>
        <div style={{ font: '500 34px/1.3 "General Sans"', color: SIGNAL, marginBottom: 24, ...rise(frame, fps, 4) }}>{note}</div>
        <div style={{ font: '600 96px/1.05 Newsreader', color: NAVY, letterSpacing: '-0.02em', ...rise(frame, fps, 8) }}>{title}</div>
      </div>
      <div style={{
        width: 420, padding: 14, borderRadius: 56, background: PAPER, boxShadow: '0 60px 120px -50px rgba(22,59,94,.45)',
        transform: `translateY(${interpolate(enter, [0, 1], [80, 0])}px)`, opacity: enter,
      }}>
        {media.endsWith('.mp4')
          ? <OffthreadVideo src={src} muted style={{ width: '100%', borderRadius: 44 }} />
          : <Img src={src} style={{ width: '100%', borderRadius: 44 }} />}
      </div>
    </AbsoluteFill>
  );
}

function End() {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return (
    <AbsoluteFill style={{ background: NAVY, justifyContent: 'center', alignItems: 'center', textAlign: 'center' }}>
      <div style={{ font: '600 110px/1.05 Newsreader', color: PAPER, letterSpacing: '-0.02em', ...rise(frame, fps) }}>Campus Connect</div>
      <div style={{ font: '500 40px/1.4 "General Sans"', color: '#cfe0f0', marginTop: 28, ...rise(frame, fps, 8) }}>Made by students, for students.</div>
      <div style={{ font: '500 44px/1.4 "General Sans"', color: PAPER, marginTop: 56, ...rise(frame, fps, 16) }}>campusconnets.in</div>
    </AbsoluteFill>
  );
}

export function Film() {
  useFonts();
  return (
    <AbsoluteFill style={{ background: PAPER }}>
      <Sequence durationInFrames={TITLE}><Title /></Sequence>
      {SCENES.map((s, i) => (
        <Sequence key={s.media} from={TITLE + i * SCENE} durationInFrames={SCENE}><Screen {...s} /></Sequence>
      ))}
      <Sequence from={TITLE + SCENES.length * SCENE} durationInFrames={END}><End /></Sequence>
    </AbsoluteFill>
  );
}
