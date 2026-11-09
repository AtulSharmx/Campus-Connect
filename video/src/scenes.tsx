import type { ReactNode } from 'react';
import { AbsoluteFill, getRemotionEnvironment, Img, Sequence, staticFile, useCurrentFrame } from 'remotion';

import { type ClipId, Phone, still } from './Phone';
import { C, progress, rise, SANS, SERIF } from './theme';

export const OVERLAP = 10; // frames each scene fades in over the previous one

/** Brings a scene in over the one before it: its background fades in over OVERLAP frames, covering the old
 *  scene, and only then do its words and screen arrive (shifted by OVERLAP), so nothing from two scenes is
 *  ever on screen at once. The first scene starts on its own. */
export function FadeIn({ children, bg, first = false }: { children: ReactNode; bg: string; first?: boolean }) {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: bg, opacity: first ? 1 : progress(frame, 0, OVERLAP) }}>
      {first ? children : <Sequence from={OVERLAP} layout="none">{children}</Sequence>}
    </AbsoluteFill>
  );
}

const headline = (size: number, color = C.navy) => ({ font: `600 ${size}px/1.02 ${SERIF}`, color, letterSpacing: '-0.025em', margin: 0, textWrap: 'balance' as const });
const noteStyle = { font: `500 36px/1.4 ${SANS}`, color: C.slate, margin: '28px 0 0', maxWidth: 720, textWrap: 'balance' as const };

