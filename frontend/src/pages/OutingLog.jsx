import { useState, useEffect } from "react";
import NavBar from "../components/NavBar";
import api from "../api/client";
import { useSearchParams } from "react-router-dom";

const SESSION_TYPES = ["Bullpen", "Game", "Scrimmage", "Live BP", "Long toss", "Training"];

const css = `
.ol { --navy:#0b1730; --blue:#2447c4; --blue-soft:#eef2ff; --red:#d93a3a; --green:#1f6b45;
  --ink:#0b1730; --muted:#5b6578; --line:#e3e6ec; --bg:#f6f7f9;
  font-family: Inter, system-ui, sans-serif; color: var(--ink); background: var(--bg); min-height: 100vh; }
.ol * { box-sizing: border-box; }
.ol { text-align: left; width: 100%; }
.ol h1, .ol h2 { color: var(--ink); margin: 0; line-height: 1.1; }
.ol button, .ol input, .ol textarea, .ol select { font-family: inherit; }
.ol .display { font-family: "Barlow Condensed", "Oswald", Impact, sans-serif; text-transform: uppercase; letter-spacing: .01em; font-weight: 600; }
.ol .mono { font-family: "JetBrains Mono", "IBM Plex Mono", ui-monospace, monospace; }

.ol-nav { background: var(--navy); height: 78px; display: flex; align-items: center; justify-content: space-between; padding: 0 55px; }
.ol-nav-links { display: flex; gap: 32px; height: 100%; }
.ol-nav-link { background: none; border: 0; color: #aab3c5; font: 500 14px Inter, sans-serif; cursor: pointer; height: 100%; position: relative; padding: 0; }
.ol-nav-link.active { color: #fff; }
.ol-nav-link.active::after { content: ""; position: absolute; left: 0; right: 0; bottom: 0; height: 3px; background: var(--red); }
.ol-nav-right { display: flex; align-items: center; gap: 20px; color: #fff; }
.ol-bell { background: none; border: 0; color: #cfd6e4; cursor: pointer; display: grid; place-items: center; }
.ol-divider { width: 1px; height: 28px; background: rgba(255,255,255,.18); }
.ol-user { display: flex; align-items: center; gap: 12px; font-size: 14px; font-weight: 500; }
.ol-avatar { width: 34px; height: 34px; border-radius: 50%; background: #26365a; display: grid; place-items: center; font-size: 12px; font-weight: 600; }

.ol-main { max-width: 1272px; margin: 0 auto; padding: 32px 55px 64px; }
.ol-eyebrow-row { display: flex; justify-content: space-between; align-items: center; margin-bottom: 24px; }
.ol-eyebrow { display: flex; align-items: center; gap: 12px; font-size: 11px; letter-spacing: .18em; font-weight: 600; color: var(--muted); }
.ol-eyebrow::before { content: ""; width: 20px; height: 2px; background: var(--red); }
.ol-season { display: flex; align-items: center; gap: 8px; font-size: 12px; font-weight: 500; color: var(--muted); }
.ol-season::before { content: ""; width: 6px; height: 6px; border-radius: 50%; background: var(--red); }

.ol-grid { display: grid; grid-template-columns: minmax(0, 1fr) 340px; gap: 24px; align-items: start; }
@media (max-width: 960px) { .ol-grid { grid-template-columns: 1fr; } .ol-nav { padding: 0 20px; } .ol-main { padding: 24px 20px 48px; } }

.ol-card { background: #fff; border: 1px solid var(--line); border-radius: 12px; }
.ol-card-head { display: flex; justify-content: space-between; align-items: center; padding: 22px 26px; border-bottom: 1px solid var(--line); }
.ol .ol-card-head h1 { margin: 0; font-size: 28px; text-transform: none; }
.ol-badge { display: inline-flex; align-items: center; gap: 6px; font-size: 10px; letter-spacing: .1em; font-weight: 600; padding: 6px 12px; border-radius: 999px; background: #f1f3f7; color: var(--muted); }
.ol-badge::before { content: ""; width: 5px; height: 5px; border-radius: 50%; background: #9aa3b5; }
.ol-badge.saved { background: #e6f4ec; color: var(--green); }
.ol-badge.saved::before { background: var(--green); }

.ol-section { padding: 26px 26px 22px; border-bottom: 1px solid var(--line); }
.ol-step { font-size: 11px; color: var(--blue); margin-bottom: 14px; display: block; }
.ol-label { font-size: 13px; font-weight: 600; margin-bottom: 10px; display: block; }
.ol-prompt { font-size: 13px; color: var(--muted); margin: 0 0 14px; }
.ol-row3 { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 20px 16px; }
@media (max-width: 720px) { .ol-row3 { grid-template-columns: 1fr; } }
.ol-help { font-size: 11px; color: var(--muted); margin-top: 10px; }

.ol-field { position: relative; }
.ol-field input, .ol-field select { width: 100%; height: 42px; border: 1px solid var(--line); border-radius: 8px; padding: 0 14px; font: 14px Inter, sans-serif; color: var(--ink); background: #fff; appearance: none; }
.ol-field select { padding-right: 38px; cursor: pointer; }
.ol-field input:disabled, .ol-field select:disabled { background: #f6f7f9; cursor: not-allowed; color: #9aa3b5; }
.ol-field .chev { position: absolute; right: 14px; top: 50%; transform: translateY(-50%); color: var(--ink); pointer-events: none; }
.ol-field input:focus, .ol-field select:focus, .ol-notes textarea:focus, .ol-metric input:focus { outline: 2px solid rgba(36,71,196,.35); border-color: var(--blue); }

.ol-metric { position: relative; }
.ol-metric input { width: 100%; height: 57px; border: 1px solid var(--line); border-radius: 8px; padding: 0 70px 0 16px; font: 14px Inter, sans-serif; color: var(--ink); background: #fff; }
.ol-metric .unit { position: absolute; right: 16px; top: 50%; transform: translateY(-50%); font-size: 10px; letter-spacing: .08em; color: var(--muted); pointer-events: none; }
.ol-metric.invalid input { border-color: var(--red); }
.ol-metric input:disabled,
.ol-notes textarea:disabled {
  background: #f6f7f9;
  color: #9aa3b5;
  cursor: not-allowed;
}

.ol-options { display: grid; grid-template-columns: repeat(5, 1fr); gap: 8px; }
@media (max-width: 720px) { .ol-options { grid-template-columns: repeat(2, 1fr); } }
.ol-option { position: relative; text-align: left; border: 1px solid var(--line); border-radius: 8px; background: #fff; padding: 12px 14px 14px; cursor: pointer; min-height: 80px; font-family: inherit; color: var(--ink); }
.ol-option:hover { border-color: #b8c2d9; }
.ol-option.selected { border: 2px solid var(--blue); background: var(--blue-soft); padding: 11px 13px 13px; }
.ol-option .range { font-size: 11px; color: var(--muted); display: block; margin-bottom: 8px; }
.ol-option.selected .range, .ol-option.selected .name { color: var(--blue); }
.ol-option .name { font-size: 14px; font-weight: 600; display: block; }
.ol-option .hint { font-size: 11px; color: var(--muted); display: block; margin-top: 4px; }
.ol-radio { position: absolute; top: 10px; right: 10px; width: 14px; height: 14px; border-radius: 50%; border: 1px solid #c4cad8; background: #fff; }
.ol-option.selected .ol-radio { border: 4px solid var(--blue); }
.ol-note { display: flex; align-items: center; gap: 8px; font-size: 12px; color: var(--muted); margin: 14px 0 0; }
.ol-note svg { flex: none; }

.ol-notes-title { display: flex; align-items: baseline; gap: 12px; margin-bottom: 14px; }
.ol-notes-title .t { font-size: 16px; font-weight: 600; }
.ol-notes-title .opt { font-size: 12px; color: var(--muted); }
.ol-notes { position: relative; }
.ol-notes textarea { width: 100%; height: 68px; resize: vertical; border: 1px solid var(--line); border-radius: 8px; padding: 12px 14px 24px; font: 14px Inter, sans-serif; color: var(--ink); }
.ol-count { position: absolute; right: 14px; top: 12px; font-size: 10px; color: #9aa3b5; pointer-events: none; }

.ol-foot { padding: 18px 26px 26px; background: #fafbfc; border-radius: 0 0 12px 12px; }
.ol-save { display: inline-flex; align-items: center; gap: 10px; background: var(--blue); color: #fff; border: 0; border-radius: 8px; height: 44px; padding: 0 26px; font: 600 14px Inter, sans-serif; cursor: pointer; }
.ol-save:hover { background: #1b3aa6; }
.ol-save:disabled { background: #9fb0e0; cursor: not-allowed; }

.ol-side { display: flex; flex-direction: column; gap: 16px; }
.ol-side-card { padding: 22px 20px; }
.ol-side-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 14px; }
.ol-side-head h2 { margin: 0; font-size: 20px; }
.ol-link { color: var(--blue); font-size: 12px; font-weight: 600; text-decoration: none; display: inline-flex; align-items: center; gap: 4px; }
.ol-meta { font-size: 12px; color: var(--muted); margin-bottom: 20px; }
.ol-stats { display: grid; grid-template-columns: 1fr 1fr 1fr; padding-bottom: 18px; border-bottom: 1px solid var(--line); }
.ol-stat .v { font-size: 26px; font-weight: 500; }
.ol-stat .k { font-size: 9px; letter-spacing: .1em; color: var(--muted); margin-top: 6px; }
.ol-sore { display: flex; justify-content: space-between; font-size: 11px; margin-top: 16px; color: var(--muted); }
.ol-sore b { color: var(--green); font-weight: 600; }

.ol-empty { font-size: 13px; color: var(--muted); line-height: 1.5; margin: 0; }
.ol-field input::placeholder { color: #9aa3b5; }
.ol-metric input::placeholder { color: #c4cad8; }
.ol-field select:invalid { color: #9aa3b5; }
.ol-total { display: flex; align-items: baseline; gap: 10px; margin-bottom: 18px; }
.ol-total .n { font-size: 32px; font-weight: 500; }
.ol-total .u { font-size: 11px; color: var(--muted); }
.ol-bars { display: grid; grid-template-columns: repeat(7, 1fr); align-items: end; height: 84px; gap: 6px; }
.ol-bar-col { display: flex; flex-direction: column; align-items: center; justify-content: flex-end; height: 100%; }
.ol-bar { width: 22px; border-radius: 3px; background: #aebfe6; }
.ol-bar.today { background: var(--blue); }
.ol-bar.zero { height: 2px !important; background: #e3e6ec; }
.ol-days { display: grid; grid-template-columns: repeat(7, 1fr); margin-top: 8px; text-align: center; font-size: 9px; color: var(--muted); }
.ol-days .today { color: var(--ink); font-weight: 700; }
.ol-legend { display: flex; align-items: center; gap: 8px; margin-top: 18px; font-size: 10px; color: var(--muted); }
.ol-legend::before { content: ""; width: 6px; height: 6px; border-radius: 50%; background: var(--blue); }
`;

