import { API } from "../lib/api";

// The demo lot: two rows of slots with the entrance in between.
// Every tile is the (drawn) photo of that slot, tinted green when free and red when occupied.
function Slot({ slot, nearest, selected, onSelect }) {
  const cls = ["slot", slot.occupied ? "occ" : "free", slot.id === nearest ? "nearest" : "", slot.id === selected ? "selected" : ""];
  return (
    <button className={cls.join(" ")} onClick={() => onSelect(slot.id)} title={`Slot ${slot.id}`}>
      <img src={`${API}${slot.image}`} alt={`Slot ${slot.id}`} loading="lazy" />
      <span className="slot-no">{slot.id}</span>
      <span className="slot-state">{slot.occupied ? "Occupied" : "Free"}</span>
      {slot.id === nearest && <span className="badge">Nearest</span>}
    </button>
  );
}

export default function ParkingMap({ lot, selected, onSelect }) {
  const row = (r) => lot.slots.filter((s) => s.row === r);
  return (
    <div className="lot-scroll">
      <div className="lot">
        <div className="lot-row">{row(0).map((s) => <Slot key={s.id} slot={s} nearest={lot.nearest} selected={selected} onSelect={onSelect} />)}</div>
        <div className="aisle"><span>ENTRANCE &rarr;</span></div>
        <div className="lot-row">{row(1).map((s) => <Slot key={s.id} slot={s} nearest={lot.nearest} selected={selected} onSelect={onSelect} />)}</div>
      </div>
      <div className="legend">
        <span><i className="dot green" /> Free</span>
        <span><i className="dot red" /> Occupied</span>
        <span><i className="dot gold" /> Nearest free slot</span>
        <span className="muted">Click a slot to see how it was processed</span>
      </div>
    </div>
  );
}
