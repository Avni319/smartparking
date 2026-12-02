"use client";
import { useEffect, useRef, useState } from "react";
import { analyze, nearestFree } from "../lib/api";
import Icon from "./Icon";
import Overlay from "./Overlay";
import ScanSettings, { DEFAULT_SETTINGS } from "./ScanSettings";
import ResultCard from "./ResultCard";

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Turn a browser camera error into a sentence a person can act on.
function cameraMessage(e) {
  if (e?.name === "NotAllowedError") return "Camera permission was denied. Allow it from the address bar, then press Start camera again.";
  if (e?.name === "NotFoundError") return "No camera was found on this device. Use the Upload page instead.";
  if (e?.name === "NotReadableError") return "The camera is busy (another app may be using it).";
  return "Could not start the camera: " + (e?.message || "unknown error");
}

export default function CameraPanel() {
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const [facing, setFacing] = useState("environment");   // "environment" = back camera on a phone
  const [running, setRunning] = useState(false);          // camera is on
  const [live, setLive] = useState(false);                // live analysis is on
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [result, setResult] = useState(null);             // newest live result
  const [referenceUrl, setReferenceUrl] = useState("");   // preview of the empty-lot photo
  const [snap, setSnap] = useState(null);                 // {url, result} of the last snapshot
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  // the live loop reads these refs, so changing a setting does not restart the loop
  const settingsRef = useRef(settings);
  const referenceRef = useRef(null);
  useEffect(() => { settingsRef.current = settings; }, [settings]);

  // ---------------------------------------------------------------- camera on / off
  function stopStream() {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
  }

  async function start(face = facing) {
    setError("");
    if (!navigator.mediaDevices?.getUserMedia) {
      setError("This browser cannot open a camera here. The camera needs HTTPS (or localhost).");
      return;
    }
    try {
      stopStream();
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: face }, width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      });
      streamRef.current = stream;
      videoRef.current.srcObject = stream;
      await videoRef.current.play();
      setRunning(true);
    } catch (e) {
      setRunning(false);
      setError(cameraMessage(e));
    }
  }

  function stop() {
    setLive(false);
    stopStream();
    setRunning(false);
    setResult(null);
  }

  function switchCamera() {
    const next = facing === "environment" ? "user" : "environment";
    setFacing(next);
    if (running) start(next);
  }

  useEffect(() => () => stopStream(), []);   // switch the camera off when leaving the page

  // ---------------------------------------------------------------- take a picture of the current video frame
  function grab(maxWidth, quality) {
    const v = videoRef.current;
    const scale = Math.min(1, maxWidth / v.videoWidth);
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(v.videoWidth * scale);
    canvas.height = Math.round(v.videoHeight * scale);
    canvas.getContext("2d").drawImage(v, 0, 0, canvas.width, canvas.height);
    return new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
  }

  // ---------------------------------------------------------------- live analysis: one frame about every second
  useEffect(() => {
    if (!(live && running)) return;
    let cancelled = false;
    (async () => {
      while (!cancelled) {
        try {
          const frame = await grab(640, 0.7);
          const r = await analyze(frame, { ...settingsRef.current, stages: false, reference: referenceRef.current });
          if (!cancelled) { setResult(r); setError(""); }
        } catch (e) {
          if (!cancelled) setError(e.message);
          await sleep(2500);
        }
        await sleep(700);
      }
    })();
    return () => { cancelled = true; };
  }, [live, running]);

  // ---------------------------------------------------------------- buttons
  async function snapshot() {
    setBusy(true); setError("");
    try {
      const frame = await grab(1280, 0.85);
      const r = await analyze(frame, { ...settings, stages: true, reference: referenceRef.current });
      if (snap?.url) URL.revokeObjectURL(snap.url);
      setSnap({ url: URL.createObjectURL(frame), result: r });
    } catch (e) { setError(e.message); }
    setBusy(false);
  }

  async function saveReference() {
    const frame = await grab(640, 0.8);
    referenceRef.current = frame;
    setReferenceUrl(URL.createObjectURL(frame));
  }
  function clearReference() {
    referenceRef.current = null;
    setReferenceUrl("");
  }

  const best = result && result.total > 1 ? nearestFree(result.cells, result.rows) : null;

  return (
    <div className="two-col">
      <div className="stack">
        <div className="panel camera-panel">
          <div className="video-wrap">
            <video ref={videoRef} playsInline muted autoPlay className={running ? "" : "hidden"} />
            {!running && (
              <div className="video-empty" style={{ backgroundImage: "url(/photos/camera.jpg)" }}>
                <div>
                  <Icon name="camera" size={34} />
                  <h3>Point a camera at the parking area</h3>
                  <p>Your browser will ask for permission. Nothing is recorded: single frames are sent to the server for analysis.</p>
                  <button className="btn primary" onClick={() => start()}>Start camera</button>
                </div>
              </div>
            )}
            {running && live && <Overlay result={result} highlight={best} />}
            {running && live && <span className="live-badge"><i /> LIVE</span>}
          </div>

          <div className="controls">
            {!running ? (
              <button className="btn primary" onClick={() => start()}><Icon name="camera" size={18} /> Start camera</button>
            ) : (
              <>
                <button className={`btn ${live ? "danger" : "primary"}`} onClick={() => setLive(!live)}>
                  <Icon name="bolt" size={18} /> {live ? "Stop live analysis" : "Start live analysis"}
                </button>
                <button className="btn ghost" onClick={snapshot} disabled={busy}>
                  <Icon name="camera" size={18} /> {busy ? "Analysing…" : "Take photo"}
                </button>
                <button className="btn ghost" onClick={switchCamera}><Icon name="swap" size={18} /> Switch camera</button>
                <button className="btn ghost" onClick={stop}>Stop camera</button>
              </>
            )}
          </div>
          {error && <p className="error-text">{error}</p>}
        </div>

        {snap && <ResultCard imageUrl={snap.url} result={snap.result} />}
      </div>

      <div className="stack">
        <ScanSettings value={settings} onChange={setSettings} />

        <div className="panel">
          <h3>Live result</h3>
          {result ? (
            result.total === 1 ? (
              <div className={`big-verdict ${result.cells[0].occupied ? "occ" : "free"}`}>
                {result.cells[0].occupied ? "Occupied" : "Free"}
              </div>
            ) : (
              <>
                <div className="counts">
                  <div><b>{result.total}</b><span>slots</span></div>
                  <div className="g"><b>{result.free}</b><span>free</span></div>
                  <div className="r"><b>{result.occupied}</b><span>occupied</span></div>
                </div>
                {best && <p className="best">Nearest free: row {best.row + 1}, column {best.col + 1}</p>}
              </>
            )
          ) : (
            <p className="hint">Start the camera, then press &ldquo;Start live analysis&rdquo;. Results appear here and as coloured boxes on the video.</p>
          )}
        </div>

        <div className="panel">
          <h3>Empty-lot reference <span className="tag">optional</span></h3>
          <p className="hint">
            With a fixed camera, press the button while the lot is empty. The program then compares every new frame with that photo
            (background subtraction), which is more reliable than edges alone.
          </p>
          {referenceUrl && <img className="ref-thumb" src={referenceUrl} alt="Saved empty-lot reference" />}
          <div className="controls">
            <button className="btn ghost" onClick={saveReference} disabled={!running}>Save current view as empty</button>
            {referenceUrl && <button className="btn ghost" onClick={clearReference}>Clear</button>}
          </div>
        </div>
      </div>
    </div>
  );
}
