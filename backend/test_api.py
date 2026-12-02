"""
Tests for the API and the image-processing code.
Run:  pip install pytest httpx   then   pytest
"""
import io
import os

from fastapi.testclient import TestClient
from PIL import Image

import dip
from main import app

client = TestClient(app)
HERE = os.path.dirname(os.path.abspath(__file__))


def sample(folder, i=0):
    name = sorted(os.listdir(os.path.join(HERE, "samples", folder)))[i]
    return open(os.path.join(HERE, "samples", folder, name), "rb").read()


def post(url, data, **extra):
    return client.post(url, files={"file": ("slot.jpg", data, "image/jpeg"), **extra})


def test_health():
    assert client.get("/api/health").json() == {"status": "ok"}


def test_all_sample_photos_are_classified_correctly():
    for folder in ("empty", "occupied"):
        names = os.listdir(os.path.join(HERE, "samples", folder))
        for i in range(len(names)):
            cell = dip.analyse(dip.load_image(sample(folder, i)))["cells"][0]
            assert cell["occupied"] == (folder == "occupied"), (folder, i, cell)


def test_classify_endpoint_with_stages():
    r = post("/api/classify?stages=true", sample("occupied")).json()
    assert r["cells"][0]["occupied"] is True
    assert [s["id"] for s in r["stages"]][0] == "acquire" and r["stages"][-1]["id"] == "result"
    assert r["stages"][0]["image"].startswith("data:image/png;base64,")


def test_rejects_non_image_and_bad_params():
    assert post("/api/classify", b"hello").status_code == 400
    assert post("/api/scan?rows=0&cols=3", sample("empty")).status_code == 400
    assert post("/api/classify?sensitivity=9", sample("empty")).status_code == 400


def test_lot_has_20_slots():
    data = client.get("/api/lot?hour=9").json()
    assert len(data["slots"]) == 20 and data["free"] + data["occupied"] == 20
    assert client.get("/api/lot?hour=99").status_code == 400


def make_lot(top, bottom):
    """A picture of 2 x 3 slots: first row from the `top` folder, second row from `bottom`."""
    big = Image.new("RGB", (3 * 128, 2 * 192))
    for r, folder in enumerate((top, bottom)):
        for c in range(3):
            big.paste(dip.load_image(sample(folder, c)), (c * 128, r * 192))
    buf = io.BytesIO()
    big.save(buf, "JPEG")
    return buf.getvalue()


def test_scan_grid_counts_slots():
    r = post("/api/scan?rows=2&cols=3", make_lot("empty", "occupied")).json()
    assert (r["total"], r["free"], r["occupied"]) == (6, 3, 3)
    assert [c["occupied"] for c in r["cells"]] == [False] * 3 + [True] * 3


def test_background_subtraction_with_reference():
    ref = make_lot("empty", "empty")
    r = post("/api/scan?rows=2&cols=3", make_lot("empty", "occupied"), reference=("ref.jpg", ref, "image/jpeg")).json()
    assert r["method"] == "background subtraction"
    assert r["occupied"] == 3 and r["free"] == 3


def test_cors_header_for_allowed_origin():
    r = client.get("/api/health", headers={"Origin": "http://localhost:3000"})
    assert r.headers["access-control-allow-origin"] == "http://localhost:3000"
