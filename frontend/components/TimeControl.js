import { fmtHour } from "../lib/api";

// Choose the time of day to simulate for the demo lot (busy hours = fuller lot).
const PRESETS = [{ h: 3, t: "Night" }, { h: 9, t: "Morning rush" }, { h: 13, t: "Afternoon" }, { h: 18, t: "Evening rush" }];

export default function TimeControl({ hour, setHour, onRefresh, loading }) {
  return (
    <div className="time">
      <div className="chips">
        <button className={`chip ${hour === -1 ? "on" : ""}`} onClick={() => setHour(-1)}>Live clock</button>
        {PRESETS.map((p) => (
          <button key={p.h} className={`chip ${hour === p.h ? "on" : ""}`} onClick={() => setHour(p.h)}>{p.t}</button>
        ))}
      </div>
      <div className="slider-row">
        <input type="range" min="0" max="23" value={hour === -1 ? new Date().getHours() : hour}
               onChange={(e) => setHour(Number(e.target.value))} />
        <strong>{hour === -1 ? "Now" : fmtHour(hour)}</strong>
        <button className="btn primary small" onClick={onRefresh} disabled={loading}>{loading ? "…" : "Refresh"}</button>
      </div>
    </div>
  );
}
