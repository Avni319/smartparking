"use client";
import { useEffect, useRef, useState } from "react";
import { analyze } from "../lib/api";
import Icon from "./Icon";
import ScanSettings, { DEFAULT_SETTINGS } from "./ScanSettings";
import ResultCard from "./ResultCard";

// Upload a photo (or take one with the phone camera) and see the result.
export default function UploadPanel() {
  const [file, setFile] = useState(null);
  const [reference, setReference] = useState(null);
  const [url, setUrl] = useState("");
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [drag, setDrag] = useState(false);
  const timer = useRef(null);

  function pick(f) {
    if (!f) return;
    if (!f.type.startsWith("image/")) { setError("Please choose an image file."); return; }
    if (url) URL.revokeObjectURL(url);
    setUrl(URL.createObjectURL(f));
    setFile(f); setResult(null); setError("");
  }

  // analyse whenever the photo, the reference or a setting changes (short delay while a slider moves)
  useEffect(() => {
    if (!file) return;
    clearTimeout(timer.current);
    timer.current = setTimeout(async () => {
      setBusy(true); setError("");
      try { setResult(await analyze(file, { ...settings, stages: true, reference })); }
      catch (e) { setError(e.message); }
      setBusy(false);
    }, 300);
    return () => clearTimeout(timer.current);
  }, [file, reference, settings]);

  return (
    <div className="two-col">
      <div className="stack">
        <div className="panel">
          <label className={`drop ${drag ? "drag" : ""} ${url ? "has" : ""}`}
                 onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
                 onDragLeave={() => setDrag(false)}
                 onDrop={(e) => { e.preventDefault(); setDrag(false); pick(e.dataTransfer.files[0]); }}>
            <input type="file" accept="image/*" hidden onChange={(e) => pick(e.target.files[0])} />
            <Icon name="upload" size={34} />
            <strong>Drop a parking photo here</strong>
            <span>or click to choose a file (JPG, PNG, WebP, up to 8 MB)</span>
          </label>

          <div className="controls">
            <label className="btn primary">
              <Icon name="camera" size={18} /> Take photo with camera
              {/* on a phone this opens the camera app directly; on a computer it opens the file picker */}
              <input type="file" accept="image/*" capture="environment" hidden onChange={(e) => pick(e.target.files[0])} />
            </label>
            <label className="btn ghost">
              <Icon name="upload" size={18} /> Choose from gallery
              <input type="file" accept="image/*" hidden onChange={(e) => pick(e.target.files[0])} />
            </label>
          </div>
          {busy && <p className="hint">Analysing…</p>}
          {error && <p className="error-text">{error}</p>}
        </div>

        {result && <ResultCard imageUrl={url} result={result} />}
        {!result && !busy && !error && (
          <div className="panel empty-note">
            <img src="/photos/lot.jpg" alt="A car park" />
            <p>Upload a photo of a single parking slot, or a top-view photo of a lot and set the rows and columns.</p>
          </div>
        )}
      </div>

      <div className="stack">
        <ScanSettings value={settings} onChange={setSettings} />
        <div className="panel">
          <h3>Empty-lot photo <span className="tag">optional</span></h3>
          <p className="hint">
            Upload a photo of the same place when it is empty. The program then uses background subtraction
            (finds what changed) instead of edge detection.
          </p>
          <div className="controls">
            <label className="btn ghost">
              Choose empty-lot photo
              <input type="file" accept="image/*" hidden onChange={(e) => setReference(e.target.files[0] || null)} />
            </label>
            {reference && <button className="btn ghost" onClick={() => setReference(null)}>Remove</button>}
          </div>
          {reference && <p className="hint">Using: {reference.name}</p>}
        </div>
      </div>
    </div>
  );
}