export function Opening() {
  const frame = useCurrentFrame();
  return (
    <FadeIn bg={C.paper} first>
      <AbsoluteFill style={{ justifyContent: 'center', padding: '0 200px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 56, ...rise(frame, 0) }}>
          <Img src={staticFile('logo-mark.png')} style={{ width: 54 }} />
          <span style={{ font: `600 30px ${SANS}`, color: C.navy }}>Campus Connect</span>
        </div>
        <p style={{ ...headline(108), whiteSpace: 'nowrap', ...rise(frame, 8, 30) }}>There's a lot happening at SGT.</p>
        <p style={{ ...headline(108), whiteSpace: 'nowrap', ...rise(frame, 26, 30) }}>It shouldn't be hard to find.</p>
      </AbsoluteFill>
    </FadeIn>
  );
}

/** A moment worth seeing up close: from clip frame `from` until `to`, the film cuts to a band of the screen
 *  (clip pixels `y` to `y + h`, full width) shown large, with one line saying what is happening. */
export type CloseUp = { from: number; to: number; y: number; h: number; caption: string };

export type FeatureProps = {
  kicker: string;
  title: string;
  note: string;
  clip: ClipId;
  /** Phone on the left, words on the right. Alternating keeps the cut from feeling like a slideshow. */
  flip?: boolean;
  bg?: string;
  closeUps?: CloseUp[];
  /** This scene's recording is due to be replaced (see RECORDINGS-NEEDED.md); marked in the Studio only. */
  replace?: boolean;
};

/** One part of the app: its name and a short line beside the real recording, with matching cuts to
 *  close-ups of the interactions that matter (same frame, same footage, just closer). */
export function Feature(props: FeatureProps) {
  return <FadeIn bg={props.bg ?? C.mist}><FeatureBody {...props} /></FadeIn>;
}

function FeatureBody({ kicker, title, note, clip, flip = false, closeUps = [], replace = false }: FeatureProps) {
  const frame = useCurrentFrame(); // clip frame: FadeIn starts the content when the clip starts
  const close = closeUps.find((c) => frame >= c.from && frame < c.to);
  return (
    <>
      {close ? <CloseUpShot clip={clip} shot={close} frame={frame} /> : (
        <AbsoluteFill style={{ flexDirection: flip ? 'row-reverse' : 'row', alignItems: 'center', gap: 140, padding: '0 190px' }}>
          <div style={{ flex: 1 }}>
            <div style={{ font: `600 34px ${SANS}`, color: C.signalText, marginBottom: 22, ...rise(frame, 0) }}>{kicker}</div>
            <p style={{ ...headline(100), ...rise(frame, 4, 30) }}>{title}</p>
            <p style={{ ...noteStyle, ...rise(frame, 12) }}>{note}</p>
          </div>
          <div style={rise(frame, 0, 60)}><Phone clip={clip} /></div>
        </AbsoluteFill>
      )}
      {replace && getRemotionEnvironment().isStudio && (
        // Studio only, never rendered.
        <div style={{ position: 'absolute', top: 24, left: 24, font: `600 22px ${SANS}`, color: '#b45309' }}>Replacement recording needed</div>
      )}
    </>
  );
}

const CLOSE_W = 1240; // widest the screen band is shown
const CLOSE_H = 760; // tallest

function CloseUpShot({ clip, shot, frame }: { clip: ClipId; shot: CloseUp; frame: number }) {
  const scale = Math.min(CLOSE_W / 720, CLOSE_H / shot.h);
  return (
    <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', gap: 44 }}>
      <div style={{ padding: 14, borderRadius: 52, background: C.paper, boxShadow: '0 60px 120px -60px rgba(22,59,94,.55)' }}>
        <div style={{ width: 720 * scale, height: shot.h * scale, borderRadius: 40, overflow: 'hidden', position: 'relative' }}>
          <Img src={still(clip, frame)} style={{ position: 'absolute', left: 0, top: -shot.y * scale, width: 720 * scale, height: 1514 * scale }} />
        </div>
      </div>
      <p style={{ font: `600 38px ${SANS}`, color: C.navy, margin: 0, ...rise(frame, shot.from + 4, 16) }}>{shot.caption}</p>
    </AbsoluteFill>
  );
}

/** Two small parts of the app side by side, each with its own recording and line. */
export function Pair({ title, items }: { title: string; items: { clip: ClipId; label: string; line: string }[] }) {
  const frame = useCurrentFrame();
  return (
    <FadeIn bg={C.paper}>
      <AbsoluteFill style={{ flexDirection: 'row', alignItems: 'center', gap: 110, padding: '0 150px 0 190px' }}>
        <p style={{ ...headline(100), flex: 1, ...rise(frame, 8, 30) }}>{title}</p>
        {items.map((it, i) => (
          <div key={it.clip} style={{ width: 380, ...rise(frame, 2 + i * 6, 60) }}>
            <Phone clip={it.clip} width={380} />
            <div style={{ font: `600 30px ${SANS}`, color: C.navy, marginTop: 26 }}>{it.label}</div>
            <div style={{ font: `500 26px/1.35 ${SANS}`, color: C.slate, marginTop: 6, minHeight: '2.7em', textWrap: 'balance' }}>{it.line}</div>
          </div>
        ))}
      </AbsoluteFill>
    </FadeIn>
  );
}

/** Who made it, and what it is not. */
export function Statement() {
  const frame = useCurrentFrame();
  return (
    <FadeIn bg={C.night}>
      <AbsoluteFill style={{ justifyContent: 'center', padding: '0 200px' }}>
        <p style={{ ...headline(112, C.paper), ...rise(frame, 6, 30) }}>Built by three SGT students.</p>
        <p style={{ font: `500 38px/1.45 ${SANS}`, color: C.onNight, margin: '36px 0 0', maxWidth: 1200, textWrap: 'balance', ...rise(frame, 18) }}>
          Atul, Ishan and Jatin. An independent student project, not an official SGT University app.
        </p>
      </AbsoluteFill>
    </FadeIn>
  );
}

/** The close: the brand line. No web address until the domain is confirmed live. */
export function Closing() {
  const frame = useCurrentFrame();
  return (
    <FadeIn bg={C.paper}>
      <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', textAlign: 'center' }}>
        <Img src={staticFile('logo-mark.png')} style={{ width: 84, marginBottom: 44, ...rise(frame, 4) }} />
        <p style={{ ...headline(132), lineHeight: 0.98, ...rise(frame, 8, 30) }}>Find your people.<br />Find your way.</p>
        <p style={{ font: `600 36px ${SANS}`, color: C.signalText, margin: '60px 0 0', ...rise(frame, 20) }}>Campus Connect for Android</p>
      </AbsoluteFill>
    </FadeIn>
  );
}
