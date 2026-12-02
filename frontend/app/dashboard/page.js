"use client";
import { useCallback, useEffect, useState } from "react";
import { getLot } from "../../lib/api";
import StatCards from "../../components/StatCards";
import TimeControl from "../../components/TimeControl";
import ParkingMap from "../../components/ParkingMap";
import SlotInspector from "../../components/SlotInspector";

export default function Dashboard() {
  const [lot, setLot] = useState(null);
  const [hour, setHour] = useState(-1);          // -1 = real clock, 0..23 = simulated hour
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getLot(hour);
      setLot(data); setError("");
      setSelected(data.nearest ?? data.slots[0].id);
    } catch (e) { setError(e.message); }
    setLoading(false);
  }, [hour]);

  // load whenever the chosen hour changes (small delay while the slider is dragged)
  useEffect(() => {
    const t = setTimeout(load, 250);
    return () => clearTimeout(t);
  }, [load]);

  const slot = lot?.slots.find((s) => s.id === selected);

  return (
    <div className="page">
      <div className="page-head">
        <h1>Dashboard</h1>
        <p>A demo parking lot. Each slot has a photo, and the image-processing pipeline decides if it is free.</p>
      </div>

      {error && (
        <div className="panel error-panel">
          <h3>{error}</h3>
          <p className="hint">The free server may be waking up (it can take up to a minute). Try again in a moment.</p>
          <button className="btn primary" onClick={load}>Try again</button>
        </div>
      )}

      {lot && (
        <>
          <StatCards lot={lot} />
          <div className="two-col wide-left">
            <section className={`panel ${loading ? "dim" : ""}`}>
              <div className="panel-head">
                <h3>Parking map</h3>
                <span className="tag">Demo data</span>
              </div>
              <TimeControl hour={hour} setHour={setHour} onRefresh={load} loading={loading} />
              <ParkingMap lot={lot} selected={selected} onSelect={setSelected} />
            </section>
            <aside className="stack">
              {lot.nearest
                ? <div className="go-card"><span>Best spot for you</span><strong>Go to slot {lot.nearest}</strong><small>Closest free slot to the entrance</small></div>
                : <div className="go-card full"><span>No free slots</span><strong>Lot is full</strong><small>Try another time</small></div>}
              <div className="panel note">
                <h3>Want the real thing?</h3>
                <p className="hint">Use the camera or upload page to analyse your own photos of a parking area.</p>
              </div>
            </aside>
          </div>
          <SlotInspector slot={slot} />
        </>
      )}
      {!lot && !error && <p className="hint">Loading the demo lot… the free server can take up to a minute to wake up.</p>}
    </div>
  );
}
