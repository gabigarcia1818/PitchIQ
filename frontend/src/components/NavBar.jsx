import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";

const css = `
.nb { background: #0b1730; font-family: Inter, system-ui, sans-serif; text-align: left; }
.nb * { box-sizing: border-box; }
.nb-inner { max-width: 1272px; margin: 0 auto; padding: 0 58px; height: 76px; display: flex; align-items: center; justify-content: space-between; }
@media (max-width: 960px) { .nb-inner { padding: 0 20px; } }
.nb-links { display: flex; gap: 32px; height: 100%; }
.nb-link { display: flex; align-items: center; height: 100%; position: relative; color: #aab3c5; font-size: 14px; font-weight: 500; text-decoration: none; background: none; border: 0; padding: 0; cursor: pointer; font-family: inherit; }
.nb-link:hover { color: #fff; }
.nb-link.active { color: #fff; }
.nb-link.active::after { content: ""; position: absolute; left: 0; right: 0; bottom: 0; height: 3px; background: #d93a3a; }
.nb-link.disabled { cursor: default; opacity: .55; }
.nb-link.disabled:hover { color: #aab3c5; }
.nb-right { display: flex; align-items: center; gap: 20px; color: #fff; }
.nb-bell { background: none; border: 0; color: #cfd6e4; cursor: pointer; display: grid; place-items: center; }
.nb-divider { width: 1px; height: 28px; background: rgba(255,255,255,.18); }
.nb-user-wrap { position: relative; }
.nb-user { display: flex; align-items: center; gap: 12px; background: none; border: 0; color: #fff; font: 500 14px Inter, sans-serif; cursor: pointer; padding: 0; }
.nb-avatar { width: 34px; height: 34px; border-radius: 50%; background: #26365a; display: grid; place-items: center; font-size: 12px; font-weight: 600; }
.nb-menu { position: absolute; right: 0; top: calc(100% + 12px); min-width: 180px; background: #fff; border: 1px solid #e3e6ec; border-radius: 10px; box-shadow: 0 10px 24px rgba(11,23,48,.18); padding: 6px; z-index: 20; }
.nb-menu-meta { padding: 8px 10px 10px; font-size: 12px; color: #5b6578; border-bottom: 1px solid #e3e6ec; margin-bottom: 6px; }
.nb-menu-meta b { display: block; color: #0b1730; font-size: 13px; }
.nb-menu button { width: 100%; text-align: left; background: none; border: 0; padding: 9px 10px; border-radius: 6px; font: 500 13px Inter, sans-serif; color: #0b1730; cursor: pointer; }
.nb-menu button:hover { background: #f1f3f7; }
`;

const bell = (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
    <path d="M10.3 21a1.9 1.9 0 0 0 3.4 0" />
  </svg>
);

const chevron = (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="m6 9 6 6 6-6" />
  </svg>
);

// active: "home" | "check-in" | "outing-log" | "dashboard"
export default function NavBar({ active }) {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const onDown = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, []);

  const isPitcher = user?.role === "pitcher";
  const isCoach = user?.role === "manager" || user?.role === "admin";
  const links = [
    { key: "home", label: "Overview", to: "/" },
    ...(isPitcher ? [{ key: "check-in", label: "Check-in", to: "/check-in" }] : []),
    ...(isCoach
      ? [
          { key: "dashboard", label: "Dashboard", to: "/dashboard" },
          { key: "outing-log", label: "Outing log", to: "/outing-log" },
        ]
      : []),
    { key: "history", label: "Session history", to: "/session-history" },,
    { key: "development", label: "My development" },
  ];

  const name = user?.username ?? "";
  const initials = name.slice(0, 2).toUpperCase();

  return (
    <header className="nb">
      <style>{css}</style>
      <div className="nb-inner">
        <nav className="nb-links">
          {links.map((l) =>
            l.to ? (
              <Link key={l.key} to={l.to} className={`nb-link${active === l.key ? " active" : ""}`}>
                {l.label}
              </Link>
            ) : (
              <span key={l.key} className="nb-link disabled" title="Coming soon">
                {l.label}
              </span>
            )
          )}
        </nav>

        <div className="nb-right">
          <button className="nb-bell" aria-label="Notifications">{bell}</button>
          <span className="nb-divider" />
          <div className="nb-user-wrap" ref={ref}>
            <button className="nb-user" onClick={() => setOpen((o) => !o)} aria-haspopup="menu" aria-expanded={open}>
              <span className="nb-avatar">{initials}</span>
              {name}
              {chevron}
            </button>
            {open && (
              <div className="nb-menu" role="menu">
                <div className="nb-menu-meta">
                  <b>{name}</b>
                  {user?.role}
                </div>
                <button role="menuitem" onClick={logout}>Log out</button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}