const Icon = {
  bell: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
      <path d="M10.3 21a1.9 1.9 0 0 0 3.4 0" />
    </svg>
  ),
  chevron: (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="m6 9 6 6 6-6" />
    </svg>
  ),
  info: (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v5M12 8h.01" />
    </svg>
  ),
  check: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
      <path d="m5 12 5 5 9-10" />
    </svg>
  ),
  arrow: (
    <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
      <path d="M7 17 17 7M8 7h9v9" />
    </svg>
  ),
  chart: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#5b6578" strokeWidth="2" strokeLinecap="round">
      <path d="M6 20v-6M12 20V6M18 20v-10" />
    </svg>
  ),
};

const DAY_LETTERS = ["S", "M", "T", "W", "T", "F", "S"];

const pad = (n) => String(n).padStart(2, "0");
const toKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parseKey = (key) => {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d);
};

// Last 7 calendar days ending on the reference date
function lastSevenDays(outings, referenceDate = new Date()) {
  const now = new Date(referenceDate);
  const days = [];

  for (let i = 6; i >= 0; i--) {
    const d = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() - i
    );

    const key = toKey(d);

    const pitches = outings
      .filter((o) => o.date === key)
      .reduce(
        (sum, o) => sum + (Number(o.pitch_count ?? o.pitches) || 0),
        0
      );

    days.push({
      label: DAY_LETTERS[d.getDay()],
      pitches,
      today: i === 0,
    });
  }

  return days;
}

