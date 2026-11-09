import { Img, staticFile, useCurrentFrame } from 'remotion';

import { C } from './theme';
import clipFrames from './clip-frames.json';

export type ClipId = keyof typeof clipFrames;

// A real app recording in the same quiet frame the website uses: white border, soft navy shadow, no fake
// device. scripts/make-clips.py writes every clip as numbered stills (720 x 1514, status bar removed), one
// per film frame, and the phone shows the still for the current frame. Video elements were not reliable
// here: Html5Video seeks drifted by up to 3 frames, and OffthreadVideo needs Remotion's compositor, which
// Windows Application Control blocks on the main dev PC. When the scene runs longer than the clip, the
// last frame holds, so the screen never goes blank or loops.
/** The still for this clip at this frame, holding on the last one. */
export const still = (clip: ClipId, frame: number) =>
  staticFile(`frames/${clip}/${String(Math.min(frame, clipFrames[clip] - 1)).padStart(4, '0')}.jpg`);

export function Phone({ clip, width = 460 }: { clip: ClipId; width?: number }) {
  const frame = useCurrentFrame();
  return (
    <div style={{ width, padding: 14, borderRadius: 60, background: C.paper, boxShadow: '0 60px 120px -60px rgba(22,59,94,.55)' }}>
      <div style={{ borderRadius: 48, overflow: 'hidden', aspectRatio: '720 / 1514', background: C.mist }}>
        <Img src={still(clip, frame)} style={{ width: '100%', height: '100%', display: 'block' }} />
      </div>
    </div>
  );
}
