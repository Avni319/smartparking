import Link from "next/link";
import Icon from "../components/Icon";

const STEPS = [
  ["Acquire", "Photo from a camera, upload or phone"],
  ["Pre-process", "Grayscale and Gaussian blur remove noise"],
  ["Enhance", "Contrast stretching evens out the light"],
  ["Segment", "The frame is cut into parking slots"],
  ["Detect features", "Sobel edges and colour in every slot"],
  ["Classify", "Threshold rules say free or occupied"],
];

const WAYS = [
  { href: "/camera", img: "camera.jpg", title: "Live camera", text: "Point a webcam or phone at the lot and watch every slot turn green or red." },
  { href: "/upload", img: "lot.jpg", title: "Upload or snap a photo", text: "Drop a picture or take one with your phone camera and get an answer in seconds." },
  { href: "/dashboard", img: "garage.jpg", title: "Parking dashboard", text: "A demo lot with a map, the nearest free slot and the processing steps for every slot." },
];

export default function Home() {
  return (
    <div className="page">
      <section className="hero" style={{ backgroundImage: "url(/photos/hero.jpg)" }}>
        <div className="hero-card">
          <span className="eyebrow">Digital image processing</span>
          <h1>Parking,<br />seen by a camera.</h1>
          <p>
            Find out which parking slots are free from a live camera, an uploaded photo or a snapshot from your phone.
            No AI model needed: classic image processing does the work.
          </p>
          <div className="btn-row">
            <Link href="/camera" className="btn primary">Open live camera</Link>
            <Link href="/upload" className="btn ghost">Upload a photo</Link>
          </div>
        </div>
        <div className="hero-chip">
          <Icon name="check" size={18} stroke={2.6} />
          <div><b>Free slots in seconds</b><small>Works in your browser</small></div>
        </div>
      </section>

      <section className="ways">
        {WAYS.map((w, i) => (
          <Link key={w.href} href={w.href} className={`way ${i === 1 ? "feature" : ""}`}>
            <div className="way-img" style={{ backgroundImage: `url(/photos/${w.img})` }} />
            <div className="way-body">
              <div><h3>{w.title}</h3><p>{w.text}</p></div>
              <span className="go"><Icon name="arrow" size={18} /></span>
            </div>
          </Link>
        ))}
      </section>

      <section className="block">
        <div className="block-head">
          <span className="eyebrow">How it works</span>
          <h2>Six image-processing steps</h2>
        </div>
        <ol className="steps">
          {STEPS.map(([t, d], i) => (
            <li key={t}><span className="num">{i + 1}</span><div><b>{t}</b><p>{d}</p></div></li>
          ))}
        </ol>
        <Link href="/how-it-works" className="link">See every step on a real picture <Icon name="arrow" size={16} /></Link>
      </section>

      <section className="cta" style={{ backgroundImage: "url(/photos/street.jpg)" }}>
        <div className="cta-card">
          <h2>Less circling, more parking.</h2>
          <p>Fewer minutes searching means less fuel, less traffic and less stress. Try the dashboard to see a lot in action.</p>
          <Link href="/dashboard" className="btn primary">Open the dashboard</Link>
        </div>
      </section>
    </div>
  );
}
