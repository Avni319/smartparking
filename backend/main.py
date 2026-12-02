"""
main.py  -  the Python backend (FastAPI). The Next.js website talks to this.

Run locally:  python -m uvicorn main:app --reload --port 8000     (docs at http://localhost:8000/docs)

Endpoints
  GET  /api/health                    -> {"status": "ok"}   (Render uses it to check the server is alive)
  GET  /api/lot?hour=9                -> demo lot: 20 slot photos, each checked by the DIP pipeline
  POST /api/classify                  -> ONE slot photo (upload / camera)           -> empty or occupied
  POST /api/scan?rows=2&cols=10       -> ONE photo of a whole lot, cut into slots   -> every slot checked
  (both POST routes accept: stages=true to also get a picture of every processing step,
   sensitivity=0.5..2 to calibrate, and an optional second file "reference" = photo of the EMPTY lot)
"""
import math
import os
import random
from datetime import datetime

import numpy as np
from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from PIL import Image

import dip

HERE = os.path.dirname(os.path.abspath(__file__))
ROWS, COLS = 2, 10                  # demo lot: 2 rows x 10 columns = 20 slots
MAX_UPLOAD = 8 * 1024 * 1024        # refuse files bigger than 8 MB
Image.MAX_IMAGE_PIXELS = 50_000_000

# list the demo photos once (not on every request)
SAMPLES = {k: sorted(os.listdir(os.path.join(HERE, "samples", k))) for k in ("empty", "occupied")}

app = FastAPI(title="Smart Parking API (Digital Image Processing)")

# CORS: lets the website call this server from another address.
# On Render set  ALLOWED_ORIGINS=https://your-site.vercel.app   (comma separated for several).
origins = [o.strip() for o in os.getenv("ALLOWED_ORIGINS", "http://localhost:3000,http://127.0.0.1:3000").split(",") if o.strip()]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_origin_regex=os.getenv("ALLOWED_ORIGIN_REGEX") or None,    # optional, e.g.  https://.*\.vercel\.app
    allow_methods=["*"],
    allow_headers=["*"],
)
app.mount("/samples", StaticFiles(directory=os.path.join(HERE, "samples")), name="samples")


# ---------------------------------------------------------------- helpers
async def read_image(file: UploadFile) -> Image.Image:
    data = await file.read()
    if len(data) > MAX_UPLOAD:
        raise HTTPException(status_code=413, detail="Image is too big (max 8 MB)")
    try:
        return dip.load_image(data)
    except Exception:
        raise HTTPException(status_code=400, detail="That file is not a valid image")


def busy_level(hour: int) -> float:
    """How full a demo lot is at this hour (rush hours at 9 and 18). Only used for the demo lot."""
    morning = math.exp(-((hour - 9) ** 2) / 8)
    evening = math.exp(-((hour - 18) ** 2) / 8)
    level = 0.15 + 0.7 * max(morning, evening) + 0.2 * math.exp(-((hour - 13) ** 2) / 18)
    return float(min(max(level, 0.05), 0.85))   # never exactly empty or full, so the demo stays interesting


def check_sensitivity(value: float) -> float:
    if not 0.3 <= value <= 3:
        raise HTTPException(status_code=400, detail="sensitivity must be between 0.3 and 3")
    return value


# ---------------------------------------------------------------- routes
@app.get("/")
def root():
    return {"name": "Smart Parking API", "docs": "/docs", "health": "/api/health"}


@app.get("/api/health")
def health():
    return {"status": "ok"}


@app.get("/api/lot")
def get_lot(hour: int = -1):
    """Demo lot: every slot gets a random sample photo and the DIP pipeline decides empty / occupied."""
    if not -1 <= hour <= 23:
        raise HTTPException(status_code=400, detail="hour must be 0-23 (or -1 for the real clock)")
    if hour < 0:
        hour = datetime.now().hour
    chance = busy_level(hour)

    slots = []
    for i in range(ROWS * COLS):
        folder = "occupied" if random.random() < chance else "empty"
        name = random.choice(SAMPLES[folder])
        cell = dip.analyse(Image.open(os.path.join(HERE, "samples", folder, name)).convert("RGB"))["cells"][0]
        row, col = divmod(i, COLS)
        slots.append({"id": i + 1, "row": row, "col": col, "occupied": cell["occupied"],
                      "confidence": cell["confidence"], "score": cell["score"],
                      "image": f"/samples/{folder}/{name}"})

    free = [s for s in slots if not s["occupied"]]
    for s in free:                      # entrance is on the left, between the two rows
        s["distance"] = round(math.hypot(s["col"] + 1, s["row"] - 0.5), 2)
    nearest = min(free, key=lambda s: s["distance"])["id"] if free else None
    return {"hour": hour, "total": len(slots), "free": len(free), "occupied": len(slots) - len(free),
            "nearest": nearest, "slots": slots}


@app.post("/api/classify")
async def classify(file: UploadFile = File(...), reference: UploadFile | None = File(None),
                   stages: bool = False, sensitivity: float = 1.0):
    """One slot photo (upload or camera frame) -> empty or occupied."""
    img = await read_image(file)
    ref = await read_image(reference) if reference else None
    return dip.analyse(img, 1, 1, ref, check_sensitivity(sensitivity), stages)


@app.post("/api/scan")
async def scan(file: UploadFile = File(...), reference: UploadFile | None = File(None),
               rows: int = 2, cols: int = 10, stages: bool = False, sensitivity: float = 1.0):
    """A photo of a whole parking lot -> cut into rows x cols slots, every slot checked."""
    if not (1 <= rows <= 10 and 1 <= cols <= 20):
        raise HTTPException(status_code=400, detail="rows must be 1-10 and cols 1-20")
    img = await read_image(file)
    ref = await read_image(reference) if reference else None
    return dip.analyse(img, rows, cols, ref, check_sensitivity(sensitivity), stages)
