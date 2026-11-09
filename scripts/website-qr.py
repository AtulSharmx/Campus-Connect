"""Make the download QR for the website and print it from the same file.

Usage: python scripts/website-qr.py https://campusconnets.in/download/
Needs: pip install qrcode opencv-python pillow. Writes website/assets/qr-download.svg, then decodes it
back and fails if it does not open exactly that address. Print only after the address works on a phone.
"""
import re
import sys

import cv2
import numpy as np
import qrcode
import qrcode.image.svg
from qrcode.constants import ERROR_CORRECT_M
from PIL import Image, ImageDraw

url = sys.argv[1] if len(sys.argv) > 1 else ''
if not re.fullmatch(r'https://[a-z0-9.-]+/download/', url):
    sys.exit('Give the full https address ending in /download/, e.g. https://campusconnets.in/download/')

OUT = 'website/assets/qr-download.svg'
qr = qrcode.make(url, image_factory=qrcode.image.svg.SvgPathFillImage, border=2,
                 error_correction=ERROR_CORRECT_M)
qr.save(OUT)
svg = open(OUT, encoding='utf-8').read().replace('fill="#000000"', 'fill="#163b5e"')
open(OUT, 'w', encoding='utf-8').write(svg)

# Check: draw the modules again and decode them.
size = int(re.search(r'viewBox="0 0 (\d+) ', svg).group(1))
k = 10
img = Image.new('L', (size * k + 80, size * k + 80), 255)
draw = ImageDraw.Draw(img)
for x, y, x2, y2 in re.findall(r'M(\d+),(\d+)H(\d+)V(\d+)H\d+z', re.search(r'<path d="([^"]+)"', svg).group(1)):
    draw.rectangle([int(x) * k + 40, int(y) * k + 40, int(x2) * k + 39, int(y2) * k + 39], fill=0)
decoded, _, _ = cv2.QRCodeDetector().detectAndDecode(np.array(img))
if decoded != url:
    sys.exit(f'QR check failed: decoded {decoded!r}')
print(f'{OUT} opens {decoded}')
