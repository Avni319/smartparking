"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import Icon from "./Icon";
import BackendStatus from "./BackendStatus";

const NAV = [
  { href: "/", label: "Home", icon: "home" },
  { href: "/dashboard", label: "Dashboard", icon: "grid" },
  { href: "/camera", label: "Live camera", icon: "camera" },
  { href: "/upload", label: "Upload photo", icon: "upload" },
  { href: "/how-it-works", label: "How it works", icon: "layers" },
  { href: "/about", label: "About", icon: "info" },
];

export default function Sidebar() {
  const path = usePathname();
  const [open, setOpen] = useState(false);   // only used on phones

  return (
    <>
      <header className="topbar">
        <Link href="/" className="brand"><span className="logo">P</span> ParkSense</Link>
        <button className="icon-btn" onClick={() => setOpen(!open)} aria-label="Menu">
          <Icon name={open ? "close" : "menu"} />
        </button>
      </header>

      <aside className={`sidebar ${open ? "open" : ""}`}>
        <Link href="/" className="brand" onClick={() => setOpen(false)}>
          <span className="logo">P</span>
          <span>ParkSense<small>Smart parking with image processing</small></span>
        </Link>

        <nav>
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} onClick={() => setOpen(false)}
                  className={`nav-link ${path === n.href ? "active" : ""}`}>
              <Icon name={n.icon} /> {n.label}
            </Link>
          ))}
        </nav>

        <div className="sidebar-foot">
          <BackendStatus />
          <p>B.Tech CSE · IET JK Lakshmipat University</p>
        </div>
      </aside>
      {open && <div className="scrim" onClick={() => setOpen(false)} />}
    </>
  );
}
