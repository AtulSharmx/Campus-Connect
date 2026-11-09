import { getRemotionEnvironment, Img, interpolate, OffthreadVideo, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';

import { C, SANS } from './theme';

// A real app screen in the same quiet frame the website uses: white border, soft navy shadow, no fake device.
// `media` is a screen recording (.mp4, preferred) or a still from public/screens while the recording is missing.
export function Phone({ media, width = 440 }: { media: string; width?: number }) {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const src = staticFile(media);
  const isVideo = media.endsWith('.mp4');
  // Stills get a very slow push-in so the frame is not dead; recordings play as they are.
  const scale = isVideo ? 1 : interpolate(frame, [0, durationInFrames], [1, 1.025]);
  return (
    <div style={{ position: 'relative', width, padding: 14, borderRadius: 60, background: C.paper, boxShadow: '0 60px 120px -60px rgba(22,59,94,.55)' }}>
      <div style={{ borderRadius: 48, overflow: 'hidden', aspectRatio: '738 / 1600', background: C.mist }}>
        {isVideo
          ? <OffthreadVideo src={src} muted style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'top' }} />
          : <Img src={src} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'top', transform: `scale(${scale})`, transformOrigin: 'top center' }} />}
      </div>
      {!isVideo && getRemotionEnvironment().isStudio && (
        // Studio only, never rendered: marks scenes still waiting for their real recording.
        <div style={{ position: 'absolute', top: -34, left: 0, font: `600 18px ${SANS}`, color: '#b45309' }}>Still image: recording needed</div>
      )}
    </div>
  );
}
