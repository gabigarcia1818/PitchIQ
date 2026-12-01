import { useEffect, useState } from "react";
import api from "../api/client";
import "./HighRiskAlerts.css";
import { Link } from "react-router-dom";

function formatScore(score) {
  const value = Number(score);
  if (Number.isNaN(value)) return score;
  return value.toFixed(2);
}

function AckStatus({ alert, onAcknowledge }) {
  if (alert.acknowledged) {
    const when = new Date(alert.acknowledged_at).toLocaleDateString();
    return (
      <span className="high-risk-ack">
        Acknowledged by {alert.acknowledged_by_username ?? "staff"} on {when}
      </span>
    );
  }
  return (
    <button type="button" className="high-risk-ack-btn" onClick={() => onAcknowledge(alert.id)}>
      Acknowledge
    </button>
  );
}

export default function HighRiskAlerts({ compact = false }) {
  const [alerts, setAlerts] = useState([]);
  const [error, setError] = useState("");
  const [ackError, setAckError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    api
      .get("/high-risk-alerts/")
      .then((response) => {
        if (cancelled) return;
        setAlerts(compact ? response.data.filter((a) => !a.acknowledged) : response.data);
      })
      .catch(() => {
        if (!cancelled) setError("Could not load high-risk alerts.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [compact]);

  function acknowledge(id) {
    const alertId = Number.parseInt(id, 10);
    if (!Number.isSafeInteger(alertId)) return;
    setAckError("");
    api
      .post(`/high-risk-alerts/${encodeURIComponent(alertId)}/acknowledge/`)
      .then((response) => {
        setAlerts((current) => current.map((a) => (a.id === alertId ? response.data : a)));
      })
      .catch(() => setAckError("Could not acknowledge that alert."));
  }

  if (loading) return compact ? null : <p>Loading alerts...</p>;
  if (error) return <p className="high-risk-alerts-error">{error}</p>;
  if (!alerts.length) {
    return compact ? null : <p>No high-risk alerts.</p>;
  }

  if (compact) {
    const latest = alerts[0];
    const extra = alerts.length > 1 ? ` and ${alerts.length - 1} more` : "";
    return (
      <div className="high-risk-banner" role="status">
        <Link to={`/alerts/${latest.id}`} className="high-risk-link">
          High-risk alert: {latest.pitcher_username} scored {formatScore(latest.risk_score)}
          {latest.outing_date ? ` on ${latest.outing_date}` : ""}
        </Link>
        {extra}
      </div>
    );
  }

  return (
    <section className="high-risk-alerts">
      <h3>High-risk alerts</h3>
      {ackError && <p className="high-risk-alerts-error">{ackError}</p>}
      <ul>
        {alerts.map((alert) => (
          <li key={alert.id} className={`high-risk-banner${alert.acknowledged ? " acknowledged" : ""}`}>
            <Link to={`/alerts/${alert.id}`} className="high-risk-link">
              High-risk alert: {alert.pitcher_username} scored {formatScore(alert.risk_score)}
              {alert.outing_date ? ` on ${alert.outing_date}` : ""}
            </Link>
            <AckStatus alert={alert} onAcknowledge={acknowledge} />
          </li>
        ))}
      </ul>
    </section>
  );
}
