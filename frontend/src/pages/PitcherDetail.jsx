import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import NavBar from "../components/NavBar";
import api from "../api/client";

const HIGH_RISK = 0.5;

const css = `
.pd { --blue:#2447c4; --red:#d93a3a; --ink:#0b1730; --muted:#5b6578; --line:#e3e6ec; --bg:#f6f7f9;
  font-family: Inter, system-ui, sans-serif; color: var(--ink); background: var(--bg);
  min-height: 100vh; text-align: left; width: 100%; }
.pd * { box-sizing: border-box; }
.pd h1 { color: var(--ink); margin: 0; font-size: 28px; line-height: 1.1; }
.pd .display { font-family: "Barlow Condensed", "Oswald", Impact, sans-serif; text-transform: uppercase; letter-spacing: .01em; font-weight: 600; }
.pd .mono { font-family: "JetBrains Mono", "IBM Plex Mono", ui-monospace, monospace; }

.pd-main { max-width: 1272px; margin: 0 auto; padding: 32px 58px 64px; }
@media (max-width: 960px) { .pd-main { padding: 24px 20px 48px; } }
.pd-back { display: inline-block; margin-bottom: 20px; font-size: 13px; font-weight: 500; color: var(--blue); text-decoration: none; }
.pd-back:hover { text-decoration: underline; }

.pd-card { background: #fff; border: 1px solid var(--line); border-radius: 12px; overflow: hidden; }
.pd-head { display: flex; justify-content: space-between; align-items: flex-end; gap: 16px; padding: 22px 26px; border-bottom: 1px solid var(--line); }
.pd-sub { font-size: 13px; color: var(--muted); margin-top: 6px; }
.pd-current { text-align: right; font-size: 12px; color: var(--muted); }
.pd-current b { display: block; font-size: 22px; color: var(--ink); }
.pd-current b.high { color: var(--red); }

.pd-chart { padding: 20px 26px 16px; }
.pd-chart svg { width: 100%; height: auto; display: block; }
.pd-chart .axis { stroke: var(--line); }
.pd-chart .threshold { stroke: var(--red); stroke-dasharray: 4 4; }
.pd-chart .line { fill: none; stroke: var(--blue); stroke-width: 2; }
.pd-chart .dot { fill: var(--blue); }
.pd-chart .dot.high { fill: var(--red); }
.pd-chart text { font-size: 11px; fill: var(--muted); font-family: "JetBrains Mono", ui-monospace, monospace; }
.pd-chart p { margin: 8px 0 0; font-size: 12px; color: var(--muted); }

.pd-note { padding: 18px 26px; font-size: 13px; color: var(--muted); margin: 0; }
.pd-error { color: var(--red); }
`;

const WIDTH = 720;
const HEIGHT = 260;
const PAD = { top: 16, right: 16, bottom: 36, left: 44 };

function RiskTrendChart({ points }) {
  const innerW = WIDTH - PAD.left - PAD.right;
  const innerH = HEIGHT - PAD.top - PAD.bottom;
  const x = (i) =>
    PAD.left + (points.length === 1 ? innerW / 2 : (i / (points.length - 1)) * innerW);
  const y = (score) => PAD.top + (1 - Math.min(Math.max(score, 0), 1)) * innerH;
  const path = points.map((p, i) => `${i === 0 ? "M" : "L"}${x(i)},${y(p.score)}`).join(" ");
  const labelEvery = Math.max(1, Math.ceil(points.length / 6));

  return (
    <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} role="img" aria-label="Risk score over time">
      {[0, 0.25, 0.5, 0.75, 1].map((tick) => (
        <g key={tick}>
          <line className="axis" x1={PAD.left} x2={WIDTH - PAD.right} y1={y(tick)} y2={y(tick)} />
          <text x={PAD.left - 8} y={y(tick) + 4} textAnchor="end">{tick.toFixed(2)}</text>
        </g>
      ))}
      <line className="threshold" x1={PAD.left} x2={WIDTH - PAD.right} y1={y(HIGH_RISK)} y2={y(HIGH_RISK)} />
      <path className="line" d={path} />
      {points.map((p, i) => (
        <g key={p.id}>
          <circle className={`dot${p.score >= HIGH_RISK ? " high" : ""}`} cx={x(i)} cy={y(p.score)} r="4">
            <title>{`${p.date}: ${p.score.toFixed(2)}`}</title>
          </circle>
          {i % labelEvery === 0 && (
            <text x={x(i)} y={HEIGHT - 12} textAnchor="middle">{p.date.slice(5)}</text>
          )}
        </g>
      ))}
    </svg>
  );
}

function displayName(pitcher) {
  const full = `${pitcher.first_name} ${pitcher.last_name}`.trim();
  return full || pitcher.username;
}

export default function PitcherDetail() {
  const { pitcherId } = useParams();
  const [pitcher, setPitcher] = useState(null);
  const [points, setPoints] = useState([]);
  const [status, setStatus] = useState("loading");

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      api.get(`/pitchers/${pitcherId}/`),
      api.get("/outings/", { params: { pitcher: pitcherId } }),
    ])
      .then(([pitcherRes, outingsRes]) => {
        if (cancelled) return;
        const scored = outingsRes.data
          .filter((o) => o.risk_assessment)
          .map((o) => ({ id: o.id, date: o.date, score: Number(o.risk_assessment.probability) }))
          .sort((a, b) => a.date.localeCompare(b.date));
        setPitcher(pitcherRes.data);
        setPoints(scored);
        setStatus("ready");
      })
      .catch(() => {
        if (!cancelled) setStatus("error");
      });
    return () => {
      cancelled = true;
    };
  }, [pitcherId]);

  return (
    <>
      <NavBar active="dashboard" />
      <div className="pd">
        <style>{css}</style>
        <main className="pd-main">
          <Link to="/dashboard" className="pd-back">&larr; Back to dashboard</Link>

          {status === "loading" && <p className="pd-note">Loading...</p>}
          {status === "error" && (
            <p className="pd-note pd-error">Could not load this pitcher.</p>
          )}

          {status === "ready" && (
            <div className="pd-card">
              <div className="pd-head">
                <div>
                  <h1 className="display">{displayName(pitcher)}</h1>
                  <div className="pd-sub">
                    #{pitcher.id} {pitcher.username}
                    {pitcher.team_name ? `, ${pitcher.team_name}` : ""}
                  </div>
                </div>
                <div className="pd-current">
                  Current risk
                  <b className={`mono${pitcher.risk_level === "high" ? " high" : ""}`}>
                    {pitcher.risk_level ? Number(pitcher.latest_risk_score).toFixed(2) : "-"}
                  </b>
                </div>
              </div>

              {points.length === 0 ? (
                <p className="pd-note">No scored game outings yet.</p>
              ) : (
                <div className="pd-chart">
                  <RiskTrendChart points={points} />
                  <p>Risk score by game. Dashed line is the {HIGH_RISK.toFixed(2)} alert threshold.</p>
                </div>
              )}
            </div>
          )}
        </main>
      </div>
    </>
  );
}
