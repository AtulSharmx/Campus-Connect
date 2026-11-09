"""Cut the edit's clips out of the raw recordings, following edl.json.

Run from video/:  python scripts/make-clips.py [clip-id ...]
Needs: pip install opencv-python numpy. Writes public/clips/<id>.mp4 (720 px wide, 30 fps constant,
H.264). The raw recordings are only read. For each clip:
- frames are sampled at 30 fps from variable-frame-rate sources (speed > 1 samples faster),
- the phone status bar (recorder icons) is cropped off,
- the screen recorder's floating timer bubble is found in each frame (its flat grey disc) and only its
  own pixels are filled in from the surroundings (cv2.inpaint), so the app's UI next to it is untouched.
"""
import json
import os
import subprocess
import sys

import cv2
import numpy as np

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
EDL = json.load(open(os.path.join(HERE, 'edl.json'), encoding='utf-8'))
FFMPEG = os.path.join(HERE, 'node_modules', '@remotion', 'compositor-win32-x64-msvc', 'ffmpeg.exe')
FPS = EDL['fps']
TOP = EDL['crop']['top']
B = EDL['bubble']


def seg_frames(seg):
    return round((seg['out'] - seg['in']) / seg.get('speed', 1) * FPS)


def frames_at(cap, times):
    """Yield the source frame shown at each time (times ascending).
    Reads forward from the current position: seeking these variable-frame-rate files lands on the
    wrong frame (asking for 9.5 s gave 11.6 s), while sequential reads report the real timestamps."""
    ok, frame = cap.read()
    pos = cap.get(cv2.CAP_PROP_POS_MSEC) / 1000
    last = frame
    for t in times:
        while ok and pos <= t:
            last = frame
            ok, frame = cap.read()
            pos = cap.get(cv2.CAP_PROP_POS_MSEC) / 1000
        if last is None:
            raise RuntimeError(f'no frame at {t:.2f}s')
        yield last


