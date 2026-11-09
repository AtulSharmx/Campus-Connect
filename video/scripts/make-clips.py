"""Cut the edit's clips out of the raw recordings, following edl.json.

Run from video/:  python scripts/make-clips.py [clip-id ...]
Needs: pip install opencv-python numpy. The raw recordings are only read. Writes, per clip:
- public/frames/<id>/0000.jpg ...: one still per film frame, which the film shows (exact, no seeking),
- public/clips/<id>.mp4: the same frames as 30 fps H.264, for review,
- src/clip-frames.json: every clip's frame count.
For each clip:
- frames are sampled at 30 fps from variable-frame-rate sources (speed > 1 samples faster),
- the phone status bar (recorder icons) is cropped off,
- the screen recorder's floating timer bubble is found in each frame and only its own pixels are filled
  in (see fill(): real pixels from a scrolled neighbour frame where possible), so the UI next to it is untouched,
- a few rows of pure black at the bottom of some recordings are covered with the last app row.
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
    """The recorder bubble: a grey disc at the right edge, usually at y about 740-810 here, but it can be
    dragged up or down. Returns a mask of that disc (with its timer text), or None when it is not on screen."""
    x0, H = 560, frame.shape[0]
    by0, by1 = B['y'] - TOP - 30, B['y'] - TOP + B['h'] + 30
    # The see-through disc is ~146 grey over white and ~102 over a dimmed backdrop, anywhere on the edge.
    # For a few seconds after it is touched it is opaque, ~45: only looked for at its usual height, because
    # dark keys of the keyboard lower down look the same.
    found = None
    for lo, hi, y0, y1 in ((110, 175, 0, H), (85, 130, 0, H), (20, 85, by0, by1)):
        band = frame[y0:y1, x0:].astype(np.int16)
        b, g, r = band[:, :, 0], band[:, :, 1], band[:, :, 2]
        grey = ((abs(r - g) < 10) & (abs(g - b) < 12) & (r > lo) & (r < hi)).astype(np.uint8)
        # Cut thin bridges to nearby grey UI, which would otherwise join the disc into one odd shape.
        grey = cv2.morphologyEx(grey, cv2.MORPH_OPEN, np.ones((5, 5), np.uint8))
        num, _, stats, _ = cv2.connectedComponentsWithStats(grey, connectivity=8)
        # Only a disc counts: disc-sized (a dimmed screen is grey too, but much larger), round (it fills
        # about pi/4 of its box less the timer text; a rim ring or a bar does not) and at the edge.
        discs = [i for i in range(1, num)
                 if stats[i, cv2.CC_STAT_AREA] >= 300 and 40 <= stats[i, 3] <= 90 and stats[i, 2] <= 90
                 and 0.5 <= stats[i, cv2.CC_STAT_AREA] / (stats[i, 2] * stats[i, 3]) <= 0.86
                 and x0 + stats[i, 0] + stats[i, 2] >= 700]
        if discs:
            x, y, w, h = stats[max(discs, key=lambda i: stats[i, cv2.CC_STAT_AREA]), :4]
            found = (x0 + x, y0 + y, w, h)
            break
    mask = np.zeros(frame.shape[:2], np.uint8)
    if found is None:
        # Over a dark picture (the phone's home screen) the see-through bubble is not grey: when that
        # part of the screen is dark, fill the bubble's usual place at the edge.
        fy, fx = B['y'] - TOP, B['x']
        if frame[fy:fy + B['h'], fx:].mean() < 100:
            mask[fy:fy + B['h'], fx:] = 255
            return mask
        return None
    x, y, w, h = (int(v) for v in found)
    # The disc (and the text inside it): an ellipse over its box, a few pixels larger for the soft edge.
    cv2.ellipse(mask, (x + w // 2, y + h // 2), (w // 2 + 4, h // 2 + 4), 0, 0, 360, 255, -1)
    if x + w >= frame.shape[1] - 2:  # cut off by the screen edge: fill to the edge
        mask[max(0, y - 4):y + h + 4, x + w // 2:] = 255
    return mask


def uncovered(frames, masks, k, mask):
    """While the screen scrolls, what the bubble hides in frame k is in plain view in a nearby frame, a few
    rows higher or lower (the bubble stays put, the page moves). Find that frame and the scroll offset,
    check that the pixels beside the bubble agree, and return frame k with the hidden part copied in.
    Returns None when no nearby frame shows it (the screen is still, or it is a transition, not a scroll)."""
    ys, xs = np.nonzero(mask)
    y1, y2, x1, x2 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    H = frames[k].shape[0]
    b1, b2 = max(0, y1 - 250), min(H, y2 + 250)  # compare only the page around the bubble, left of it
    if x1 < 40:
        return None
    ref = cv2.cvtColor(frames[k][b1:b2, :x1 - 10], cv2.COLOR_BGR2GRAY).astype(np.float32)
    for k2 in sorted(range(max(0, k - 30), min(len(frames), k + 31)), key=lambda j: abs(j - k)):
        if k2 == k:
            continue
        cand = cv2.cvtColor(frames[k2][b1:b2, :x1 - 10], cv2.COLOR_BGR2GRAY).astype(np.float32)
        (dx, dy), resp = cv2.phaseCorrelate(ref, cand)
        d = int(round(dy))
        if resp < 0.2 or abs(dx) > 0.5 or abs(d) < (y2 - y1) + 4 or not (0 <= y1 + d and y2 + d <= H):
            continue
        if masks[k2] is not None and masks[k2][y1 + d:y2 + d, x1:x2].any():
            continue  # the bubble covers that place in the other frame too
        beside_k = frames[k][y1:y2, x1 - 30:x1 - 2].astype(np.int16)
        beside_k2 = frames[k2][y1 + d:y2 + d, x1 - 30:x1 - 2].astype(np.int16)
        if np.abs(beside_k - beside_k2).mean() > 4:
            continue
        out = frames[k].copy()
        m = mask[y1:y2, x1:x2] > 0
        out[y1:y2, x1:x2][m] = frames[k2][y1 + d:y2 + d, x1:x2][m]
        return out
    return None


def mirrored(frame, mask):
    """Full-width cards and buttons are symmetric: the hidden right end of one looks like its left end,
    flipped. If the pixels just left of the mask match their mirror images, fill the mask from the mirror.
    Returns None when the rows are not symmetric there (e.g. left-aligned text)."""
    ys, xs = np.nonzero(mask)
    y1, y2, x1 = ys.min(), ys.max() + 1, xs.min()
    W = frame.shape[1]
    if x1 < 30 or W - x1 + 30 > x1:
        return None
    beside = frame[y1:y2, x1 - 25:x1 - 2].astype(np.int16)
    mirror = frame[y1:y2, W - x1 + 1:W - x1 + 24][:, ::-1].astype(np.int16)
    if np.abs(beside - mirror).mean() > 4:
        return None
    out = frame.copy()
    flipped = frame[:, ::-1]
    m = mask > 0
    out[m] = flipped[m]
    return out


def fill(frame, mask, frames=None, masks=None, k=None):
    """Fill the masked pixels, preferring real pixels over invented ones:
    1. where the rows just above and below the mask match (plain background, or UI edges that run
       straight down, like a dialog's side), blend each column from top to bottom;
    2. otherwise, if the page is scrolling, copy what the bubble hides from a nearby frame (uncovered());
    3. otherwise, if the layout is symmetric there, copy the mirror image (mirrored());
    4. otherwise inpaint from the surroundings."""
    ys, xs = np.nonzero(mask)
    top, bot = ys.min() - 3, ys.max() + 3
    x0, x1 = xs.min(), xs.max() + 1
    if top >= 0 and bot < frame.shape[0]:
        above, below = frame[top, x0:x1].astype(np.float32), frame[bot, x0:x1].astype(np.float32)
        # ...and nothing crosses the mask sideways (a button's edge would show as a change down the column
        # just left of it), or blending top to bottom would erase it.
        left = frame[top:bot + 1, max(0, x0 - 4):x0].astype(np.int16)
        crossing = x0 >= 4 and (left.max(axis=0) - left.min(axis=0)).max() > 12
        if np.abs(above - below).max(axis=1).mean() <= 6 and not crossing:
            w = np.linspace(0, 1, bot - top + 1, dtype=np.float32)[:, None, None]
            ramp = (above[None] * (1 - w) + below[None] * w).astype(np.uint8)
            out = frame.copy()
            m = mask[top:bot + 1, x0:x1] > 0
            out[top:bot + 1, x0:x1][m] = ramp[m]
            return out
    if frames is not None:
        out = uncovered(frames, masks, k, mask)
        if out is not None:
            return out
    out = mirrored(frame, mask)
    if out is not None:
        return out
    return cv2.inpaint(frame, mask, 5, cv2.INPAINT_TELEA)


def clean_bottom(frame):
    """Some recordings end in a few rows of pure black under the app; repeat the last app row over them."""
    h = frame.shape[0]
    last = h - 1
    while last > h - 10 and frame[last].max() < 12:
        last -= 1
    if last < h - 1:
        frame[last + 1:] = frame[last]
    return frame


def make(clip):
    src = os.path.join(HERE, 'public', 'recordings', clip['source'])
    out = os.path.join(HERE, 'public', 'clips', clip['id'] + '.mp4')
    os.makedirs(os.path.dirname(out), exist_ok=True)
    # The film shows these numbered stills, one per film frame: exact, with no video seeking at render time.
    stills = os.path.join(HERE, 'public', 'frames', clip['id'])
    os.makedirs(stills, exist_ok=True)
    for old in os.listdir(stills):
        os.remove(os.path.join(stills, old))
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
        # A segment is at most a few seconds, so its frames are held in memory: filling one frame can
        # borrow pixels from its neighbours.
        frames = [clean_bottom(f[TOP:, :].copy()) for f in frames_at(cap, times)]
        masks = []
        for k, frame in enumerate(frames):
            mask = bubble_mask(frame)
            for rep in clip.get('repair', []):  # fixed corners named in the EDL, in clip frames and pixels
                if rep['frames'][0] <= total + k <= rep['frames'][1]:
                    mask = np.zeros(frame.shape[:2], np.uint8) if mask is None else mask
                    mask[rep['y']:rep['y'] + rep['h'], rep['x']:rep['x'] + rep['w']] = 255
            masks.append(mask)
        for k, frame in enumerate(frames):
            if masks[k] is not None:
                frame = fill(frame, masks[k], frames, masks, k)
            enc.stdin.write(cv2.imencode('.bmp', frame)[1].tobytes())
            cv2.imwrite(os.path.join(stills, f'{total + k:04d}.jpg'), frame, [cv2.IMWRITE_JPEG_QUALITY, 94])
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
    fh.write('\n')
