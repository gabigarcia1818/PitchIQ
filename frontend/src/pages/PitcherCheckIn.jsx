import { useState } from "react";
import NavBar from "../components/NavBar";
import api from "../api/client";

const LEVELS = [
  { value: "0", label: "None" },
  { value: "1-2", label: "Mild" },
  { value: "3-4", label: "Moderate" },
  { value: "5-6", label: "High" },
  { value: "7-10", label: "Severe" },
];

const SORENESS_HINTS = ["", "A little tight", "Noticeably sore", "Limits movement", "Pain at rest"];
const FATIGUE_HINTS = ["", "A little tired", "More tired than normal", "Exhausted", "Can't get through practice"];

const css = `
.pc { --navy:#0b1730; --blue:#2447c4; --blue-soft:#eef2ff; --red:#d93a3a; --green:#1f6b45;
  --ink:#0b1730; --muted:#5b6578; --line:#e3e6ec; --bg:#f6f7f9;
  font-family: Inter, system-ui, sans-serif; color: var(--ink); background: var(--bg); min-height: 100vh; }
.pc * { box-sizing: border-box; }
.pc { text-align: left; width: 100%; }
.pc h1, .pc h2 { color: var(--ink); margin: 0; line-height: 1.1; }
.pc button, .pc input, .pc textarea, .pc select { font-family: inherit; }
.pc .display { font-family: "Barlow Condensed", "Oswald", Impact, sans-serif; text-transform: uppercase; letter-spacing: .01em; font-weight: 600; }
.pc .mono { font-family: "JetBrains Mono", "IBM Plex Mono", ui-monospace, monospace; }

.pc-nav { background: var(--navy); height: 75px; display: flex; align-items: center; justify-content: space-between; padding: 0 58px; }
.pc-nav-links { display: flex; gap: 32px; height: 100%; }
.pc-nav-link { background: none; border: 0; color: #aab3c5; font: 500 14px Inter, sans-serif; cursor: pointer; height: 100%; position: relative; padding: 0; }
.pc-nav-link.active { color: #fff; }
.pc-nav-link.active::after { content: ""; position: absolute; left: 0; right: 0; bottom: 0; height: 3px; background: var(--red); }
.pc-nav-right { display: flex; align-items: center; gap: 20px; color: #fff; }
.pc-bell { background: none; border: 0; color: #cfd6e4; cursor: pointer; display: grid; place-items: center; }
.pc-divider { width: 1px; height: 28px; background: rgba(255,255,255,.18); }
.pc-user { display: flex; align-items: center; gap: 12px; font-size: 14px; font-weight: 500; }
.pc-avatar { width: 34px; height: 34px; border-radius: 50%; background: #26365a; display: grid; place-items: center; font-size: 12px; font-weight: 600; }

.pc-main { max-width: 1272px; margin: 0 auto; padding: 32px 58px 64px; }
.pc-eyebrow-row { display: flex; justify-content: space-between; align-items: center; margin-bottom: 24px; }
.pc-eyebrow { display: flex; align-items: center; gap: 12px; font-size: 11px; letter-spacing: .18em; font-weight: 600; color: var(--muted); }
.pc-eyebrow::before { content: ""; width: 20px; height: 2px; background: var(--red); }
.pc-season { display: flex; align-items: center; gap: 8px; font-size: 12px; font-weight: 500; color: var(--muted); }
.pc-season::before { content: ""; width: 6px; height: 6px; border-radius: 50%; background: var(--red); }

.pc-grid { display: grid; grid-template-columns: minmax(0, 1fr) 340px; gap: 24px; align-items: start; }
@media (max-width: 960px) { .pc-grid { grid-template-columns: 1fr; } .pc-nav { padding: 0 20px; } .pc-main { padding: 24px 20px 48px; } }

.pc-card { background: #fff; border: 1px solid var(--line); border-radius: 12px; }
.pc-card-head { display: flex; justify-content: space-between; align-items: center; padding: 22px 26px; border-bottom: 1px solid var(--line); }
.pc-card-head h1 { margin: 0; font-size: 28px; }
.pc-badge { display: inline-flex; align-items: center; gap: 6px; font-size: 10px; letter-spacing: .1em; font-weight: 600; padding: 6px 12px; border-radius: 999px; background: #f1f3f7; color: var(--muted); }
.pc-badge::before { content: ""; width: 5px; height: 5px; border-radius: 50%; background: #9aa3b5; }
.pc-badge.saved { background: #e6f4ec; color: var(--green); }
.pc-badge.saved::before { background: var(--green); }

.pc-section { padding: 26px 26px 22px; border-bottom: 1px solid var(--line); }
.pc-section:last-of-type { border-bottom: 0; }
.pc-step { font-size: 11px; color: var(--blue); margin-bottom: 14px; display: block; }
.pc-label { font-size: 13px; font-weight: 600; margin-bottom: 10px; display: block; }
.pc-prompt { font-size: 13px; color: var(--muted); margin: 0 0 14px; }

.pc-date { position: relative; width: 387px; max-width: 100%; }
.pc-date input { width: 100%; height: 42px; border: 1px solid var(--line); border-radius: 8px; padding: 0 14px; font: 14px Inter, sans-serif; color: var(--ink); background: #fff; }
.pc-date input:focus, .pc-notes textarea:focus { outline: 2px solid rgba(36,71,196,.35); border-color: var(--blue); }

.pc-sleep-input { position: relative; width: 387px; max-width: 100%; }
.pc-sleep-input input { width: 100%; height: 42px; border: 1px solid var(--line); border-radius: 8px; padding: 0 56px 0 14px; font: 14px Inter, system-ui, sans-serif; color: var(--ink); background: #fff; }
.pc-sleep-input input::placeholder { color: #9aa3b5; }
.pc-sleep-input input:focus { outline: 2px solid rgba(36,71,196,.35); border-color: var(--blue); }
.pc-sleep-input.invalid input { border-color: var(--red); }
.pc-sleep-input .unit { position: absolute; right: 14px; top: 50%; transform: translateY(-50%); font-size: 11px; letter-spacing: .08em; color: var(--muted); pointer-events: none; }
.pc-help { font-size: 12px; color: var(--muted); margin-top: 12px; }
.pc-help.error { color: var(--red); }
.pc-save:disabled { background: #9fb0e0; cursor: not-allowed; }
.pc-options { display: grid; grid-template-columns: repeat(5, 1fr); gap: 8px; }
@media (max-width: 720px) { .pc-options { grid-template-columns: repeat(2, 1fr); } }
.pc-option { position: relative; text-align: left; border: 1px solid var(--line); border-radius: 8px; background: #fff; padding: 12px 14px 14px; cursor: pointer; min-height: 80px; font-family: inherit; color: var(--ink); }
.pc-option:hover { border-color: #b8c2d9; }
.pc-option.selected { border: 2px solid var(--blue); background: var(--blue-soft); padding: 11px 13px 13px; }
.pc-option .range { font-size: 11px; color: var(--muted); display: block; margin-bottom: 8px; }
.pc-option.selected .range { color: var(--blue); }
.pc-option .name { font-size: 14px; font-weight: 600; display: block; }
.pc-option.selected .name { color: var(--blue); }
.pc-option .hint { font-size: 11px; color: var(--muted); display: block; margin-top: 4px; }
.pc-radio { position: absolute; top: 10px; right: 10px; width: 14px; height: 14px; border-radius: 50%; border: 1px solid #c4cad8; background: #fff; }
.pc-option.selected .pc-radio { border: 4px solid var(--blue); }

.pc-note { display: flex; align-items: center; gap: 8px; font-size: 12px; color: var(--muted); margin: 14px 0 0; }
.pc-note svg { flex: none; }

.pc-notes-title { display: flex; align-items: baseline; gap: 12px; margin-bottom: 14px; }
.pc-notes-title .t { font-size: 16px; font-weight: 600; }
.pc-notes-title .opt { font-size: 12px; color: var(--muted); }
.pc-notes { position: relative; }
.pc-notes textarea { width: 100%; height: 68px; resize: vertical; border: 1px solid var(--line); border-radius: 8px; padding: 12px 14px 24px; font: 14px Inter, sans-serif; color: var(--ink); }
.pc-count { position: absolute; right: 14px; top: 12px; font-size: 10px; color: #9aa3b5; pointer-events: none; }

.pc-foot { padding: 18px 26px 26px; background: #fafbfc; border-top: 1px solid var(--line); border-radius: 0 0 12px 12px; }
.pc-save { display: inline-flex; align-items: center; gap: 10px; background: var(--blue); color: #fff; border: 0; border-radius: 8px; height: 44px; padding: 0 26px; font: 600 14px Inter, sans-serif; cursor: pointer; }
.pc-save:hover { background: #1b3aa6; }

.pc-side { display: flex; flex-direction: column; gap: 16px; }
.pc-side-card { padding: 22px 20px; }
.pc-side-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 14px; }
.pc-side-head h2 { margin: 0; font-size: 20px; }
.pc-link { color: var(--blue); font-size: 12px; font-weight: 600; text-decoration: none; display: inline-flex; align-items: center; gap: 4px; }
.pc-meta { font-size: 12px; color: var(--muted); margin-bottom: 20px; }
.pc-stats { display: grid; grid-template-columns: 1fr 1fr 1fr; padding-bottom: 18px; border-bottom: 1px solid var(--line); }
.pc-stat .v { font-size: 26px; font-weight: 500; }
.pc-stat .k { font-size: 9px; letter-spacing: .1em; color: var(--muted); margin-top: 6px; }
.pc-sore { display: flex; justify-content: space-between; font-size: 11px; margin-top: 16px; color: var(--muted); }
.pc-sore b { color: var(--green); font-weight: 600; }

.pc-empty { font-size: 13px; color: var(--muted); line-height: 1.5; margin: 0; }
.pc-total { display: flex; align-items: baseline; gap: 10px; margin-bottom: 18px; }
.pc-total .n { font-size: 32px; font-weight: 500; }
.pc-total .u { font-size: 11px; color: var(--muted); }
.pc-bars { display: grid; grid-template-columns: repeat(7, 1fr); align-items: end; height: 84px; gap: 6px; }
.pc-bar-col { display: flex; flex-direction: column; align-items: center; justify-content: flex-end; height: 100%; }
.pc-bar { width: 22px; border-radius: 3px; background: #aebfe6; }
.pc-bar.today { background: var(--blue); }
.pc-bar.zero { height: 2px !important; background: #e3e6ec; }
.pc-days { display: grid; grid-template-columns: repeat(7, 1fr); margin-top: 8px; text-align: center; font-size: 9px; color: var(--muted); }
.pc-days .today { color: var(--ink); font-weight: 700; }
.pc-legend { display: flex; align-items: center; gap: 8px; margin-top: 18px; font-size: 10px; color: var(--muted); }
.pc-legend::before { content: ""; width: 6px; height: 6px; border-radius: 50%; background: var(--blue); }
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

function levelToNumber(value) {
  if (value === "") return null;

  if (!value.includes("-")) {
    return Number(value);
  }

  const [min, max] = value.split("-").map(Number);

  return Math.round((min + max) / 2);
}

// Last 7 calendar days ending today, with pitch totals from logged outings
function lastSevenDays(outings) {
  const now = new Date();
  const days = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
    const key = toKey(d);
    const pitches = outings
      .filter((o) => o.date === key)
      .reduce((sum, o) => sum + (Number(o.pitches) || 0), 0);
    days.push({ label: DAY_LETTERS[d.getDay()], pitches, today: i === 0 });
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

function sorenessLabel(n) {
  if (n === 0) return "None";
  if (n <= 2) return "Mild";
  if (n <= 4) return "Moderate";
  if (n <= 6) return "High";
  return "Severe";
}

function LevelPicker({ name, value, onChange, hints }) {
  return (
    <div className="pc-options" role="radiogroup" aria-label={name}>
      {LEVELS.map((lvl, i) => {
        const selected = value === lvl.value;
        return (
          <button
            key={lvl.value}
            type="button"
            role="radio"
            aria-checked={selected}
            className={`pc-option${selected ? " selected" : ""}`}
            onClick={() => onChange(lvl.value)}
          >
            <span className="pc-radio" />
            <span className="range mono">{lvl.value}</span>
            <span className="name">{lvl.label}</span>
            {i > 0 && <span className="hint">{hints[i]}</span>}
          </button>
        );
      })}
    </div>
  );
}

function PainNote() {
  return (
    <p className="pc-note">
      {Icon.info}
      Soreness isn't the same as pain. If you feel sharp or unusual pain, stop and tell your coach.
    </p>
  );
}

export default function PitcherCheckIn({ outings = [] }) {
  const [date, setDate] = useState(() => toKey(new Date()));
  const [sleep, setSleep] = useState("");
  const [sleepQuality, setSleepQuality] = useState("");
  const [soreness, setSoreness] = useState("");
  const [fatigue, setFatigue] = useState("");
  const [notes, setNotes] = useState("");
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const touch = (setter) => (v) => {
    setter(v);
    setSaved(false);
  };

  const sleepNum = Number(sleep);
  const sleepValid = sleep === "" || (/^\d{1,2}(\.\d{0,2})?$/.test(sleep) && sleepNum >= 0 && sleepNum <= 24);

  const canSave = Boolean(date && soreness && fatigue && sleepValid && sleep !== "" && sleepQuality !== "");

  const week = lastSevenDays(outings);
  const weekTotal = week.reduce((sum, d) => sum + d.pitches, 0);
  const maxPitches = Math.max(...week.map((d) => d.pitches), 1);
  const lastOuting = [...outings].sort((a, b) => b.date.localeCompare(a.date))[0] ?? null;


  const handleSave = async () => {
    if (!canSave || loading) return;

    setLoading(true);
    setError("");
    setSaved(false);

    const payload = {
      soreness: levelToNumber(soreness),
      fatigue: levelToNumber(fatigue),
      sleep_hours: Number(sleep),
      sleep_quality: Number(sleepQuality),
      notes: notes.trim(),
    };

    try {
      const response = await api.post(
        "/pitcher/daily-check-ins/",
        payload
      );

      console.log("Check-in saved:", response.data);
      setSaved(true);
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
        setError("Unable to save check-in. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };


  return (
    <div className="pc">
      <style>{css}</style>

      <NavBar active="check-in" />

      <main className="pc-main">
        <div className="pc-eyebrow-row">
          <span className="pc-eyebrow mono">SESSION LOG</span>
          <span className="pc-season">2026 FALL SEASON</span>
        </div>

        <div className="pc-grid">
          <section className="pc-card">
            <div className="pc-card-head">
              <h1 className="display">Pitcher Check-in</h1>
              <span className={`pc-badge${saved ? " saved" : ""}`}>{saved ? "SAVED" : "UNSAVED"}</span>
            </div>

            <div className="pc-section">
              <span className="pc-step mono">01</span>
              <label className="pc-label" htmlFor="checkin-date">Check-in Date</label>
              <div className="pc-date">
                <input
                    id="checkin-date"
                    type="date"
                    value={date}
                    readOnly
                />
              </div>
            </div>

            <div className="pc-section">
            <span className="pc-step mono">02</span>
              <div className={`pc-sleep-input${sleepValid ? "" : " invalid"}`}>
                <input
                    id="sleep-hours"
                    inputMode="decimal"
                    placeholder="e.g. 7.5"
                    value={sleep}
                    onChange={(e) => touch(setSleep)(e.target.value.replace(/[^\d.]/g, ""))}
                    aria-invalid={!sleepValid}
                />
                <span className="unit mono">HRS</span>
              </div>
              <div className={`pc-help${sleepValid ? "" : " error"}`}>
                {sleepValid ? "Your best estimate is fine. Half hours are okay (7.5)." : "Enter a number between 0 and 24."}
              </div>
            </div>


            <div className="pc-section">
              <span className="pc-step mono">03</span>

              <label className="pc-label" htmlFor="sleep-quality">
                Sleep Quality
              </label>

              <p className="pc-prompt">
                How well did you sleep last night? Rate from 0 to 10.
              </p>

              <div className="pc-sleep-input">
                <input
                    id="sleep-quality"
                    type="number"
                    min="0"
                    max="10"
                    step="1"
                    placeholder="0 - 10"
                    value={sleepQuality}
                    onChange={(e) => {
                      const value = e.target.value;

                      if (
                          value === "" ||
                          (/^\d{1,2}$/.test(value) &&
                              Number(value) >= 0 &&
                              Number(value) <= 10)
                      ) {
                        touch(setSleepQuality)(value);
                      }
                    }}
                />
              </div>

              <div className="pc-help">
                0 = very poor · 10 = excellent
              </div>
            </div>


            <div className="pc-section">
              <span className="pc-step mono">03</span>
              <p className="pc-prompt">Choose the level that best describes your soreness right now.</p>
              <LevelPicker name="Soreness" value={soreness} onChange={touch(setSoreness)} hints={SORENESS_HINTS}/>
              <PainNote/>
            </div>

            <div className="pc-section">
              <span className="pc-step mono">04</span>
              <p className="pc-prompt">Choose your current fatigue level.</p>
              <LevelPicker name="Fatigue" value={fatigue} onChange={touch(setFatigue)} hints={FATIGUE_HINTS}/>
              <PainNote/>
            </div>

            <div className="pc-section">
              <div className="pc-notes-title">
                <span className="pc-step mono" style={{margin: 0}}>05</span>
                <span className="t">Anything else to note?</span>
                <span className="opt">Optional</span>
              </div>
              <div className="pc-notes">
                <textarea
                    value={notes}
                    maxLength={500}
                    onChange={(e) => touch(setNotes)(e.target.value)}
                    aria-label="Additional notes"
                />
                <span className="pc-count mono">{notes.length} / 500</span>
              </div>
            </div>

            <div className="pc-foot">
              <button
                className="pc-save"
                onClick={handleSave}
                disabled={!canSave || loading}
              >
                {loading
                  ? "Saving..."
                  : saved
                  ? "Check-in saved"
                  : "Save check-in"}
              </button>

              {error && (
                <p className="pc-help error" role="alert">
                  {error}
                </p>
              )}
            </div>
          </section>

          <aside className="pc-side">
            <div className="pc-card pc-side-card">
              <div className="pc-side-head">
                <h2 className="display">Last Outing</h2>
                {lastOuting && <a className="pc-link" href="#history">History {Icon.arrow}</a>}
              </div>
              {lastOuting ? (
                  <>
                    <div className="pc-meta">
                      {formatDate(lastOuting.date)} · {lastOuting.type} · {daysAgo(lastOuting.date)}
                    </div>
                    <div className="pc-stats">
                      <div className="pc-stat">
                        <div className="v mono">{lastOuting.pitches ?? "–"}</div>
                        <div className="k mono">PITCHES</div>
                      </div>
                      <div className="pc-stat">
                        <div className="v mono">{lastOuting.ip ?? "–"}</div>
                        <div className="k mono">IP</div>
                      </div>
                      <div className="pc-stat">
                        <div className="v mono">{lastOuting.topMph ?? "–"}</div>
                        <div className="k mono">TOP MPH</div>
                      </div>
                    </div>
                    {lastOuting.soreness != null && (
                        <div className="pc-sore">
                          <span>Arm soreness</span>
                          <b>{sorenessLabel(lastOuting.soreness)} · {lastOuting.soreness} / 10</b>
                        </div>
                    )}
                  </>
              ) : (
                  <p className="pc-empty">No outings logged yet. Your coach will add them here after each session.</p>
              )}
            </div>

            <div className="pc-card pc-side-card">
              <div className="pc-side-head">
                <h2 className="display">Your Last 7 Days</h2>
                {Icon.chart}
              </div>
              {weekTotal > 0 ? (
                  <>
                    <div className="pc-total">
                      <span className="n mono">{weekTotal}</span>
                      <span className="u">pitches in the last 7 days</span>
                    </div>
                    <div className="pc-bars">
                      {week.map((d, i) => (
                          <div className="pc-bar-col" key={i}>
                            <div
                                className={`pc-bar${d.today ? " today" : ""}${d.pitches === 0 ? " zero" : ""}`}
                                style={{height: `${(d.pitches / maxPitches) * 100}%`, maxHeight: 52}}
                            />
                          </div>
                      ))}
                    </div>
                    <div className="pc-days mono">
                      {week.map((d, i) => (
                          <span key={i} className={d.today ? "today" : ""}>{d.label}</span>
                      ))}
                    </div>
                  </>
              ) : (
                  <p className="pc-empty">No pitches logged in the last 7 days.</p>
              )}
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}