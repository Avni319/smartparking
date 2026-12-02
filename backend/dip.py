"""
dip.py  -  the Digital Image Processing (DIP) part of the project.

No machine learning here. Every step is a classic image-processing operation:

  1. Image acquisition   photo from upload / camera  -> RGB image
  2. Pre-processing      resize + grayscale + Gaussian blur (removes noise)
  3. Enhancement         contrast stretching (makes dark / washed-out photos comparable)
  4. Segmentation        cut the frame into slots (rows x cols grid, each with a safe inner area)
  5. Feature detection   Sobel edge density + colourfulness of every slot
                         (or: background subtraction against an empty-lot reference photo)
  6. Classification      simple threshold rules  ->  occupied / empty

Only NumPy and Pillow are used, so the server is tiny and fits Render's free plan.
"""
import base64
import io

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageOps

# ---------------------------------------------------------------- settings (tuned on the sample photos)
WIDTH = 480            # frames wider than this are shrunk to this width
MARGIN = 0.10          # ignore 10% on every side of a slot (the painted lines live there)
EDGE_LEVEL = 30.0      # a pixel is an "edge" if its Sobel strength is above this (0-255 scale)
EDGE_LIMIT = 0.090     # slot is occupied if more than 9% of its pixels are edges ...
COLOUR_LIMIT = 0.200   # ... or more than 20% of its pixels are strongly coloured
DIFF_LEVEL = 35       # background subtraction: a pixel "changed" if it differs by more than this
DIFF_LIMIT = 0.150     # slot is occupied if more than 15% of its pixels changed


# ---------------------------------------------------------------- 1. acquisition
def load_image(data: bytes) -> Image.Image:
    """Bytes -> RGB image (phone photos carry a rotation flag, so we apply it)."""
    img = Image.open(io.BytesIO(data))
    img.load()
    return ImageOps.exif_transpose(img).convert("RGB")


# ---------------------------------------------------------------- 2. pre-processing
def normalise(img: Image.Image, width: int = WIDTH) -> Image.Image:
    """Shrink big photos so processing is fast and every photo is on a similar scale."""
    if img.width > width:
        img = img.resize((width, round(img.height * width / img.width)), Image.LANCZOS)
    return img


def to_gray(img: Image.Image) -> np.ndarray:
    """RGB -> grayscale (0 = black, 255 = white)."""
    return np.asarray(img.convert("L"), dtype=np.float32)


def blur(gray: np.ndarray, radius: float) -> np.ndarray:
    """Gaussian blur: averages each pixel with its neighbours, which removes noise."""
    im = Image.fromarray(gray.astype("uint8")).filter(ImageFilter.GaussianBlur(radius))
    return np.asarray(im, dtype=np.float32)


# ---------------------------------------------------------------- 3. enhancement
def stretch(gray: np.ndarray) -> np.ndarray:
    """
    Contrast stretching: map the 2nd..98th percentile of brightness to 0..255.
    The percentiles are measured on the inner 80% of the frame, so bright painted lines at the
    edge do not squash the road surface into black.
    """
    h, w = gray.shape
    inner = gray[int(h * 0.1):int(h * 0.9), int(w * 0.1):int(w * 0.9)]
    lo, hi = np.percentile(inner, (2, 98))
    hi = max(hi, lo + 90)                       # never stretch a flat picture too much (that would boost noise)
    return np.clip((gray - lo) / (hi - lo), 0, 1) * 255


# ---------------------------------------------------------------- 5. feature detection
def sobel(gray: np.ndarray) -> np.ndarray:
    """Sobel edge detector: how fast does brightness change at every pixel?"""
    p = np.pad(gray, 1, mode="edge")
    gx = (p[:-2, 2:] + 2 * p[1:-1, 2:] + p[2:, 2:]) - (p[:-2, :-2] + 2 * p[1:-1, :-2] + p[2:, :-2])
    gy = (p[2:, :-2] + 2 * p[2:, 1:-1] + p[2:, 2:]) - (p[:-2, :-2] + 2 * p[:-2, 1:-1] + p[:-2, 2:])
    return np.hypot(gx, gy) / 4.0               # /4 so a step of 100 grey levels gives about 100


def strong_colour(img: Image.Image) -> np.ndarray:
    """True where a pixel is strongly coloured (high saturation, not too dark). Grey asphalt is not."""
    hsv = np.asarray(img.convert("HSV"), dtype=np.float32) / 255.0
    return (hsv[..., 1] > 0.40) & (hsv[..., 2] > 0.25)


def otsu(values: np.ndarray, bins: int = 64) -> float:
    """Otsu's method: the threshold that best separates two groups of numbers."""
    hist, edges = np.histogram(values, bins=bins)
    centres = (edges[:-1] + edges[1:]) / 2
    best, best_t = -1.0, float(centres[0])
    total = hist.sum()
    for i in range(1, bins):
        w0, w1 = hist[:i].sum(), hist[i:].sum()
        if w0 == 0 or w1 == 0:
            continue
        m0 = (hist[:i] * centres[:i]).sum() / w0
        m1 = (hist[i:] * centres[i:]).sum() / w1
        between = w0 * w1 * (m0 - m1) ** 2 / total ** 2
        if between > best:
            best, best_t = between, float(centres[i])
    return best_t


def open_mask(mask: np.ndarray) -> np.ndarray:
    """Morphological opening (erode then dilate): removes tiny specks from a black/white mask."""
    im = Image.fromarray((mask * 255).astype("uint8"))
    im = im.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.MaxFilter(3))
    return np.asarray(im) > 127


