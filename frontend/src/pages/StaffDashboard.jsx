import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import NavBar from "../components/NavBar";
import HighRiskAlerts from "../components/HighRiskAlerts";
import api from "../api/client";

const css = `
.sd { --navy:#0b1730; --blue:#2447c4; --red:#d93a3a; --green:#1f6b45;
  --ink:#0b1730; --muted:#5b6578; --line:#e3e6ec; --bg:#f6f7f9;
  font-family: Inter, system-ui, sans-serif; color: var(--ink); background: var(--bg);
  min-height: 100vh; text-align: left; width: 100%; }
.sd * { box-sizing: border-box; }
.sd h1 { color: var(--ink); margin: 0; line-height: 1.1; }
.sd .display { font-family: "Barlow Condensed", "Oswald", Impact, sans-serif; text-transform: uppercase; letter-spacing: .01em; font-weight: 600; }
.sd .mono { font-family: "JetBrains Mono", "IBM Plex Mono", ui-monospace, monospace; }

.sd-main { max-width: 1272px; margin: 0 auto; padding: 32px 58px 64px; }
@media (max-width: 960px) { .sd-main { padding: 24px 20px 48px; } }
.sd-eyebrow { display: flex; align-items: center; gap: 12px; font-size: 11px; letter-spacing: .18em; font-weight: 600; color: var(--muted); margin-bottom: 24px; }
.sd-eyebrow::before { content: ""; width: 20px; height: 2px; background: var(--red); }

.sd-card { background: #fff; border: 1px solid var(--line); border-radius: 12px; overflow: hidden; }
.sd-card-head { display: flex; justify-content: space-between; align-items: center; gap: 16px; padding: 22px 26px; border-bottom: 1px solid var(--line); }
.sd-card-head h1 { font-size: 28px; }
.sd-sub { font-size: 13px; color: var(--muted); margin-top: 6px; }

.sd-table { width: 100%; border-collapse: collapse; }
.sd-table th { text-align: left; font-size: 11px; letter-spacing: .12em; text-transform: uppercase; color: var(--muted); font-weight: 600; padding: 12px 26px; border-bottom: 1px solid var(--line); }
.sd-table td { padding: 14px 26px; border-bottom: 1px solid var(--line); font-size: 14px; }
.sd-table tr:last-child td { border-bottom: 0; }
.sd-name { font-weight: 600; }
.sd-name a { color: var(--ink); text-decoration: none; }
.sd-name a:hover { color: var(--blue); text-decoration: underline; }
.sd-name small { display: block; font-weight: 400; font-size: 12px; color: var(--muted); }

.sd-risk { display: inline-flex; align-items: center; gap: 6px; font-size: 10px; letter-spacing: .1em; font-weight: 600; padding: 6px 12px; border-radius: 999px; background: #f1f3f7; color: var(--muted); white-space: nowrap; }
.sd-risk::before { content: ""; width: 6px; height: 6px; border-radius: 50%; background: #9aa3b5; }
.sd-risk.high { background: #fdeeee; color: var(--red); }
.sd-risk.high::before { background: var(--red); }
.sd-risk.normal { background: #e6f4ec; color: var(--green); }
.sd-risk.normal::before { background: var(--green); }

.sd-note { padding: 18px 26px; font-size: 13px; color: var(--muted); }
.sd-error { color: var(--red); }
`;

const RISK_LABELS = { high: "HIGH RISK", normal: "NORMAL" };

function displayName(pitcher) {
  const full = `${pitcher.first_name} ${pitcher.last_name}`.trim();
  return full || pitcher.username;
}

function RiskIndicator({ pitcher }) {
  const level = pitcher.risk_level;
  if (!level) return <span className="sd-risk mono">NO SCORE</span>;
  return (
    <span className={`sd-risk mono ${level}`}>
      {RISK_LABELS[level]} {Number(pitcher.latest_risk_score).toFixed(2)}
    </span>
  );
}

export default function StaffDashboard() {
  const [pitchers, setPitchers] = useState([]);
  const [status, setStatus] = useState("loading");

  useEffect(() => {
    let cancelled = false;
    api
      .get("/pitchers/")
      .then((response) => {
        if (cancelled) return;
        setPitchers(response.data);
        setStatus("ready");
      })
      .catch(() => {
        if (!cancelled) setStatus("error");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const highCount = pitchers.filter((p) => p.risk_level === "high").length;

  return (
    <>
      <NavBar active="dashboard" />
      <div className="sd">
        <style>{css}</style>
        <main className="sd-main">
          <div className="sd-eyebrow">STAFF DASHBOARD</div>
          <HighRiskAlerts />

          <div className="sd-card">
            <div className="sd-card-head">
              <div>
                <h1 className="display">Pitchers</h1>
                {status === "ready" && (
                  <div className="sd-sub">
                    {pitchers.length} pitchers, {highCount} at high risk
                  </div>
                )}
              </div>
            </div>

            {status === "loading" && <p className="sd-note">Loading...</p>}
            {status === "error" && (
              <p className="sd-note sd-error">Could not load pitchers.</p>
            )}
            {status === "ready" && pitchers.length === 0 && (
              <p className="sd-note">No pitchers yet.</p>
            )}

            {status === "ready" && pitchers.length > 0 && (
              <table className="sd-table">
                <thead>
                  <tr>
                    <th>Pitcher</th>
                    <th>Team</th>
                    <th>Risk</th>
                    <th>Last scored outing</th>
                  </tr>
                </thead>
                <tbody>
                  {pitchers.map((p) => (
                    <tr key={p.id}>
                      <td className="sd-name">
                        <Link to={`/pitchers/${p.id}`}>{displayName(p)}</Link>
                        <small>#{p.id} {p.username}</small>
                      </td>
                      <td>{p.team_name ?? "-"}</td>
                      <td><RiskIndicator pitcher={p} /></td>
                      <td className="mono">{p.latest_risk_date ?? "-"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </main>
      </div>
    </>
  );
}
