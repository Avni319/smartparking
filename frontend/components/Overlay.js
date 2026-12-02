// Coloured boxes drawn over a photo or video: green = free, red = occupied.
// It is just a CSS grid laid on top of the picture, one cell per parking slot.
export default function Overlay({ result, highlight }) {
  if (!result) return null;
  const { rows, cols, cells } = result;
  return (
    <div className={`overlay ${cols > 10 ? "compact" : ""}`}
         style={{ gridTemplateColumns: `repeat(${cols}, 1fr)`, gridTemplateRows: `repeat(${rows}, 1fr)` }}>
      {cells.map((c) => (
        <div key={`${c.row}-${c.col}`}
             className={`ocell ${c.occupied ? "occ" : "free"} ${highlight && highlight.row === c.row && highlight.col === c.col ? "best" : ""}`}>
          <span>{c.occupied ? (cols > 4 ? "Full" : "Occupied") : "Free"}</span>
        </div>
      ))}
    </div>
  );
}
