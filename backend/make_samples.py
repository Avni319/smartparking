"""
make_samples.py  -  draws demo parking-slot photos (top-down view) for the dashboard.

Run once:  python make_samples.py        (the repo already contains the result)
Output:    samples/empty/*.jpg  and  samples/occupied/*.jpg   (128 x 192 pixels)

These are DRAWN pictures (a stand-in for a real camera). Put real slot photos in the same
folders if you have them: the image-processing code works on any photo.
"""
import os
import random

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

random.seed(7)
np.random.seed(7)
W, H, S = 128, 192, 3            # final size and 3x supersampling for smooth edges
CAR_COLOURS = [(200, 30, 40), (30, 80, 190), (240, 240, 240), (20, 20, 25), (150, 155, 160),
               (230, 190, 40), (30, 140, 90), (120, 120, 125), (210, 110, 30), (110, 40, 140)]


def asphalt():
    g = random.randint(75, 135)
    base = np.full((H * S, W * S, 3), g, dtype="float32")
    yy, xx = np.mgrid[0:H * S, 0:W * S]
    base += ((xx / (W * S) - 0.5) * random.uniform(-24, 24))[..., None]   # uneven lighting
    base += np.random.normal(0, 5, base.shape)                        # asphalt grain
    return Image.fromarray(np.clip(base, 0, 255).astype("uint8"))


def lines(d):
    c = random.choice([(235, 235, 235), (235, 235, 235), (240, 205, 60)])
    t = 5 * S
    d.rectangle([6 * S, 0, 6 * S + t, H * S], fill=c)
    d.rectangle([(W - 6) * S - t, 0, (W - 6) * S, H * S], fill=c)
    d.rectangle([6 * S, (H - 8) * S, (W - 6) * S, (H - 8) * S + t], fill=c)


def stain(d):
    for _ in range(random.randint(1, 2)):                             # oil stain / puddle
        x, y = random.randint(30, 80) * S, random.randint(40, 130) * S
        g = random.randint(35, 60)
        d.ellipse([x, y, x + random.randint(18, 40) * S, y + random.randint(14, 30) * S], fill=(g, g, g))


def shadow(img):
    sh = Image.new("L", img.size, 0)
    ImageDraw.Draw(sh).polygon([(0, random.randint(20, 100) * S), (W * S, random.randint(0, 80) * S),
                                (W * S, H * S), (0, H * S)], fill=random.randint(40, 80))
    sh = sh.filter(ImageFilter.GaussianBlur(10 * S))
    return Image.composite(Image.new("RGB", img.size, (15, 15, 20)), img, sh)


def car(d, colour):
    x0, x1 = random.randint(20, 28) * S, (W - random.randint(20, 28)) * S
    y0, y1 = random.randint(18, 30) * S, (H - random.randint(22, 34)) * S
    sh = 5 * S
    d.rounded_rectangle([x0 + sh, y0 + sh, x1 + sh, y1 + sh], radius=14 * S, fill=(30, 30, 30))   # shadow
    for wx in (x0 - 3 * S, x1 - 2 * S):                                                          # wheels
        for wy in (y0 + 22 * S, y1 - 38 * S):
            d.rounded_rectangle([wx, wy, wx + 5 * S, wy + 18 * S], radius=2 * S, fill=(15, 15, 15))
    d.rounded_rectangle([x0, y0, x1, y1], radius=14 * S, fill=colour)                            # body
    glass = (28, 34, 44)
    cx0, cx1 = x0 + 9 * S, x1 - 9 * S
    d.polygon([(cx0, y0 + 32 * S), (cx1, y0 + 32 * S), (cx1 - 5 * S, y0 + 12 * S), (cx0 + 5 * S, y0 + 12 * S)], fill=glass)   # windscreen
    d.rectangle([cx0 + 2 * S, y0 + 46 * S, cx1 - 2 * S, y1 - 42 * S], fill=tuple(min(255, int(c * 1.12) + 6) for c in colour))  # roof
    d.polygon([(cx0, y1 - 38 * S), (cx1, y1 - 38 * S), (cx1 - 6 * S, y1 - 18 * S), (cx0 + 6 * S, y1 - 18 * S)], fill=glass)   # rear window
    for mx in (x0 - 4 * S, x1 - 1 * S):                                                          # mirrors
        d.rectangle([mx, y0 + 34 * S, mx + 5 * S, y0 + 40 * S], fill=colour)


def make(occupied):
    img = asphalt()
    d = ImageDraw.Draw(img)
    if not occupied and random.random() < 0.5:
        stain(d)
    lines(d)
    if occupied:
        car(d, random.choice(CAR_COLOURS))
    if random.random() < 0.3:
        img = shadow(img)
    img = img.resize((W, H), Image.LANCZOS)
    arr = np.asarray(img, dtype="float32") + np.random.normal(0, 4, (H, W, 3))                  # sensor noise
    return Image.fromarray(np.clip(arr, 0, 255).astype("uint8"))


if __name__ == "__main__":
    here = os.path.dirname(os.path.abspath(__file__))
    for name, occ in (("empty", False), ("occupied", True)):
        os.makedirs(os.path.join(here, "samples", name), exist_ok=True)
        for i in range(40):
            make(occ).save(os.path.join(here, "samples", name, f"{name}_{i:02d}.jpg"), quality=88)
    print("done: 40 empty + 40 occupied sample slots")
