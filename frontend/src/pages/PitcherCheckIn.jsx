import { useState, useEffect } from "react";
import NavBar from "../components/NavBar";
import api from "../api/client";
import "../styles/formPage.css";
import { useAuth } from "../auth/AuthContext";
import { Icon, lastSevenDays, formatDate, daysAgo, toKey, formatApiError } from "../utils/formShared";

const LEVELS = [
  { value: "1", label: "None" },
  { value: "2-3", label: "Mild" },
  { value: "4-5", label: "Moderate" },
  { value: "6-7", label: "High" },
  { value: "8-10", label: "Severe" },
];

const SORENESS_HINTS = ["", "A little tight", "Noticeably sore", "Limits movement", "Pain at rest"];
const FATIGUE_HINTS = ["", "A little tired", "More tired than normal", "Exhausted", "Can't get through practice"];


function levelToNumber(value) {
  if (value === "") return null;

  if (!value.includes("-")) {
    return Number(value);
  }

  const [min, max] = value.split("-").map(Number);

  return Math.round((min + max) / 2);
}

function sorenessLabel(n) {
  if (n === 1) return "None";
  if (n <= 3) return "Mild";
  if (n <= 5) return "Moderate";
  if (n <= 7) return "High";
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
            <span className="hint">{hints[i]}</span>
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

export default function PitcherCheckIn() {
  const { user } = useAuth();

  const [outings, setOutings] = useState([]);
  const [outingsLoading, setOutingsLoading] = useState(true);
  const [outingsError, setOutingsError] = useState("");
  const [checkInId, setCheckInId] = useState(null);
  const [date, setDate] = useState(() => toKey(new Date()));
  useEffect(() => {
    const fetchOutings = async () => {
      try {
        setOutingsLoading(true);
        setOutingsError("");

        const response = await api.get("/outings/");
        setOutings(response.data);
      } catch (err) {
        console.error("Error loading outings:", err);
        setOutingsError("Unable to load outing history.");
      } finally {
        setOutingsLoading(false);
      }
    };

    if (user) {
      void fetchOutings();
    }
  }, [user]);

  useEffect(() => {
    const fetchTodayCheckIn = async () => {
      try {
        const response = await api.get("/daily-check-ins/");

        const todayCheckIn = response.data.find(
          (checkIn) => checkIn.date === date
        );

        if (todayCheckIn) {
          setCheckInId(todayCheckIn.id);
        }
      } catch (err) {
        console.error("Error loading today's check-in:", err);
      }
    };

    if (user) {
      void fetchTodayCheckIn();
    }
  }, [user, date]);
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
        "/daily-check-ins/",
        payload
      );

      console.log("Check-in saved:", response.data);
      setSaved(true);
      setCheckInId(response.data.id);
    } catch (err) {
      setError(formatApiError(err.response?.data, "Unable to save check-in. Please try again."));
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
  if (!checkInId) return;

  const confirmed = window.confirm(
    "Delete today's check-in? You can submit a new one afterward."
  );

  if (!confirmed) return;

  try {
    await api.delete(`/daily-check-ins/${checkInId}/`);

    setCheckInId(null);
    setSaved(false);

    setSleep("");
    setSleepQuality("");
    setSoreness("");
    setFatigue("");
    setNotes("");
    } catch (err) {
      setError(
        formatApiError(
          err.response?.data,
          "Unable to delete check-in. Please try again."
        )
      );
    }
  };


  return (
    <div className="pc">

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
                How well did you sleep last night? Rate from 1 to 10.
              </p>

              <div className="pc-sleep-input">
                <input
                    id="sleep-quality"
                    type="number"
                    min="1"
                    max="10"
                    step="1"
                    placeholder="1 - 10"
                    value={sleepQuality}
                    onChange={(e) => {
                      const value = e.target.value;

                      if (
                          value === "" ||
                          (/^\d{1,2}$/.test(value) &&
                              Number(value) >= 1 &&
                              Number(value) <= 10)
                      ) {
                        touch(setSleepQuality)(value);
                      }
                    }}
                />
              </div>

              <div className="pc-help">
                1 = very poor · 10 = excellent
              </div>
            </div>


            <div className="pc-section">
              <span className="pc-step mono">04</span>
              <p className="pc-prompt">Choose the level that best describes your soreness right now.</p>
              <LevelPicker name="Soreness" value={soreness} onChange={touch(setSoreness)} hints={SORENESS_HINTS}/>
              <PainNote/>
            </div>

            <div className="pc-section">
              <span className="pc-step mono">05</span>
              <p className="pc-prompt">Choose your current fatigue level.</p>
              <LevelPicker name="Fatigue" value={fatigue} onChange={touch(setFatigue)} hints={FATIGUE_HINTS}/>
              <PainNote/>
            </div>

            <div className="pc-section">
              <div className="pc-notes-title">
                <span className="pc-step mono" style={{margin: 0}}>06</span>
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
              {checkInId && (
                <button
                  className="pc-delete"
                  onClick={handleDelete}
                  type="button"
                >
                  Delete today's check-in
                </button>
              )}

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
              {outingsLoading ? (
                  <p className="pc-empty">Loading outing history...</p>
              ) : outingsError ? (
                  <p className="pc-empty">{outingsError}</p>
              ) : lastOuting ? (
                  <>
                    <div className="pc-meta">
                      {formatDate(lastOuting.date)} · {lastOuting.outing_type} · {daysAgo(lastOuting.date)}
                    </div>
                    <div className="pc-stats">
                      <div className="pc-stat">
                        <div className="v mono">{lastOuting.pitch_count ?? "–"}</div>
                        <div className="k mono">PITCHES</div>
                      </div>
                      <div className="pc-stat">
                        <div className="v mono">{lastOuting.innings ?? "–"}</div>
                        <div className="k mono">IP</div>
                      </div>
                      <div className="pc-stat">
                        <div className="v mono">{lastOuting.avg_velocity ?? "–"}</div>
                        <div className="k mono">AVG MPH</div>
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