# ---------------------------------------------------------------- the whole pipeline
def analyse(img: Image.Image, rows: int = 1, cols: int = 1, reference: Image.Image | None = None,
            sensitivity: float = 1.0, stages: bool = False) -> dict:
    """
    Run the 6 DIP steps on one photo and decide every slot of a rows x cols grid.
    sensitivity > 1 marks more slots occupied, < 1 marks fewer (a simple calibration knob).
    """
    img = normalise(img)
    w, h = img.size
    gray = to_gray(img)
    smooth = blur(gray, max(1.0, w / 300))              # radius 1.6 for a 480 px wide frame
    enhanced = stretch(smooth)
    edges = sobel(enhanced) > EDGE_LEVEL                # binary edge map
    coloured = strong_colour(img)

    changed = None
    if reference is not None:                           # background subtraction mode
        ref_gray = blur(to_gray(reference.resize((w, h), Image.LANCZOS)), max(1.0, w / 300))
        diff = np.abs(smooth - ref_gray)
        changed = open_mask(diff > DIFF_LEVEL)

    cells = []
    boxes = []
    for r in range(rows):
        for c in range(cols):
            x0, x1 = c * w // cols, (c + 1) * w // cols
            y0, y1 = r * h // rows, (r + 1) * h // rows
            mx, my = int((x1 - x0) * MARGIN), int((y1 - y0) * MARGIN)
            ix0, ix1, iy0, iy1 = x0 + mx, x1 - mx, y0 + my, y1 - my     # inner area (without lines)
            sl = (slice(iy0, iy1), slice(ix0, ix1))
            edge_density = float(edges[sl].mean())
            colour_share = float(coloured[sl].mean())
            if changed is not None:
                changed_share = float(changed[sl].mean())
                score = changed_share / (DIFF_LIMIT / sensitivity)
                feature = {"changed": round(changed_share, 3)}
            else:
                score = max(edge_density / (EDGE_LIMIT / sensitivity), colour_share / (COLOUR_LIMIT / sensitivity))
                feature = {}
            occupied = bool(score > 1.0)
            # "confidence" = how far the score is from the decision line (1.0), not a probability
            confidence = round(min(0.99, 0.5 + 0.5 * min(1.0, abs(score - 1.0))), 3)
            cells.append({"row": r, "col": c, "occupied": occupied, "confidence": confidence,
                          "score": round(float(score), 3), "edges": round(edge_density, 3),
                          "colour": round(colour_share, 3), **feature})
            boxes.append((x0, y0, x1, y1, ix0, iy0, ix1, iy1))

    n_occ = sum(c["occupied"] for c in cells)
    result = {"rows": rows, "cols": cols, "cells": cells, "total": len(cells), "occupied": n_occ,
              "free": len(cells) - n_occ,
              "method": "background subtraction" if changed is not None else "edge density + colour",
              "limits": {"edges": round(EDGE_LIMIT / sensitivity, 3), "colour": round(COLOUR_LIMIT / sensitivity, 3),
                         "changed": round(DIFF_LIMIT / sensitivity, 3)}}
    if stages:
        result["stages"] = make_stages(img, gray, smooth, enhanced, edges, changed, boxes, cells)
    return result


# ---------------------------------------------------------------- pictures for every step (for the website)
def _png(arr_or_img, width=420) -> str:
    im = arr_or_img if isinstance(arr_or_img, Image.Image) else Image.fromarray(arr_or_img.astype("uint8"))
    if im.width > width:
        im = im.resize((width, round(im.height * width / im.width)), Image.LANCZOS)
    buf = io.BytesIO()
    im.save(buf, "PNG", optimize=True)
    return "data:image/png;base64," + base64.b64encode(buf.getvalue()).decode()


def make_stages(img, gray, smooth, enhanced, edges, changed, boxes, cells):
    seg = img.copy().convert("RGBA")
    out = img.copy().convert("RGBA")
    d_seg, layer = ImageDraw.Draw(seg), Image.new("RGBA", img.size, (0, 0, 0, 0))
    d_out = ImageDraw.Draw(layer)
    for (x0, y0, x1, y1, ix0, iy0, ix1, iy1), cell in zip(boxes, cells):
        d_seg.rectangle([x0, y0, x1 - 1, y1 - 1], outline=(255, 255, 255, 255), width=2)
        d_seg.rectangle([ix0, iy0, ix1, iy1], outline=(250, 190, 40, 255), width=2)
        colour = (220, 50, 50, 110) if cell["occupied"] else (30, 170, 90, 110)
        d_out.rectangle([x0 + 2, y0 + 2, x1 - 3, y1 - 3], fill=colour, outline=colour[:3] + (255,), width=3)
    out = Image.alpha_composite(out, layer).convert("RGB")
    items = [
        ("acquire", "1. Image acquisition", "The photo from the camera or upload.", _png(img)),
        ("gray", "2. Grayscale", "Colour is dropped so only brightness is left.", _png(gray)),
        ("blur", "2. Gaussian blur", "Noise is smoothed away.", _png(smooth)),
        ("enhance", "3. Contrast stretching", "Brightness is spread over the full range.", _png(enhanced)),
        ("segment", "4. Segmentation", "White = slot, yellow = inner area that is measured.", _png(seg.convert("RGB"))),
        ("edges", "5. Sobel edges", "White pixels are strong edges (cars have many).", _png(edges * 255)),
    ]
    if changed is not None:
        items.append(("diff", "5. Background subtraction", "White = pixels that changed from the empty photo.", _png(changed * 255)))
    items.append(("result", "6. Classification", "Red = occupied, green = free.", _png(out)))
    return [{"id": i, "title": t, "text": x, "image": im} for i, t, x, im in items]