def bubble_mask(frame):
    """The recorder bubble: a flat grey disc (~146,147,150) at the right edge, y about 790-870 in the
    source. Returns a mask of that disc (with its timer text), or None when it is not on screen."""
    y0, y1, x0 = B['y'] - TOP - 30, B['y'] - TOP + B['h'] + 30, 560
    band = frame[y0:y1, x0:].astype(np.int16)
    b, g, r = band[:, :, 0], band[:, :, 1], band[:, :, 2]
    # The see-through disc is ~146 grey over white and ~102 over a dimmed backdrop; for a few seconds
    # after it is touched it turns opaque, ~45.
    for lo, hi in ((110, 175), (85, 130), (20, 85)):
        grey = ((abs(r - g) < 10) & (abs(g - b) < 12) & (r > lo) & (r < hi)).astype(np.uint8)
        # Cut thin bridges to nearby grey UI, which would otherwise join the disc into one odd shape.
        grey = cv2.morphologyEx(grey, cv2.MORPH_OPEN, np.ones((5, 5), np.uint8))
        num, _, stats, _ = cv2.connectedComponentsWithStats(grey, connectivity=8)
        # Only a disc counts: disc-sized (a dimmed screen is grey too, but much larger) and round, i.e. it
        # fills about pi/4 of its box less the timer text (a rim ring or a bar does not).
        discs = [i for i in range(1, num)
                 if stats[i, cv2.CC_STAT_AREA] >= 300 and 40 <= stats[i, 3] <= 90 and stats[i, 2] <= 90
                 and 0.5 <= stats[i, cv2.CC_STAT_AREA] / (stats[i, 2] * stats[i, 3]) <= 0.86]
        if discs:
            break
    mask = np.zeros(frame.shape[:2], np.uint8)
    if not discs:
        # Over a dark picture (the phone's home screen) the see-through bubble is not grey: when that
        # part of the screen is dark, fill the bubble's usual place at the edge.
        fy, fx = B['y'] - TOP, B['x']
        if frame[fy:fy + B['h'], fx:].mean() < 100:
            mask[fy:fy + B['h'], fx:] = 255
            return mask
        return None
    x, y, w, h = stats[max(discs, key=lambda i: stats[i, cv2.CC_STAT_AREA]), :4]
    # The disc (and the text inside it): an ellipse over its box, a few pixels larger for the soft edge.
    cv2.ellipse(mask, (int(x0 + x + w / 2), int(y0 + y + h / 2)), (int(w / 2) + 4, int(h / 2) + 4), 0, 0, 360, 255, -1)
    if x0 + x + w >= frame.shape[1] - 2:  # cut off by the screen edge: fill to the edge
        mask[y0 + y - 4:y0 + y + h + 4, x0 + x + w // 2:] = 255
    return mask


def fill(frame, mask):
    """Fill the masked pixels. Where the rows just above and below the mask match (plain background, or
    UI edges that run straight down, like a dialog's side), each column is blended from top to bottom,
    which keeps those edges straight; elsewhere fall back to inpainting from the surroundings."""
    ys, xs = np.nonzero(mask)
    top, bot = ys.min() - 3, ys.max() + 3
    if top < 0 or bot >= frame.shape[0]:
        return cv2.inpaint(frame, mask, 5, cv2.INPAINT_TELEA)
    x0, x1 = xs.min(), xs.max() + 1
    above, below = frame[top, x0:x1].astype(np.float32), frame[bot, x0:x1].astype(np.float32)
    if np.abs(above - below).max(axis=1).mean() > 6:
        return cv2.inpaint(frame, mask, 5, cv2.INPAINT_TELEA)
    w = np.linspace(0, 1, bot - top + 1, dtype=np.float32)[:, None, None]
    ramp = (above[None] * (1 - w) + below[None] * w).astype(np.uint8)
    out = frame.copy()
    region = out[top:bot + 1, x0:x1]
    m = mask[top:bot + 1, x0:x1] > 0
    region[m] = ramp[m]
    return out


def make(clip):
    src = os.path.join(HERE, 'public', 'recordings', clip['source'])
    out = os.path.join(HERE, 'public', 'clips', clip['id'] + '.mp4')
    os.makedirs(os.path.dirname(out), exist_ok=True)
    cap = cv2.VideoCapture(src)
    enc = subprocess.Popen(  # noqa: S603 (fixed local binary)
        # The bundled ffmpeg has no raw-video input, so frames go in as lossless BMP images.
        [FFMPEG, '-y', '-v', 'error', '-f', 'image2pipe', '-c:v', 'bmp', '-framerate', str(FPS), '-i', '-',
         '-an', '-c:v', 'libx264', '-preset', 'slow', '-crf', '14', '-pix_fmt', 'yuv420p', '-color_range', 'tv',
         '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-movflags', '+faststart', out],
        stdin=subprocess.PIPE)
    assert enc.stdin
    total = 0
    # Segments must be in source order, because the file is read once from the start.
    for seg in sorted(clip['segments'], key=lambda x: x['in']):
        n = seg_frames(seg)
        speed = seg.get('speed', 1)
        times = [seg['in'] + i * speed / FPS for i in range(n)]
        for k, frame in enumerate(frames_at(cap, times)):
            frame = frame[TOP:, :]
            mask = bubble_mask(frame)
            for rep in clip.get('repair', []):  # fixed corners named in the EDL, in clip frames and pixels
                if rep['frames'][0] <= total + k <= rep['frames'][1]:
                    mask = np.zeros(frame.shape[:2], np.uint8) if mask is None else mask
                    mask[rep['y']:rep['y'] + rep['h'], rep['x']:rep['x'] + rep['w']] = 255
            if mask is not None:
                frame = fill(frame, mask)
            enc.stdin.write(cv2.imencode('.bmp', frame)[1].tobytes())
        total += n
    enc.stdin.close()
    if enc.wait() != 0:
        sys.exit(f'encoding {clip["id"]} failed')
    print(f'{clip["id"]}: {total} frames ({total / FPS:.2f} s) -> public/clips/{clip["id"]}.mp4')


wanted = set(sys.argv[1:])
for clip in EDL['clips']:
    if not wanted or clip['id'] in wanted:
        make(clip)
# The film reads each clip's exact length from here (Python rounds .5 to even; JavaScript would not).
counts = {c['id']: sum(seg_frames(s) for s in c['segments']) for c in EDL['clips']}
with open(os.path.join(HERE, 'src', 'clip-frames.json'), 'w', encoding='utf-8') as fh:
    json.dump(counts, fh, indent=2)
    fh.write('
')
