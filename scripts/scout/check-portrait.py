"""Inspect an untrusted promo in memory. Return measurements only, never store photos."""
import json
import os
import re
import subprocess
import sys

os.environ['OPENCV_IO_MAX_IMAGE_PIXELS'] = '16000000'
import cv2
import numpy as np

cv2.setNumThreads(1)


def assess(raw):
    image = cv2.imdecode(np.frombuffer(raw, np.uint8), cv2.IMREAD_GRAYSCALE)
    if image is None:
        return
    h, w = image.shape
    if min(w, h) < 360 or max(w, h) < 600 or not 0.50 <= w/h <= 2.2:
        return
    level = float(image.mean())
    if not 35 < level < 222 or image.std() < 26:
        return
    if cv2.Laplacian(image, cv2.CV_32F).var() < 13:
        return
    # Reject logos, flyers and venue scenery. Face detection says nothing about
    # identity. The local booking and artist metadata must independently agree.
    cascade = cv2.CascadeClassifier(cv2.data.haarcascades+'haarcascade_frontalface_default.xml')
    minimum = max(45, int(min(w, h)*0.08))
    faces = cascade.detectMultiScale(image, 1.1, 6, minSize=(minimum, minimum))
    if not len(faces):
        return
    text = subprocess.run(['tesseract', 'stdin', 'stdout', '--psm', '11'],
                          input=raw, stdout=subprocess.PIPE, stderr=subprocess.PIPE,
                          timeout=7, check=True).stdout.decode('utf8', 'ignore')
    # Avoid dated promotions, contact details and text-heavy art.
    if re.search(r'\d{2}|\b(am|pm|tickets|doors|cover|free|www|tonight)\b', text, re.I):
        return
    if len(re.findall(r'[a-zA-Z]{3,}', text)) > 3:
        return
    top = min(int(y) for _, y, _, _ in faces)
    position = max(0, min(70, round(top/h*100)))
    return dict(width=w, height=h, position=f'50% {position}%',
                grade='stage-clear' if level < 90 else 'band-bright' if level > 146 else 'band-texture')


if __name__ == '__main__':
    print(json.dumps(assess(sys.stdin.buffer.read(8000000))))
