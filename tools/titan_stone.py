"""Game C's cut titan masonry and a recessed inscription. Original, periodic raster fields."""
from pathlib import Path
import math
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

out = Path(__file__).resolve().parents[1] / "assets"
size = 512
y, x = np.mgrid[:size, :size] / size
rng = np.random.default_rng(4113)


def field(n):
    grid = rng.normal(0, 1, (n, n))
    xx, yy = x * n, y * n
    i, j = xx.astype(int), yy.astype(int)
    u, v = xx - i, yy - j
    u, v = u*u*(3-2*u), v*v*(3-2*v)
    return ((1-u)*(1-v)*grid[j, i] + u*(1-v)*grid[j, (i+1) % n]
            + (1-u)*v*grid[(j+1) % n, i] + u*v*grid[(j+1) % n, (i+1) % n])


broad, strata, grain = field(4), field(13), field(80)
vein = np.sin(math.tau*(x + 2*y) + 1.9*broad + .25*strata)
cut = np.sin(math.tau*(7*x + 19*y) + 2*strata)
tone = (132 + 14*broad + 8*strata + 6*grain + rng.normal(0, 3.2, x.shape)
        - 20*np.exp(-abs(vein)*19) + 6*np.exp(-abs(vein-.06)*14)
        - 8*np.maximum(0, cut)**7*(broad > -.2))
stone = Image.fromarray(np.uint8(np.clip(tone, 0, 255))).convert("RGB")
stone.save(out / "megalith.jpg", quality=89, subsampling=0)

# A split crown over a well. The incisions retain the grain of their parent stone.
mask = Image.new("L", (256, 512))
d = ImageDraw.Draw(mask)
for side in [-1, 1]:
    def mirrored(points):
        return [(128 + side*xx, yy) for xx, yy in points]
    for pts, width in [
        ([(98, 496), (98, 99), (64, 34), (12, 15)], 6),
        ([(81, 410), (81, 113), (58, 68), (15, 50)], 3),
        ([(14, 76), (43, 136), (25, 197), (62, 241), (29, 294)], 11),
        ([(9, 126), (18, 152), (12, 171)], 5),
        ([(69, 314), (33, 350), (55, 381), (24, 408)], 6),
        ([(13, 354), (23, 372), (14, 391)], 4)]:
        d.line(mirrored(pts), fill=225, width=width)
d.ellipse((106, 229, 150, 276), outline=245, width=7)
d.line([(128, 269), (128, 316), (115, 337), (128, 355), (141, 337), (128, 316)], fill=225, width=6)
etch = np.asarray(mask.filter(ImageFilter.GaussianBlur(1.0))).astype(float)
base = np.asarray(stone.resize(mask.size))[:, :, 0].astype(float)
relief = base - .32*etch + .26*np.roll(etch, (2, 2), axis=(0, 1))
tablet = np.stack([relief*1.03, relief, relief*.91], axis=-1)
Image.fromarray(np.uint8(np.clip(tablet,0,255))).save(out / "inscription.jpg",quality=92,subsampling=0)

