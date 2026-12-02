import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import NavBar from "../components/NavBar";
import HighRiskAlerts from "../components/HighRiskAlerts";
import api from "../api/client";

const css = `
.sd { --blue:#2447c4; --red:#d93a3a; --ink:#0b1730; --muted:#5b6578; --line:#e3e6ec; --bg:#f6f7f9;
  font-family: Inter, system-ui, sans-serif; color: var(--ink); background: var(--bg);
  min-height: 100vh; text-align: left; width: 100%; }
.sd * { box-sizing: border-box; }
.sd h1 { color: var(--ink); margin: 0; font-size: 28px; line-height: 1.1; }
.sd .display { font-family: "Barlow Condensed", "Oswald", Impact, sans-serif; text-transform: uppercase; letter-spacing: .01em; font-weight: 600; }
.sd .mono { font-family: "JetBrains Mono", "IBM Plex Mono", ui-monospace, monospace; }

.sd-main { max-width: 1272px; margin: 0 auto; padding: 32px 58px 64px; }
@media (max-width: 960px) { .sd-main { padding: 24px 20px 48px; } }

.sd .high-risk-alerts { max-width: none; margin: 0 0 24px; }
.sd .high-risk-alerts h3 { font-size: 14px; margin: 0 0 8px; }
.sd .high-risk-banner { max-width: none; margin: 0 0 8px; }

.sd-card { background: #fff; border: 1px solid var(--line); border-radius: 12px; overflow: hidden; }
.sd-card h1 { padding: 22px 26px; border-bottom: 1px solid var(--line); }

.sd-card-header {border: 1px solid var(--line);}
.sd-risk-filters { align-items: center; padding: 15px 26px; font-size: 13px; color: var(--muted); display: flex; flex-wrap: wrap; gap: 8px;}
.sd-risk-filters button { padding: 7px 12px; border-radius: 3px; font: inherit; cursor: pointer; }
.sd-filter-option { border: 1px solid var(--line); }
.sd-filter-chip button { background: #add8e6; border: 1px solid var(--blue); }

.sd table { width: 100%; border-collapse: collapse; }
.sd th { text-align: left; font-size: 11px; letter-spacing: .12em; text-transform: uppercase; color: var(--muted); font-weight: 600; padding: 12px 26px; border-bottom: 1px solid var(--line); }
.sd td { padding: 12px 26px; border-bottom: 1px solid var(--line); font-size: 14px; }
.sd tr:last-child td { border-bottom: 0; }
.sd td a { color: var(--ink); font-weight: 500; text-decoration: none; }
.sd td a:hover { color: var(--blue); text-decoration: underline; }
.sd .username { color: var(--muted); font-size: 13px; margin-left: 6px; }
.sd .high { color: var(--red); font-weight: 600; }

.sd-note { padding: 18px 26px; font-size: 13px; color: var(--muted); margin: 0; }
`;

function displayName(pitcher) {
  const full = `${pitcher.first_name} ${pitcher.last_name}`.trim();
  return full || pitcher.username;
}

function RiskCell({ pitcher }) {
  if (!pitcher.risk_level) return <td className="mono">-</td>;
  const score = Number(pitcher.latest_risk_score).toFixed(2);
  if (pitcher.risk_level === "high") {
    return <td className="mono high">{score} (high)</td>;
  }
  return <td className="mono">{score}</td>;
}

export default function StaffDashboard() {
  const [pitchers, setPitchers] = useState([]);
  const [status, setStatus] = useState("loading");
  const [riskFilter, setRiskFilter] = useState("all");

  const filteredPitchers = pitchers.filter((pitcher) => {
    if (riskFilter === "unscored") return !pitcher.risk_level;
    else return riskFilter === "all" || pitcher.risk_level === riskFilter;
  });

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

  return (
    <>
      <NavBar active="dashboard" />
      <div className="sd">
        <style>{css}</style>
        <main className="sd-main">
          <HighRiskAlerts />

          <div className="sd-card">
            <div className="sd-card-header">
              <h1 className="display">Pitchers</h1>
              <div className="sd-risk-filters" aria-label="Filter by risk level">
                <span>Filter by Risk Level: </span>
                {[
                  { value: "high", label: "High Risk" },
                  { value: "normal", label: "Low Risk" },
                  { value: "unscored", label: "Not Scored" },
                ].map(({ value, label }) =>
                  riskFilter === value ? (
                    <span className="sd-filter-chip" key={value}>
                      <button type="button" aria-label={`Clear ${label} risk filter`} onClick={() => setRiskFilter("all")}>
                        {label}
                      </button>
                    </span>
                  ) : (
                    <button type="button" className="sd-filter-option" key={value} onClick={() => setRiskFilter(value)}>
                      {label}
                    </button>
                  )
                )}
              </div>
            </div>

            {status === "loading" && <p className="sd-note">Loading...</p>}
            {status === "error" && <p className="sd-note high">Could not load pitchers.</p>}
            {status === "ready" && filteredPitchers.length === 0 && (
              <p className="sd-note">No pitchers found.</p>
            )}

            {status === "ready" && filteredPitchers.length > 0 && (
              <table>
                <thead>
                  <tr>
                    <th>Pitcher</th>
                    <th>Team</th>
                    <th>Risk score</th>
                    <th>Last game</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredPitchers.map((p) => (
                    <tr key={p.id}>
                      <td>
                        <Link to={`/pitchers/${p.id}`}>{displayName(p)}</Link>
                        <span className="username">{p.username}</span>
                      </td>
                      <td>{p.team_name ?? "-"}</td>
                      <RiskCell pitcher={p} />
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

