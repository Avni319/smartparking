// Top row: total / free / occupied + a round gauge showing how full the lot is.
export default function StatCards({ lot }) {
  const pct = Math.round((lot.occupied / lot.total) * 100);
  return (
    <section className="stats">
      <div className="stat"><span>Total slots</span><b>{lot.total}</b></div>
      <div className="stat"><span>Free</span><b className="g">{lot.free}</b></div>
      <div className="stat"><span>Occupied</span><b className="r">{lot.occupied}</b></div>
      <div className="stat gauge-card">
        <div className="gauge" style={{ "--p": pct }}><span>{pct}%</span></div>
        <span>Lot full</span>
      </div>
    </section>
  );
}
