"use client";

// Settings shared by the camera and upload pages.
//   mode "slot": the whole photo is ONE parking slot
//   mode "lot" : the photo shows a whole lot, it is cut into rows x cols slots
//   sensitivity: higher = more slots are marked occupied (a simple calibration knob)
export const DEFAULT_SETTINGS = { mode: "lot", rows: 2, cols: 10, sensitivity: 1 };

export default function ScanSettings({ value, onChange }) {
  const set = (patch) => onChange({ ...value, ...patch });
  return (
    <div className="panel settings">
      <h3>Settings</h3>

      <div className="seg" role="tablist">
        <button className={value.mode === "lot" ? "on" : ""} onClick={() => set({ mode: "lot" })}>Whole lot</button>
        <button className={value.mode === "slot" ? "on" : ""} onClick={() => set({ mode: "slot" })}>Single slot</button>
      </div>
      <p className="hint">
        {value.mode === "lot"
          ? "The photo is cut into a grid. Each cell is one parking slot."
          : "The whole photo is treated as one parking slot."}
      </p>

      {value.mode === "lot" && (
        <div className="field-row">
          <label>Rows
            <input type="number" min="1" max="10" value={value.rows}
                   onChange={(e) => set({ rows: Math.min(10, Math.max(1, +e.target.value || 1)) })} />
          </label>
          <label>Columns
            <input type="number" min="1" max="20" value={value.cols}
                   onChange={(e) => set({ cols: Math.min(20, Math.max(1, +e.target.value || 1)) })} />
          </label>
        </div>
      )}

      <label className="range">
        <span>Sensitivity <b>{value.sensitivity.toFixed(1)}x</b></span>
        <input type="range" min="0.5" max="2" step="0.1" value={value.sensitivity}
               onChange={(e) => set({ sensitivity: +e.target.value })} />
        <small>Raise it if parked cars are missed, lower it if empty slots look occupied.</small>
      </label>
    </div>
  );
}
