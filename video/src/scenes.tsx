import type { ReactNode } from 'react';
import { AbsoluteFill, Img, staticFile, useCurrentFrame } from 'remotion';

import { Phone } from './Phone';
import { C, progress, rise, SANS, SERIF } from './theme';

export const OVERLAP = 10; // frames each scene fades in over the previous one

/** Cross-fades a scene in over the one before it (the first scene starts on its own). */
export function FadeIn({ children, bg, first = false }: { children: ReactNode; bg: string; first?: boolean }) {
  const frame = useCurrentFrame();
  return <AbsoluteFill style={{ background: bg, opacity: first ? 1 : progress(frame, 0, OVERLAP) }}>{children}</AbsoluteFill>;
}

const headline = (size: number, color = C.navy) => ({ font: `600 ${size}px/1.02 ${SERIF}`, color, letterSpacing: '-0.025em', margin: 0, textWrap: 'balance' as const });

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
        <p style={{ ...headline(108), whiteSpace: 'nowrap', ...rise(frame, 20, 30) }}>It shouldn't be hard to find.</p>
      </AbsoluteFill>
    </FadeIn>
  );
}

export type FeatureProps = { kicker: string; title: string; note: string; media: string };

/** One part of the app: its name and a short line on the left, the real screen on the right. */
export function Feature({ kicker, title, note, media }: FeatureProps) {
  const frame = useCurrentFrame();
  return (
    <FadeIn bg={C.mist}>
      <AbsoluteFill style={{ flexDirection: 'row', alignItems: 'center', gap: 120, padding: '0 200px' }}>
        <div style={{ flex: 1 }}>
          <div style={{ font: `600 34px ${SANS}`, color: C.signalText, marginBottom: 22, ...rise(frame, 6) }}>{kicker}</div>
          <p style={{ ...headline(104), ...rise(frame, 10, 30) }}>{title}</p>
          <p style={{ font: `500 36px/1.4 ${SANS}`, color: C.slate, margin: '28px 0 0', maxWidth: 760, ...rise(frame, 16) }}>{note}</p>
        </div>
        <div style={rise(frame, 2, 60)}><Phone media={media} /></div>
      </AbsoluteFill>
    </FadeIn>
  );
}

/** The smaller parts of the app, three screens side by side. */
export function Montage({ title, items }: { title: string; items: { media: string; label: string }[] }) {
  const frame = useCurrentFrame();
  return (
    <FadeIn bg={C.paper}>
      <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', gap: 56 }}>
        <p style={{ ...headline(84), ...rise(frame, 4) }}>{title}</p>
        <div style={{ display: 'flex', gap: 72 }}>
          {items.map((it, i) => (
            <div key={it.media} style={{ textAlign: 'center', ...rise(frame, 8 + i * 5, 50) }}>
              <Phone media={it.media} width={300} />
              <div style={{ font: `600 32px ${SANS}`, color: C.navy, marginTop: 22 }}>{it.label}</div>
            </div>
          ))}
        </div>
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
        <p style={{ font: `500 38px/1.4 ${SANS}`, color: C.onNight, margin: '36px 0 0', ...rise(frame, 16) }}>
          An independent student project. Not an official SGT University app.
        </p>
      </AbsoluteFill>
    </FadeIn>
  );
}

/** The close: the brand line and where to get the app. Holds still for the last second. */
export function Closing({ url }: { url: string }) {
  const frame = useCurrentFrame();
  return (
    <FadeIn bg={C.paper}>
      <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', textAlign: 'center' }}>
        <Img src={staticFile('logo-mark.png')} style={{ width: 84, marginBottom: 44, ...rise(frame, 4) }} />
        <p style={{ ...headline(132), lineHeight: 0.98, ...rise(frame, 8, 30) }}>Find your people.<br />Find your way.</p>
        <div style={{ display: 'flex', alignItems: 'center', gap: 32, marginTop: 64, ...rise(frame, 18) }}>
          <span style={{ padding: '22px 40px', borderRadius: 999, background: C.navy, color: C.paper, font: `600 34px ${SANS}` }}>Download for Android</span>
          <span style={{ font: `600 38px ${SANS}`, color: C.signalText }}>{url}</span>
        </div>
      </AbsoluteFill>
    </FadeIn>
  );
}
