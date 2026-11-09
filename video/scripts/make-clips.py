"""Cut the edit's clips out of the raw recordings, following edl.json.

Run from video/:  python scripts/make-clips.py [clip-id ...]
Needs: pip install opencv-python numpy. Writes public/clips/<id>.mp4 (720 px wide, 30 fps constant,
H.264). The raw recordings are only read. For each clip:
- frames are sampled at 30 fps from variable-frame-rate sources (speed > 1 samples faster),
- the phone status bar (recorder icons) is cropped off,
- the screen recorder's floating timer bubble is filled in from its surroundings (cv2.inpaint).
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


def make(clip):
    src = os.path.join(HERE, 'public', 'recordings', clip['source'])
    out = os.path.join(HERE, 'public', 'clips', clip['id'] + '.mp4')
    os.makedirs(os.path.dirname(out), exist_ok=True)
    cap = cv2.VideoCapture(src)
    w = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
    h = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT)) - TOP
    mask = np.zeros((h, w), np.uint8)
    mask[B['y'] - TOP:B['y'] - TOP + B['h'], B['x']:B['x'] + B['w']] = 255
    enc = subprocess.Popen(  # noqa: S603 (fixed local binary)
        # The bundled ffmpeg has no raw-video input, so frames go in as lossless BMP images.
        [FFMPEG, '-y', '-v', 'error', '-f', 'image2pipe', '-c:v', 'bmp', '-framerate', str(FPS), '-i', '-',
         '-an', '-c:v', 'libx264', '-preset', 'slow', '-crf', '14', '-pix_fmt', 'yuv420p', '-color_range', 'tv',
         '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-movflags', '+faststart', out],
        stdin=subprocess.PIPE)
    total = 0
    # Segments must be in source order, because the file is read once from the start.
    for seg in sorted(clip['segments'], key=lambda x: x['in']):
        n = seg_frames(seg)
        speed = seg.get('speed', 1)
        times = [seg['in'] + i * speed / FPS for i in range(n)]
        for frame in frames_at(cap, times):
            frame = frame[TOP:, :]
            frame = cv2.inpaint(frame, mask, 6, cv2.INPAINT_TELEA)
            enc.stdin.write(cv2.imencode('.bmp', frame)[1].tobytes())
        total += n
    assert enc.stdin
    enc.stdin.close()
    if enc.wait() != 0:
        sys.exit(f'encoding {clip["id"]} failed')
    print(f'{clip["id"]}: {total} frames ({total / FPS:.2f} s) -> public/clips/{clip["id"]}.mp4')


wanted = set(sys.argv[1:])
for clip in EDL['clips']:
    if not wanted or clip['id'] in wanted:
        make(clip)
