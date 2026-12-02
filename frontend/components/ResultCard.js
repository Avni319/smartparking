"use client";
import Overlay from "./Overlay";
import Stages from "./Stages";
import Icon from "./Icon";
import { nearestFree } from "../lib/api";

// Shows one analysed photo: the picture with coloured boxes, the numbers, and (optionally) every DIP step.
export default function ResultCard({ imageUrl, result }) {
  if (!result) return null;
  const single = result.total === 1;
  const best = !single ? nearestFree(result.cells, result.rows) : null;
  const cell = result.cells[0];

  return (
    <div className="panel result">
      <div className="result-grid">
        <div className="photo-wrap">
          <img src={imageUrl} alt="Analysed photo" />
          <Overlay result={result} highlight={best} />
        </div>

        <div className="result-info">
          {single ? (
            <div className={`verdict ${cell.occupied ? "occ" : "free"}`}>
              <span className="verdict-icon"><Icon name={cell.occupied ? "close" : "check"} size={26} stroke={2.6} /></span>
              <div>
                <strong>{cell.occupied ? "Occupied" : "Free"}</strong>
                <small>margin {(cell.confidence * 100).toFixed(0)}% · score {cell.score}</small>
              </div>
            </div>
          ) : (
            <div className="counts">
              <div><b>{result.total}</b><span>slots</span></div>
              <div className="g"><b>{result.free}</b><span>free</span></div>
              <div className="r"><b>{result.occupied}</b><span>occupied</span></div>
            </div>
          )}

          {best && <p className="best">Nearest free slot to the entrance: row {best.row + 1}, column {best.col + 1}</p>}
          <p className="hint">Method: {result.method}. A score above 1.0 means occupied.</p>

          {single && (
            <div className="bars">
              <Bar label="Edges" value={cell.edges} limit={result.limits.edges} />
              <Bar label="Colour" value={cell.colour} limit={result.limits.colour} />
              {cell.changed !== undefined && <Bar label="Changed" value={cell.changed} limit={result.limits.changed} />}
            </div>
          )}
        </div>
      </div>
      <Stages stages={result.stages} />
    </div>
  );
}

// A measured value against its decision limit (the white tick).
function Bar({ label, value, limit }) {
  const max = Math.max(limit * 2, value, 0.01);
  return (
    <div className="bar-row">
      <span>{label}</span>
      <div className="bar-track">
        <div className={`bar-fill ${value > limit ? "over" : ""}`} style={{ width: `${(value / max) * 100}%` }} />
        <i style={{ left: `${(limit / max) * 100}%` }} />
      </div>
      <b>{(value * 100).toFixed(1)}%</b>
    </div>
  );
}
