"use client";
import { useEffect, useState } from "react";
import { API, analyze, urlToFile } from "../lib/api";
import ResultCard from "./ResultCard";

// Click a slot on the map -> download its photo and run the pipeline on it again,
// this time asking the backend for the picture after every processing step.
export default function SlotInspector({ slot }) {
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!slot) return;
    let cancelled = false;
    setResult(null); setError("");
    (async () => {
      try {
        const file = await urlToFile(`${API}${slot.image}`, `slot-${slot.id}.jpg`);
        const r = await analyze(file, { mode: "slot", stages: true });
        if (!cancelled) setResult(r);
      } catch (e) { if (!cancelled) setError(e.message); }
    })();
    return () => { cancelled = true; };
  }, [slot?.image]);

  if (!slot) return null;
  return (
    <div>
      <h3 className="section-title">Slot {slot.id}: image-processing steps</h3>
      {error && <p className="error-text">{error}</p>}
      {!result && !error && <p className="hint">Processing…</p>}
      {result && <ResultCard imageUrl={`${API}${slot.image}`} result={result} />}
    </div>
  );
}
