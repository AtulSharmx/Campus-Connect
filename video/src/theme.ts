import { useEffect, useState } from 'react';
import { continueRender, delayRender, Easing, interpolate, staticFile } from 'remotion';

export const FPS = 30;

// Same palette and type as the frozen website (website/site.css), so the film and the page match.
export const C = {
  paper: '#ffffff',
  mist: '#eef3f8',
  ink: '#102133',
  navy: '#163b5e',
  night: '#0e2a45',
  signal: '#0097ff',
  signalText: '#006fbd',
  slate: '#475a6d',
  onNight: '#d3e1ef',
};
export const SERIF = 'Newsreader';
export const SANS = '"General Sans"';

// The website's easing curve, cubic-bezier(.2, .7, .2, 1).
export const ease = Easing.bezier(0.2, 0.7, 0.2, 1);

/** 0 to 1 over `duration` frames starting at `delay`, eased like the website. */
export const progress = (frame: number, delay = 0, duration = 18) =>
  interpolate(frame - delay, [0, duration], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: ease });

/** Text and screens arrive the way the website's do: a short rise with a fade. */
export const rise = (frame: number, delay = 0, distance = 24) => {
  const p = progress(frame, delay);
  return { opacity: p, transform: `translateY(${(1 - p) * distance}px)` };
};

// Fonts must be loaded before a frame is captured, or the render falls back to a system font.
export function useFonts() {
  const [handle] = useState(() => delayRender('fonts'));
  useEffect(() => {
    const faces = [
      new FontFace('Newsreader', `url(${staticFile('fonts/Newsreader-latin.woff2')})`, { weight: '400 700' }),
      new FontFace('General Sans', `url(${staticFile('fonts/GeneralSans-Medium.otf')})`, { weight: '500' }),
      new FontFace('General Sans', `url(${staticFile('fonts/GeneralSans-Semibold.otf')})`, { weight: '600' }),
    ];
    Promise.all(faces.map((f) => f.load().then(() => document.fonts.add(f)))).then(() => continueRender(handle));
  }, [handle]);
}
