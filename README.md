# ParkSense: Smart Parking with Digital Image Processing

Find free parking slots from a **live camera**, an **uploaded photo** or a **phone snapshot**.
This is a Digital Image Processing (DIP) project: no machine learning, no training, every step is a classic,
explainable image operation.

| Part | Technology | Hosted on |
|---|---|---|
| Image processing + API | Python, FastAPI, **NumPy + Pillow only** | Render (free plan) |
| Website | Next.js (React) + plain CSS, sidebar layout | Vercel (free plan) |
| Camera | Browser `getUserMedia` + canvas | runs in the browser |

## Features

- **Live camera**: front or back camera, frames analysed about once a second, result drawn on the video
- **Take photo / upload photo**: drag and drop, gallery, or open the phone camera directly
- **Whole lot or single slot**: cut a photo into any rows x columns grid, or check one slot
- **Nearest free slot** to the entrance
- **Every processing step shown** as a picture (grayscale, blur, contrast, segmentation, edges, result)
- **Calibration**: sensitivity slider and an optional *empty-lot reference photo* (background subtraction)
- **Dashboard**: demo lot with a map, time-of-day scenarios and per-slot processing steps
- Mobile friendly, works with the free hosting plans

## The image-processing pipeline (`backend/dip.py`)

```
photo -> 1 acquire -> 2 pre-process -> 3 enhance -> 4 segment -> 5 features -> 6 classify
                       gray + Gaussian   contrast      rows x cols   Sobel edges     thresholds
                       blur              stretching    grid + inner  + colour share  -> free / occupied
                                                       area          (or background
                                                                      subtraction)
```

1. **Acquisition**: upload / camera frame, phone rotation fixed, big photos shrunk to 480 px wide
2. **Pre-processing**: grayscale and a Gaussian blur (removes noise)
3. **Enhancement**: contrast stretching (2nd to 98th percentile mapped to 0..255)
4. **Segmentation**: the frame is cut into slots; the outer 10% of each slot (painted lines) is ignored
5. **Feature detection**: Sobel edge density and the share of strongly coloured pixels in each slot.
   With an empty-lot reference photo it uses **background subtraction** (pixels that changed) instead
6. **Classification**: a slot is *occupied* if edges > 9%, or colour > 20% (or changed > 15% with a reference)

## Run it on your computer

You need Python 3.10+ and Node 18+. Open two terminals.

**Backend**

```powershell
cd backend
python -m pip install -r requirements.txt
python -m uvicorn main:app --reload --port 8000
```

API docs: http://localhost:8000/docs

**Frontend**

```powershell
cd frontend
npm install
npm run dev
```

Open http://localhost:3000. The camera works on `localhost` and on any `https` address.

**Tests**

```powershell
cd backend
python -m pip install pytest httpx
pytest
```

## Deploy for free

Deploy the backend first (you need its address for the frontend).

### 1. Backend on Render

1. Push this repo to GitHub.
2. Render dashboard > **New > Blueprint** > select the repo. Render reads `render.yaml` and creates the
   `smartparking-api` web service on the **free** plan.
   (Manual alternative: New > Web Service, root directory `backend`, build `pip install -r requirements.txt`,
   start `uvicorn main:app --host 0.0.0.0 --port $PORT`, health check path `/api/health`.)
3. Wait for the deploy, then open `https://<your-service>.onrender.com/api/health`. It should show `{"status":"ok"}`.

### 2. Frontend on Vercel

1. Vercel > **Add New > Project** > import the repo.
2. Set **Root Directory** to `frontend`. The framework is detected as Next.js.
3. Add the environment variable `NEXT_PUBLIC_API_URL` = your Render URL (no trailing slash), then **Deploy**.

### 3. Allow the website to call the backend (CORS)

In Render > your service > **Environment**, set `ALLOWED_ORIGINS` to your Vercel address, for example
`https://smartparking.vercel.app` (several addresses can be separated by commas). Render redeploys automatically.
For Vercel preview URLs you can also set `ALLOWED_ORIGIN_REGEX` to `https://.*\.vercel\.app`.

> **Free-plan note:** Render puts a free service to sleep after 15 minutes without requests. The first request
> afterwards takes about a minute. The website shows "Waking up the server" in the sidebar while this happens.

## Project structure

```
smartparking/
├── render.yaml              Render blueprint (backend)
├── backend/
│   ├── dip.py               the image-processing pipeline (NumPy + Pillow)
│   ├── main.py              FastAPI: /api/health, /api/lot, /api/classify, /api/scan
│   ├── make_samples.py      draws the demo slot photos
│   ├── samples/             demo slot photos (empty / occupied)
│   ├── test_api.py          tests
│   └── requirements.txt
├── frontend/
│   ├── app/                 pages: home, dashboard, camera, upload, how-it-works, about
│   ├── components/          Sidebar, CameraPanel, UploadPanel, ResultCard, ParkingMap, ...
│   ├── lib/api.js           talks to the backend (NEXT_PUBLIC_API_URL)
│   └── public/photos/       real-life photos (credits in docs/PHOTO_CREDITS.md)
└── docs/PHOTO_CREDITS.md
```

## API

| Method | Route | Purpose |
|---|---|---|
| GET | `/api/health` | liveness check |
| GET | `/api/lot?hour=9` | demo lot (20 slots) |
| POST | `/api/classify` | one slot photo -> `{cells:[{occupied, confidence, score, ...}], stages?}` |
| POST | `/api/scan?rows=2&cols=10` | one photo of a lot -> every slot |

`/api/classify` and `/api/scan` take a multipart `file`, plus optional `reference` (photo of the empty lot),
`stages=true` (pictures of every step) and `sensitivity` (0.3 to 3).

## Limitations (honest notes)

- Edge detection can mistake painted arrows, text, puddles or strong shadows for a car. Use the empty-lot
  reference photo for a fixed camera.
- The lot mode uses an even grid: the camera should look at the slots straight on or from above.
- The dashboard uses drawn demo photos; the camera and upload pages work on real photos.
- Thresholds were tuned on the sample photos; use the sensitivity slider for other places and light.

## Credits

Real-life photos are from Wikimedia Commons under Creative Commons licences, see
[docs/PHOTO_CREDITS.md](docs/PHOTO_CREDITS.md).

## Team

Avni Gupta (2024btech215), Mayank Gautam (2024btech001), Gourang Tak (2024btech090),
Arjun Singh Tanwar (2024btech018), B.Tech CSE, IET JK Lakshmipat University.
