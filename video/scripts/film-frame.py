"""Save one frame of a rendered film at full size, for review.

Run from video/:  python scripts/film-frame.py <frame number> <out.jpg> [film.mp4]
Reads forward from the start (the film is constant 30 fps, but reading is exact either way)."""
import sys

import cv2

n, out = int(sys.argv[1]), sys.argv[2]
cap = cv2.VideoCapture(sys.argv[3] if len(sys.argv) > 3 else 'out/campus-connect-film.mp4')
for _ in range(n + 1):
    ok, frame = cap.read()
    if not ok:
        sys.exit(f'the film has fewer than {n + 1} frames')
cv2.imwrite(out, frame, [cv2.IMWRITE_JPEG_QUALITY, 92])
print(out)
