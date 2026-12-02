"use client";
import { useState } from "react";
import { API, analyze, urlToFile } from "../../lib/api";
import ResultCard from "../../components/ResultCard";

const STEPS = [
  ["1. Image acquisition", "The photo comes from a live camera frame, an upload or a phone snapshot. Phone rotation flags are applied and large photos are shrunk to 480 px wide so every photo is on a similar scale."],
  ["2. Pre-processing", "The colour photo becomes grayscale (only brightness is kept). A Gaussian blur then averages each pixel with its neighbours, which removes camera noise and small specks."],
  ["3. Enhancement", "Contrast stretching maps the darkest 2% and brightest 2% of pixels to black and white and spreads the rest in between, so dark or washed-out photos can be compared fairly."],
  ["4. Segmentation", "The frame is divided into a grid of rows x columns. Every cell is one parking slot. The outer 10% of each cell is ignored because the painted lines live there; the inner area is measured."],
  ["5. Feature detection", "The Sobel operator measures how fast brightness changes, giving an edge map. Cars have many edges (windows, wheels, outlines), plain asphalt has few. The share of strongly coloured pixels is measured too. With an empty-lot photo, background subtraction counts the pixels that changed instead."],
  ["6. Classification", "Simple threshold rules decide: a slot is occupied if more than 9% of its pixels are edges, or more than 20% are strongly coloured (or, with a reference photo, more than 15% changed). The sensitivity slider scales these limits."],
];

const SAMPLES = [
  ["Occupied slot", "/samples/occupied/occupied_03.jpg"],
  ["Empty slot", "/samples/empty/empty_03.jpg"],
];

export default function HowItWorks() {
  const [shown, setShown] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState("");

  async function run(label, path) {
    setLoading(label); setError("");
    try {
      const file = await urlToFile(`${API}${path}`, "sample.jpg");
      setShown({ url: `${API}${path}`, result: await analyze(file, { mode: "slot", stages: true }) });
    } catch (e) { setError(e.message); }
    setLoading("");
  }

  return (
    <div className="page">
      <div className="page-head">
        <h1>How it works</h1>
        <p>This is a digital image processing project, not machine learning. Nothing is trained: every step is a fixed, explainable operation.</p>
      </div>

      <div className="steps-detail">
        {STEPS.map(([title, text]) => (
          <div key={title} className="panel"><h3>{title}</h3><p>{text}</p></div>
        ))}
      </div>

      <div className="panel">
        <h3>Try it on a sample</h3>
        <p className="hint">Pick a sample slot photo and see the picture after every step.</p>
        <div className="controls">
          {SAMPLES.map(([label, path]) => (
            <button key={label} className="btn ghost" onClick={() => run(label, path)} disabled={!!loading}>
              {loading === label ? "Processing…" : label}
            </button>
          ))}
        </div>
        {error && <p className="error-text">{error}</p>}
      </div>
      {shown && <ResultCard imageUrl={shown.url} result={shown.result} />}
    </div>
  );
}
