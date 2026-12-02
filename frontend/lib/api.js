// Address of the Python backend.
//  - locally it is http://localhost:8000
//  - on Vercel set the environment variable NEXT_PUBLIC_API_URL to your Render URL
export const API = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000").replace(/\/$/, "");

// Small wrapper around fetch(): a time limit (Render's free server needs up to a minute to wake up)
// and a readable error message.
async function call(path, options = {}, timeoutMs = 70000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(`${API}${path}`, { ...options, signal: controller.signal });
    if (!res.ok) {
      let detail = "Backend error";
      try { detail = (await res.json()).detail || detail; } catch {}
      throw new Error(detail);
    }
    return await res.json();
  } catch (e) {
    if (e.name === "AbortError") throw new Error("The server took too long to answer. Try again.");
    if (e instanceof TypeError) throw new Error("Cannot reach the backend. Is it running?");
    throw e;
  } finally {
    clearTimeout(timer);
  }
}

export const health = () => call("/api/health", { cache: "no-store" }, 90000);

// Demo lot: hour = 0..23 to simulate a time of day, or -1 for the real clock.
export const getLot = (hour = -1) => call(`/api/lot?hour=${hour}`, { cache: "no-store" });

// Send ONE photo to the image-processing pipeline.
//   mode "slot" -> /api/classify (the whole photo is one slot)
//   mode "lot"  -> /api/scan     (the photo is cut into rows x cols slots)
// reference = optional photo (File/Blob) of the EMPTY lot -> background subtraction.
export function analyze(file, { mode = "slot", rows = 2, cols = 10, stages = false, sensitivity = 1, reference = null } = {}) {
  const form = new FormData();
  form.append("file", file, file.name || "photo.jpg");
  if (reference) form.append("reference", reference, "reference.jpg");
  const query = new URLSearchParams({ stages: String(stages), sensitivity: String(sensitivity) });
  if (mode === "lot") { query.set("rows", rows); query.set("cols", cols); }
  return call(`/api/${mode === "lot" ? "scan" : "classify"}?${query}`, { method: "POST", body: form });
}

// Download a picture from the backend (e.g. a sample slot photo) and make it a File.
export async function urlToFile(url, name = "photo.jpg") {
  const blob = await (await fetch(url)).blob();
  return new File([blob], name, { type: blob.type || "image/jpeg" });
}

// 13 -> "1 PM"
export const fmtHour = (h) => `${h % 12 || 12} ${h < 12 ? "AM" : "PM"}`;

// Nearest free slot in a rows x cols grid. The entrance is on the left, in the middle of the rows.
export function nearestFree(cells, rows) {
  const free = cells.filter((c) => !c.occupied);
  if (!free.length) return null;
  const dist = (c) => Math.hypot(c.col + 1, c.row - (rows - 1) / 2);
  return free.reduce((best, c) => (dist(c) < dist(best) ? c : best));
}
