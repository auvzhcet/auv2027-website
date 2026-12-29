# python tools/photo.py photo.jpg name      needs: pip install pillow opencv-python numpy
import sys
import numpy as np
from PIL import Image, ImageOps
from look import look
src, name = sys.argv[1:3]
im = ImageOps.exif_transpose(Image.open(src)).convert('RGB')
if im.width > 2400: im = im.resize((2400, round(2400 * im.height / im.width)), Image.LANCZOS)
out = Image.fromarray(look(np.array(im))); out.save(f'assets/photo/{name}.webp', quality=84)
if out.width > 1000: out.resize((1000, round(1000 * out.height / out.width)), Image.LANCZOS).save(f'assets/photo/{name}-s.webp', quality=78)
print(f'assets/photo/{name}.webp')
