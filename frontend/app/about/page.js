import credits from "../../public/photos/credits.json";

export const metadata = { title: "About | ParkSense" };

const TEAM = [
  ["Avni Gupta", "2024btech215"],
  ["Mayank Gautam", "2024btech001"],
  ["Gourang Tak", "2024btech090"],
  ["Arjun Singh Tanwar", "2024btech018"],
];

const STACK = [
  ["Image processing", "Python, NumPy and Pillow (grayscale, Gaussian blur, contrast stretching, Sobel, thresholding, morphology, background subtraction)"],
  ["Backend", "FastAPI and Uvicorn, hosted on Render (free plan)"],
  ["Frontend", "Next.js and React with plain CSS, hosted on Vercel (free plan)"],
  ["Camera", "Browser MediaDevices API (getUserMedia) and the HTML canvas"],
];

export default function About() {
  return (
    <div className="page">
      <div className="page-head">
        <h1>About</h1>
        <p>ParkSense is a Digital Image Processing project by B.Tech CSE students of IET JK Lakshmipat University.</p>
      </div>

      <div className="two-col">
        <section className="panel">
          <h3>Team</h3>
          <table className="table">
            <thead><tr><th>Name</th><th>Roll number</th></tr></thead>
            <tbody>{TEAM.map(([n, r]) => <tr key={r}><td>{n}</td><td>{r}</td></tr>)}</tbody>
          </table>
        </section>
        <section className="panel">
          <h3>Built with</h3>
          <dl className="stack-list">
            {STACK.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
          </dl>
        </section>
      </div>

      <section className="panel">
        <h3>Limitations</h3>
        <ul className="bullets">
          <li>Edge detection can mistake painted arrows, text, puddles or strong shadows for cars. An empty-lot reference photo fixes most of this.</li>
          <li>The lot mode cuts the photo into an even grid, so the camera should look at the slots straight on or from above.</li>
          <li>The demo dashboard uses drawn slot photos, not a live camera. The camera and upload pages work on real photos.</li>
          <li>The thresholds were tuned on the sample photos and may need the sensitivity slider for other places and lighting.</li>
        </ul>
      </section>

      <section className="panel">
        <h3>Photo credits</h3>
        <p className="hint">Real-life photos are from Wikimedia Commons, used under Creative Commons licences.</p>
        <table className="table">
          <thead><tr><th>Photo</th><th>Author</th><th>Licence</th></tr></thead>
          <tbody>
            {credits.map((c) => (
              <tr key={c.file}>
                <td><a href={c.source} target="_blank" rel="noreferrer">{c.title}</a></td>
                <td>{c.author}</td><td>{c.license}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
