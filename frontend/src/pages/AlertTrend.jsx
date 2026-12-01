import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import NavBar from "../components/NavBar";
import api from "../api/client";

const MAX_POINTS = 10;

const css = `
.at { --navy:#0b1730; --blue:#2447c4; --red:#d93a3a;
  --ink:#0b1730; --muted:#5b6578; --line:#e3e6ec; --bg:#f6f7f9;
  font-family: Inter, system-ui, sans-serif; color: var(--ink); background: var(--bg);
  min-height: 100vh; text-align: left; width: 100%; }
.at * { box-sizing: border-box; }
.at h1 { color: var(--ink); margin: 0; line-height: 1.1; }
.at .display { font-family: "Barlow Condensed", "Oswald", Impact, sans-serif; text-transform: uppercase; letter-spacing: .01em; font-weight: 600; }
.at .mono { font-family: "JetBrains Mono", "IBM Plex Mono", ui-monospace, monospace; }

.at-main { max-width: 1272px; margin: 0 auto; padding: 32px 58px 64px; }
@media (max-width: 960px) { .at-main { padding: 24px 20px 48px; } }
.at-back { display: inline-block; margin-bottom: 20px; font-size: 13px; font-weight: 500; color: var(--blue); text-decoration: none; }
.at-back:hover { text-decoration: underline; }
.at-eyebrow { display: flex; align-items: center; gap: 12px; font-size: 11px; letter-spacing: .18em; font-weight: 600; color: var(--muted); margin-bottom: 24px; }
.at-eyebrow::before { content: ""; width: 20px; height: 2px; background: var(--red); }

.at-card { background: #fff; border: 1px solid var(--line); border-radius: 12px; overflow: hidden; }
.at-card-head { display: flex; justify-content: space-between; align-items: center; gap: 16px; padding: 22px 26px; border-bottom: 1px solid var(--line); }
.at-card-head h1 { font-size: 28px; }
.at-sub { font-size: 13px; color: var(--muted); margin-top: 6px; }
.at-badge { display: inline-flex; align-items: center; gap: 6px; font-size: 10px; letter-spacing: .1em; font-weight: 600; padding: 6px 12px; border-radius: 999px; background: #fdeeee; color: var(--red); white-space: nowrap; }
.at-badge::before { content: ""; width: 5px; height: 5px; border-radius: 50%; background: var(--red); }

.at-table { width: 100%; border-collapse: collapse; }
.at-table th { text-align: left; font-size: 11px; letter-spacing: .12em; text-transform: uppercase; color: var(--muted); font-weight: 600; padding: 12px 26px; border-bottom: 1px solid var(--line); }
.at-table td { padding: 14px 26px; border-bottom: 1px solid var(--line); font-size: 14px; }
.at-table tr:last-child td { border-bottom: 0; }
.at-table tr.trigger td { background: #fdeeee; }
.at-table tr.trigger td:first-child { box-shadow: inset 3px 0 0 var(--red); }
.at-score { display: flex; align-items: center; gap: 12px; }
.at-bar { flex: 1; max-width: 220px; height: 8px; background: #f1f3f7; border-radius: 999px; overflow: hidden; }
.at-bar span { display: block; height: 100%; background: var(--blue); border-radius: 999px; }
.at-table tr.trigger .at-bar span { background: var(--red); }
.at-note { padding: 18px 26px; font-size: 13px; color: var(--muted); }
.at-error { color: var(--red); }
`;

export default function AlertTrend() {
  const { alertId } = useParams();
  const [highRisk, setHighRisk] = useState(null);
  const [rows, setRows] = useState([]);
  const [status, setStatus] = useState("loading");

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const { data: alertData } = await api.get(`/high-risk-alerts/${alertId}/`);
        const { data: outings } = await api.get("/outings/", {
          params: { pitcher: alertData.pitcher },
        });
        if (cancelled) return;
        const scored = outings
          .filter((o) => o.risk_assessment && o.date <= alertData.outing_date)
          .sort((a, b) => a.date.localeCompare(b.date))
          .slice(-MAX_POINTS);
        setHighRisk(alertData);
        setRows(scored);
        setStatus("ready");
      } catch {
        if (!cancelled) setStatus("error");
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [alertId]);

  return (
    <>
      <NavBar active="dashboard" />
      <div className="at">
        <style>{css}</style>
        <main className="at-main">
          <Link to="/dashboard" className="at-back">&larr; Back to dashboard</Link>
          <div className="at-eyebrow">RISK TREND</div>

          <div className="at-card">
            {status === "loading" && <p className="at-note">Loading...</p>}

            {status === "error" && (
              <p className="at-note at-error">Could not load this alert.</p>
            )}

            {status === "ready" && (
              <>
                <div className="at-card-head">
                  <div>
                    <h1 className="display">{highRisk.pitcher_username}</h1>
                    <div className="at-sub">
                      Last {rows.length} scored game outings up to {highRisk.outing_date}
                    </div>
                  </div>
                  <span className="at-badge mono">
                    ALERT SCORE {Number(highRisk.risk_score).toFixed(2)}
                  </span>
                </div>

                {rows.length === 0 ? (
                  <p className="at-note">No scored outings for this pitcher yet.</p>
                ) : (
                  <table className="at-table">
                    <thead>
                      <tr>
                        <th>Date</th>
                        <th>Risk score</th>
                        <th>Pitches</th>
                        <th>Avg velocity</th>
                        <th>Rest days</th>
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map((o) => {
                        const score = Number(o.risk_assessment.probability);
                        return (
                          <tr key={o.id} className={o.id === highRisk.outing ? "trigger" : ""}>
                            <td className="mono">{o.date}</td>
                            <td>
                              <div className="at-score">
                                <span className="mono">{score.toFixed(2)}</span>
                                <div className="at-bar"><span style={{ width: `${Math.min(score, 1) * 100}%` }} /></div>
                              </div>
                            </td>
                            <td className="mono">{o.pitch_count}</td>
                            <td className="mono">{Number(o.avg_velocity).toFixed(1)} mph</td>
                            <td className="mono">{o.rest_days}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                )}
              </>
            )}
          </div>
        </main>
      </div>
    </>
  );
}
