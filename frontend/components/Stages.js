// The picture after every image-processing step (sent by the backend as small PNGs).
export default function Stages({ stages }) {
  if (!stages?.length) return null;
  return (
    <div className="stages">
      {stages.map((s) => (
        <figure key={s.id} className="stage">
          <img src={s.image} alt={s.title} />
          <figcaption><b>{s.title}</b><span>{s.text}</span></figcaption>
        </figure>
      ))}
    </div>
  );
}
