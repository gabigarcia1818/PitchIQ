
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import NavBar from "../components/NavBar";
import api from "../api/client";

const titleCase = (value = "") =>
  value.replace(/\b\w/g, (char) => char.toUpperCase());

const formatType = (value = "") => {
  const type = value.replaceAll("_", " ").toLowerCase();

  if (type === "live bp") return "Live BP";
  if (type === "long toss") return "Long Toss";

  return titleCase(type);
};

const formatDate = (value) => {
  if (!value) return "Date not available";
  const [year, month, day] = value.split("-");
  return new Date(Number(year), Number(month) - 1, Number(day))
    .toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
};

const css = `
.sh {
  --navy: #0b1730;
  --blue: #2447c4;
  --red: #d93a3a;
  --ink: #0b1730;
  --muted: #5b6578;
  --line: #e3e6ec;
  --bg: #f6f7f9;
  min-height: 100vh;
  width: 100%;
  background: var(--bg);
  color: var(--ink);
  font-family: Inter, system-ui, sans-serif;
  text-align: left;
}
.sh * { box-sizing: border-box; }
.sh-main {
  max-width: 1272px;
  margin: 0 auto;
  padding: 32px 55px 64px;
}
.sh-eyebrow {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 14px;
  color: var(--muted);
  font-size: 11px;
  font-weight: 600;
  letter-spacing: .18em;
}
.sh-eyebrow::before {
  content: "";
  width: 20px;
  height: 2px;
  background: var(--red);
}
.sh-heading {
  margin: 0;
  color: var(--ink);
  font-size: 30px;
  font-weight: 700;
}
.sh-subtitle {
  margin: 9px 0 26px;
  color: var(--muted);
  font-size: 14px;
}
.sh-list {
  display: grid;
  gap: 14px;
}
.sh-card {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 20px;
  padding: 22px 24px;
  border: 1px solid var(--line);
  border-radius: 12px;
  background: #fff;
}
.sh-card h2 {
  margin: 0 0 10px;
  color: var(--ink);
  font-size: 18px;
  font-weight: 650;
}
.sh-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 18px;
  color: var(--muted);
  font-size: 13px;
}
.sh-edit {
  flex: none;
  height: 42px;
  padding: 0 22px;
  border: 0;
  border-radius: 8px;
  background: var(--blue);
  color: #fff;
  font: 600 13px Inter, sans-serif;
  cursor: pointer;
}
.sh-edit:hover { background: #1b3aa6; }
.sh-message {
  padding: 24px;
  border: 1px solid var(--line);
  border-radius: 12px;
  background: #fff;
  color: var(--muted);
  font-size: 14px;
}
@media (max-width: 720px) {
  .sh-main { padding: 24px 20px 48px; }
  .sh-card { align-items: flex-start; flex-direction: column; }
  .sh-edit { width: 100%; }
}
`;

export default function SessionHistory() {
  const navigate = useNavigate();
  const [outings, setOutings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchOutings = async () => {
      try {
        const response = await api.get("/outings/");
        const data = response.data;
        setOutings(Array.isArray(data) ? data : data.results ?? []);
      } catch (err) {
        setError("Unable to load session history. Please try again.");
      } finally {
        setLoading(false);
      }
    };

    void fetchOutings();
  }, []);

  return (
    <div className="sh">
      <style>{css}</style>
      <NavBar active="history" />

      <main className="sh-main">
        <div className="sh-eyebrow">PITCHER MANAGEMENT</div>
        <h1 className="sh-heading">Session History</h1>
        <p className="sh-subtitle">
          Review and edit previously submitted pitcher outings.
        </p>

        {loading && (
          <div className="sh-message">Loading sessions...</div>
        )}

        {error && <div className="sh-message">{error}</div>}

        {!loading && !error && outings.length === 0 && (
          <div className="sh-message">
            No sessions have been recorded yet.
          </div>
        )}

        {!loading && !error && outings.length > 0 && (
          <div className="sh-list">
            {outings.map((outing) => (
              <article className="sh-card" key={outing.id}>
                <div>
                  <h2>
                    {formatType(outing.outing_type)}
                    {outing.opponent
                      ? ` vs. ${titleCase(outing.opponent)}`
                      : ""}
                  </h2>

                  <div className="sh-meta">
                    <span>{formatDate(outing.date)}</span>
                    <span>{outing.pitch_count ?? "—"} pitches</span>
                    <span>
                      {outing.avg_velocity ?? "—"} mph average
                    </span>
                    {outing.innings != null && (
                      <span>{outing.innings} innings</span>
                    )}
                  </div>
                </div>

                <button
                  className="sh-edit"
                  onClick={() =>
                    navigate(`/outing-log?outingId=${outing.id}`)
                  }
                >
                  Edit outing
                </button>
              </article>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
