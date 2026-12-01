import { useState, useEffect } from "react";
import NavBar from "../components/NavBar";
import api from "../api/client";
import { useSearchParams } from "react-router-dom";
import "../styles/formPage.css";
import { Icon, lastSevenDays, formatDate, daysAgo, formatApiError } from "../utils/formShared";

const SESSION_TYPES = ["Bullpen", "Game", "Scrimmage", "Live BP", "Long toss", "Training"];
 = Math.round((today - parseKey(key)) / 86400000);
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

    fetchOutings().catch((err) => {
      console.error("Unexpected error loading outings:", err);
    });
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
    setError(formatApiError(err.response?.data, "Unable to save outing. Please try again."));
    } finally {
      setLoading(false);
    }
  };


  return (
    <div className="ol">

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
