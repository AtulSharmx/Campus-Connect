"""Contact sheet with true timestamps (sequential decode, no seeking).

Run from video/:  python scripts/contact-sheet.py <recording.mp4> <out.jpg> <step> <from>-<to> [<from>-<to> ...]
Seeking these variable-frame-rate recordings lands on the wrong frame, so the file is read once from the
start and the frame shown at each requested time is kept. Each thumbnail is labelled with its true time.
"""
import sys

import cv2
from PIL import Image, ImageDraw

src, out, step = sys.argv[1], sys.argv[2], float(sys.argv[3])
ranges = [tuple(float(x) for x in r.split('-')) for r in sys.argv[4:]]
wanted = sorted({round(a + i * step, 3) for a, b in ranges for i in range(int((b - a) / step) + 1)})
W, COLS = 110, 14
cap = cv2.VideoCapture(src)
thumbs, last, k = [], None, 0
while k < len(wanted):
    ok, frame = cap.read()
    t = cap.get(cv2.CAP_PROP_POS_MSEC) / 1000
    while k < len(wanted) and (not ok or t > wanted[k]):
        if last is not None:
            im = Image.fromarray(cv2.cvtColor(last, cv2.COLOR_BGR2RGB)).resize((W, round(1568 * W / 720)))
            d = ImageDraw.Draw(im)
            d.rectangle([0, 0, 50, 13], fill=(0, 0, 0))
            d.text((2, 1), f'{wanted[k]:.1f}', fill=(255, 255, 0))
            thumbs.append(im)
        k += 1
    if not ok:
        break
    last = frame
h = thumbs[0].height
sheet = Image.new('RGB', (COLS * W, ((len(thumbs) + COLS - 1) // COLS) * h), 'white')
for i, im in enumerate(thumbs):
    sheet.paste(im, ((i % COLS) * W, (i // COLS) * h))
sheet.save(out, quality=72)
print(out, len(thumbs))