const formatDate = (key) => parseKey(key).toLocaleDateString("en-US", { month: "short", day: "numeric" });

function daysAgo(key) {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diff = Math.round((today - parseKey(key)) / 86400000);
  if (diff <= 0) return "today";
  if (diff === 1) return "yesterday";
  return `${diff} days ago`;
}

// Innings use baseball notation: .1 = 1 out, .2 = 2 outs (e.g. 4.2)
const isValidInnings = (v) => v === "" || /^\d{1,2}(\.[0-2])?$/.test(v);

// outings: list of previously logged outings, e.g.
// { date: "2026-10-30", type: "Bullpen", pitches: 35, ip: "1.0", topMph: 87}
export default function OutingLog() {
  const [searchParams] = useSearchParams();
  const selectedOutingId = searchParams.get("outingId");
  const [pitchers, setPitchers] = useState([]);
  const [outings, setOutings] = useState([]);
  const [date, setDate] = useState("");
  const [sessionType, setSessionType] = useState("");
  const showGameFields =
  sessionType === "Game" || sessionType === "Scrimmage";
  const [opponent, setOpponent] = useState("");
  const [pitches, setPitches] = useState("");
  const [innings, setInnings] = useState("");
  const [velocity, setVelocity] = useState("");
  const [fastballVelocity, setFastballVelocity] = useState("");
  const [restDays, setRestDays] = useState("");
  const [notes, setNotes] = useState("");
  const [saved, setSaved] = useState(false);
  const [editing, setEditing] = useState(true);
  const [outingId, setOutingId] = useState(null);
  const [pitcherId, setPitcherId] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Load pitchers
  useEffect(() => {
    const fetchPitchers = async () => {
      try {
        const response = await api.get("/staff/pitchers/");
        setPitchers(response.data);
      } catch (err) {
        console.error("Unable to load pitchers:", err);
        setError("Unable to load pitchers. Please try again.");
      }
    };

    void fetchPitchers();
  }, []);

  // Load saved outings for the sidebar
  useEffect(() => {
    const fetchOutings = async () => {
      try {
        const response = await api.get("/outings/");
        const data = response.data;

        setOutings(
          Array.isArray(data) ? data : data.results ?? []
        );
      } catch (err) {
        console.error("Unable to load outing history:", err);
      }
    };

    void fetchOutings();
  }, []);


  // Load an existing outing when editing from Session History
  useEffect(() => {
    if (!selectedOutingId) return;

    const fetchOuting = async () => {
      setLoading(true);
      setError("");

      try {
        const response = await api.get(`/outings/${selectedOutingId}/`);
        const outing = response.data;

        setOutingId(outing.id);
        setPitcherId(String(outing.pitcher));
        setDate(outing.date || "");

        const type = outing.outing_type || "";
        const typeMap = {
          live_bp: "Live BP",
          long_toss: "Long toss",
        };

        setSessionType(
          typeMap[type] || type.charAt(0).toUpperCase() + type.slice(1)
        );

        setOpponent(outing.opponent || "");
        setPitches(outing.pitch_count != null ? String(outing.pitch_count) : "");
        setInnings(outing.innings != null ? String(outing.innings) : "");
        setVelocity(outing.avg_velocity != null ? String(outing.avg_velocity) : "");
        setFastballVelocity(
          outing.avg_fastball_velo != null
            ? String(outing.avg_fastball_velo)
            : ""
        );
        setRestDays(outing.rest_days != null ? String(outing.rest_days) : "");
        setNotes(outing.notes || "");

        setSaved(true);
        setEditing(true);
      } catch (err) {
        console.error("Unable to load outing:", err);
        setError("Unable to load this outing. Please try again.");
      } finally {
        setLoading(false);
      }
    };

    void fetchOuting();
  }, [selectedOutingId]);

  const touch = (setter) => (v) => {
    setter(v);
  };
  const digits = (setter) => (e) => touch(setter)(e.target.value.replace(/\D/g, ""));

  const inningsValid = isValidInnings(innings);
  const pitchesValid = /^\d+$/.test(pitches) && Number(pitches) >= 1;
  const velocityValid = velocity !== "";
  const fastballVelocityValid = fastballVelocity !== "";
  const restDaysValid =
    /^\d+$/.test(restDays) && Number(restDays) >= 0;

  const canSave = Boolean(
    pitcherId &&
    date &&
    sessionType &&
    pitchesValid &&
    velocityValid &&
      fastballVelocityValid &&
    restDaysValid &&
    (!showGameFields || inningsValid)
  );
  // Include the outing being entered in the 7-day view once it has a date and pitch count

  const week = lastSevenDays(outings, new Date());
  const weekTotal = week.reduce((sum, d) => sum + d.pitches, 0);
  const maxPitches = Math.max(...week.map((d) => d.pitches), 1);
  const lastOuting = [...outings].sort(
  (a, b) => b.date.localeCompare(a.date)
  )[0] ?? null;

  const handleSave = async () => {
    if (!canSave || loading) return;

    setLoading(true);
    setError("");

    const payload = {
      pitcher: Number(pitcherId),
      outing_type: sessionType.toLowerCase().replace(/ /g, "_"),
      date,
      opponent: opponent.trim(),
      innings: showGameFields ? Number(innings) : null,
      pitch_count: Number(pitches),
      avg_velocity: Number(velocity),
      avg_fastball_velo: Number(fastballVelocity),
      rest_days: Number(restDays),
      notes: notes.trim(),
    };

    try {
      let response;

      if (outingId) {
        // Update the existing outing
        response = await api.patch(`/outings/${outingId}/`, payload);
      } else {
        // Create a new outing
        response = await api.post("/outings/", payload);
        setOutingId(response.data.id);
      }

      console.log("Outing saved:", response.data);

      setSaved(true);
      setEditing(false);

    } catch (err) {
      const data = err.response?.data;

      if (data?.detail) {
        setError(data.detail);
      } else if (data) {
        setError(
          Object.entries(data)
            .map(([field, messages]) =>
              `${field}: ${
                Array.isArray(messages)
                  ? messages.join(", ")
                  : messages
              }`
            )
            .join(" | ")
        );
      } else {
        setError("Unable to save outing. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };



  return (
    <div className="ol">
      <style>{css}</style>

      <NavBar active="outing-log" />

      <main className="ol-main">
        <div className="ol-eyebrow-row">
          <span className="ol-eyebrow mono">OUTING LOG</span>
          <span className="ol-season">2026 FALL SEASON</span>
        </div>

        <div className="ol-grid">
          <section className="ol-card">
            <div className="ol-card-head">
              <h1 className="display">Outing Log</h1>
              <span className={`ol-badge${saved ? " saved" : ""}`}>{saved ? "SAVED" : "UNSAVED"}</span>
            </div>

            <div className="ol-section">
              <span className="ol-step mono">01</span>
              <div style={{maxWidth: 387}}>
                <label className="ol-label" htmlFor="pitcher">Pitcher</label>
                <div className="ol-field">
                  <select
                      id="pitcher"
                      required
                      value={pitcherId}
                      onChange={(e) => touch(setPitcherId)(e.target.value)}
                      disabled={!editing || pitchers.length === 0}
                  >
                    <option value="" disabled>
                      {pitchers.length === 0 ? "No pitchers available yet" : "Select pitcher"}
                    </option>
                    {pitchers.map((p) => (
                        <option key={p.id} value={p.id}>{p.name}</option>
                    ))}
                  </select>
                  <span className="chev">{Icon.chevron}</span>
                </div>
              </div>
            </div>

            <div className="ol-section">
              <span className="ol-step mono">02</span>
              <div className="ol-row3">
                <div>
                  <label className="ol-label" htmlFor="session-date">
                    Session date
                  </label>
                  <div className="ol-field">
                    <input
                      id="session-date"
                      type="date"
                      value={date}
                      onChange={(e) => touch(setDate)(e.target.value)}
                      disabled={!editing}
                    />
                  </div>
                </div>

                <div>
                  <label className="ol-label" htmlFor="session-type">
                    Session type
                  </label>
                  <div className="ol-field">
                    <select
                      id="session-type"
                      required
                      value={sessionType}
                      onChange={(e) => touch(setSessionType)(e.target.value)}
                      disabled={!editing}
                    >
                      <option value="" disabled>Select session type</option>
                      {SESSION_TYPES.map((t) => (
                        <option key={t}>{t}</option>
                      ))}
                    </select>
                    <span className="chev">{Icon.chevron}</span>
                  </div>
                </div>

                {showGameFields && (
                  <div>
                    <label className="ol-label" htmlFor="opponent">
                      Team / opponent
                    </label>
                    <div className="ol-field">
                      <input
                        id="opponent"
                        type="text"
                        placeholder="e.g. vs. Westside Hawks"
                        value={opponent}
                        onChange={(e) => touch(setOpponent)(e.target.value)}
                        disabled={!editing}
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>


            <div className="ol-section">
              <span className="ol-step mono">03</span>
              <div className="ol-row3">
                <div>
                  <label className="ol-label" htmlFor="total-pitches">Total pitches</label>
                  <div className={`ol-metric${pitches !== "" && !pitchesValid ? " invalid" : ""}`}>
                    <input
                        id="total-pitches"
                        inputMode="numeric"
                        placeholder="0"
                        value={pitches}
                        onChange={digits(setPitches)}
                        aria-invalid={pitches !== "" && !pitchesValid}
                        disabled={!editing}
                    />
                    <span className="unit mono">PITCHES</span>
                  </div>

                  {pitches !== "" && !pitchesValid ? (
                      <div className="ol-help" style={{color: "var(--red)"}}>
                        Pitch count must be at least 1.
                      </div>
                  ) : (
                      <div className="ol-help">Game pitches, excluding warm-ups</div>
                  )}
                </div>
                {showGameFields && (

                    <div>
                      <label className="ol-label" htmlFor="innings">Innings pitched</label>
                      <div className={`ol-metric${inningsValid ? "" : " invalid"}`}>
                        <input
                            id="innings"
                            inputMode="decimal"
                            placeholder="0.0"
                            value={innings}
                            onChange={(e) => touch(setInnings)(e.target.value.replace(/[^\d.]/g, ""))}
                            aria-invalid={!inningsValid}
                            disabled={!editing}
                        />
                        <span className="unit mono">IP</span>
                      </div>
                      <div
                          className="ol-help"
                          style={{color: inningsValid ? "var(--muted)" : "var(--red)"}}
                      >
                        {inningsValid
                            ? ".1 = 1 out · .2 = 2 outs"
                            : "Enter whole innings, .1, or .2 (e.g. 4, 4.1, 4.2)."}
                      </div>
                    </div>
                )}
                <div>
                  <label className="ol-label" htmlFor="velocity">Average velocity</label>
                  <div className="ol-metric">
                    <input
                        id="velocity"
                        inputMode="numeric"
                        placeholder="0"
                        value={velocity}
                        onChange={digits(setVelocity)}
                        disabled={!editing}
                    />
                    <span className="unit mono">MPH</span>
                  </div>
                  <div className="ol-help">Average pitch velocity from this session</div>
                </div>

                <div>
                <label className="ol-label" htmlFor="fastball-velocity">
                    Average fastball velocity
                  </label>
                  <div className="ol-metric">
                    <input
                        id="fastball-velocity"
                        inputMode="numeric"
                        placeholder="0"
                        value={fastballVelocity}
                        onChange={digits(setFastballVelocity)}
                        disabled={!editing}
                    />
                    <span className="unit mono">MPH</span>
                  </div>
                  <div className="ol-help">
                    Average velocity of fastballs thrown during this session
                  </div>
                </div>
              </div>
            </div>

            <div className="ol-section">
              <span className="ol-step mono">04</span>

              <div>
                <label className="ol-label" htmlFor="rest-days">
                  Rest days
                </label>

                <div className="ol-metric" style={{maxWidth: "220px"}}>
                  <input
                      id="rest-days"
                      type="number"
                      min="0"
                      step="1"
                      placeholder="Enter days"
                      value={restDays}
                      onChange={(e) => touch(setRestDays)(e.target.value)}
                      disabled={!editing}
                  />
                  <span className="unit mono">DAYS</span>
                </div>

                <div
                    className="ol-help"
                    style={{color: restDays !== "" && !restDaysValid ? "var(--red)" : "var(--muted)"}}
                >
                  {restDays !== "" && !restDaysValid
                      ? "Rest days must be a nonnegative whole number."
                      : "Days since the previous outing"}
                </div>
              </div>
            </div>

            <div className="ol-section" style={{borderBottom: 0}}>
              <div className="ol-notes-title">
                <span className="ol-step mono" style={{margin: 0}}>05</span>
                <span className="t">Anything else to note?</span>
                <span className="opt">Optional</span>
              </div>
              <div className="ol-notes">
                <textarea
                    value={notes}
                    maxLength={500}
                    onChange={(e) => touch(setNotes)(e.target.value)}
                    aria-label="Additional notes"
                    disabled={!editing}
                />
                <span className="ol-count mono">{notes.length} / 500</span>
              </div>
            </div>

            <div className="ol-foot">
              {!editing ? (
                <button
                  className="ol-save"
                  onClick={() => setEditing(true)}
                >
                  Edit outing
                </button>
              ) : (
                <button
                  className="ol-save"
                  onClick={handleSave}
                  disabled={!canSave || loading}
                >
                  {Icon.check}
                  {" "}
                  {loading
                    ? "Saving..."
                    : outingId
                      ? "Save Changes"
                      : "Save outing"}
                </button>
              )}
              {error && <div className="ol-help" style={{ color: "var(--red)" }}>{error}</div>}
              {!canSave && (
                <div className="ol-help" style={{ marginTop: 12 }}>
                  Complete all required fields and correct any invalid values before saving.
                </div>
              )}
            </div>
          </section>

          <aside className="ol-side">
            <div className="ol-card ol-side-card">
              <div className="ol-side-head">
                <h2 className="display">Last Outing</h2>
                {lastOuting && <a className="ol-link" href="#history">History {Icon.arrow}</a>}
              </div>
              {lastOuting ? (
                  <>
                    <div className="ol-meta">
                      {formatDate(lastOuting.date)} · {lastOuting.outing_type || lastOuting.type} · {daysAgo(lastOuting.date)}
                    </div>
                    <div className="ol-stats">
                    <div className="ol-stat"><div className="v mono">{lastOuting.pitch_count ?? lastOuting.pitches ?? "-"}</div><div className="k mono">PITCHES</div></div>
                    <div className="ol-stat"><div className="v mono">{lastOuting.innings ?? lastOuting.ip ?? "-"}</div><div className="k mono">IP</div></div>
                    <div className="ol-stat"><div className="v mono">{lastOuting.avg_velocity ?? "-"}</div><div className="k mono">AVG MPH</div></div>
                  </div>
                </>
              ) : (
                <p className="ol-empty">No outings logged yet.</p>
              )}
            </div>



            <div className="ol-card ol-side-card">
              <div className="ol-side-head">
                <h2 className="display">Your Last 7 Days</h2>
                {Icon.chart}
              </div>
              {weekTotal > 0 ? (
                <>
                  <div className="ol-total">
                    <span className="n mono">{weekTotal}</span>
                    <span className="u">pitches in the last 7 days</span>
                  </div>
                  <div className="ol-bars">
                    {week.map((d, i) => (
                      <div className="ol-bar-col" key={i}>
                        <div
                          className={`ol-bar${d.today ? " today" : ""}${d.pitches === 0 ? " zero" : ""}`}
                          style={{ height: `${(d.pitches / maxPitches) * 100}%`, maxHeight: 52 }}
                        />
                      </div>
                    ))}
                  </div>
                  <div className="ol-days mono">
                    {week.map((d, i) => (
                      <span key={i} className={d.today ? "today" : ""}>{d.label}</span>
                    ))}
                  </div>
                </>
              ) : (
                <p className="ol-empty">No pitches logged in the last 7 days.</p>
              )}
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}