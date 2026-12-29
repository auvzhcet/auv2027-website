# python tools/portrait.py photo.jpg "First Last"      needs: pip install rembg onnxruntime pillow opencv-python numpy
import re
import sys
import cv2
import numpy as np
from PIL import Image, ImageOps
from rembg import new_session, remove
from look import look
src, name = sys.argv[1:3]; W, H = 640, 800
im = ImageOps.exif_transpose(Image.open(src)).convert('RGB'); im.thumbnail((1600, 1600))
alpha = np.array(remove(im, session=new_session('isnet-general-use'), only_mask=True)).astype(np.float32) / 255; rgb = np.array(im)
n, lab, st, _ = cv2.connectedComponentsWithStats((alpha > .4).astype(np.uint8))
if n > 2: alpha *= cv2.GaussianBlur((lab == 1 + np.argmax(st[1:, 4])).astype(np.float32), (0, 0), 2).clip(0, 1)
rows = np.where(alpha.max(1) > .5)[0]; top = rows[0]; band = alpha[top:top + int(.30 * (rows[-1] - top))]
cols = np.where((band > .5).sum(0) > 2)[0]; cx = (cols[0] + cols[-1]) / 2; head = max(1, np.percentile((band > .5).sum(1), 70))
s = 240 / head; ih, iw = alpha.shape; s = min(max(s, W / 2 / cx, W / 2 / (iw - cx)), s * 1.4)
M = np.float32([[s, 0, W / 2 - cx * s], [0, s, 60 - top * s]]); a = np.clip((alpha - .12) / .76, 0, 1)
if 60 + (ih - top) * s < H: a = a * np.clip((1 - np.linspace(0, 1, ih)[:, None]) / .24, 0, 1)
p = cv2.warpAffine((look(rgb, .84, .35, .8) * a[..., None]).astype(np.uint8), M, (W, H), flags=cv2.INTER_AREA if s < 1 else cv2.INTER_CUBIC)
p = (p * np.clip((1.03 - np.linspace(0, 1, H)[:, None, None]) / .24, 0, 1) ** .9).astype(np.uint8)
x = np.arange(W, dtype=np.float32); x0 = W / 2 - cx * s; x1 = x0 + iw * s; ease = lambda t: np.clip(t, 0, 1) ** 2 * (3 - 2 * np.clip(t, 0, 1)); f = np.ones(W, np.float32)
if x0 > -1: f *= ease((x - x0 - 2) / 95)   # where the photo ends inside the frame, fade the shoulder out
if x1 < W + 1: f *= ease((x1 - 2 - x) / 95)
p = (p * f[None, :, None]).astype(np.uint8)
out = 'assets/people/' + re.sub(r'[^a-z]+', '-', name.lower().replace('dr. ', '')) + '.webp'; Image.fromarray(p).save(out, quality=82); print(out)
