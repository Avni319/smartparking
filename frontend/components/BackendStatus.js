"use client";
import { useEffect, useState } from "react";
import { health } from "../lib/api";

// Small badge in the sidebar: is the Python backend awake?
// Render's free plan puts the server to sleep, so the first call can take up to a minute.
export default function BackendStatus() {
  const [state, setState] = useState("checking");

  async function check() {
    setState("checking");
    try { await health(); setState("ok"); } catch { setState("off"); }
  }
  useEffect(() => { check(); }, []);

  const text = { checking: "Waking up the server…", ok: "Backend online", off: "Backend offline" }[state];
  return (
    <div className={`status ${state}`}>
      <span className="status-dot" />
      <span>{text}</span>
      {state === "off" && <button onClick={check}>Retry</button>}
    </div>
  );
}
