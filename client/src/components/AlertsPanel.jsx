import React from "react";
import { Bell, CheckCheck, AlertTriangle, Zap, Info } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { useWeather } from "../context/WeatherContext";

const typeIcon = {
  anomaly: <AlertTriangle size={13} />,
  extreme: <Zap size={13} />,
  trend: <Bell size={13} />,
  info: <Info size={13} />,
};

const severityStyle = {
  low: { color: "var(--green)", bg: "var(--green-dim)" },
  medium: { color: "var(--amber)", bg: "var(--amber-dim)" },
  high: { color: "var(--red)", bg: "var(--red-dim)" },
  critical: { color: "var(--red)", bg: "var(--red-dim)" },
};

export default function AlertsPanel() {
  const { alerts, acknowledgeAlert, activeCity } = useWeather();

  if (!activeCity) return null;

  const active = alerts.filter((a) => !a.acknowledged);
  const dismissed = alerts.filter((a) => a.acknowledged);

  return (
    <div className="card" style={{ padding: "18px 18px 20px" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <Bell size={15} color="var(--amber)" />
          <h3 style={{ fontSize: "0.9rem", fontWeight: 600, color: "var(--text-secondary)", textTransform: "uppercase", letterSpacing: "0.04em" }}>
            Alerts
          </h3>
        </div>
        {active.length > 0 && (
          <span style={{
            background: "var(--amber-dim)",
            color: "var(--amber)",
            fontSize: "0.7rem",
            fontFamily: "var(--font-mono)",
            padding: "2px 8px",
            borderRadius: 12,
            border: "1px solid rgba(255,181,71,0.3)",
          }}>
            {active.length} active
          </span>
        )}
      </div>

      {alerts.length === 0 && (
        <p style={{ color: "var(--text-muted)", fontSize: "0.83rem", textAlign: "center", padding: "14px 0" }}>
          No alerts for this city yet.
        </p>
      )}

      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        {active.map((alert) => {
          const s = severityStyle[alert.severity] || severityStyle.low;
          return (
            <div key={alert._id} style={{
              background: s.bg,
              border: `1px solid ${s.color}25`,
              borderLeft: `3px solid ${s.color}`,
              borderRadius: 8,
              padding: "11px 13px",
            }}>
              <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 8 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 6, color: s.color, fontSize: "0.8rem", fontWeight: 600 }}>
                  {typeIcon[alert.type]}
                  {alert.title}
                </div>
                <button
                  className="btn btn-ghost"
                  onClick={() => acknowledgeAlert(alert._id)}
                  title="Dismiss"
                  style={{ padding: "3px 8px", fontSize: "0.72rem", flexShrink: 0 }}
                >
                  <CheckCheck size={11} /> Dismiss
                </button>
              </div>
              <p style={{ fontSize: "0.8rem", color: "var(--text-secondary)", marginTop: 5, lineHeight: 1.5 }}>
                {alert.message}
              </p>
              <span style={{ fontSize: "0.7rem", color: "var(--text-muted)", fontFamily: "var(--font-mono)", display: "block", marginTop: 6 }}>
                {formatDistanceToNow(new Date(alert.triggered_at), { addSuffix: true })}
              </span>
            </div>
          );
        })}

        {dismissed.length > 0 && (
          <details style={{ marginTop: 8 }}>
            <summary style={{ fontSize: "0.78rem", color: "var(--text-muted)", cursor: "pointer", listStyle: "none", display: "flex", alignItems: "center", gap: 5 }}>
              <CheckCheck size={11} /> {dismissed.length} dismissed
            </summary>
            <div style={{ display: "flex", flexDirection: "column", gap: 6, marginTop: 8 }}>
              {dismissed.slice(0, 5).map((alert) => (
                <div key={alert._id} style={{
                  background: "var(--sky-layer)",
                  border: "1px solid var(--sky-border)",
                  borderRadius: 7,
                  padding: "9px 12px",
                  opacity: 0.6,
                }}>
                  <div style={{ fontSize: "0.78rem", color: "var(--text-muted)", fontWeight: 500 }}>{alert.title}</div>
                  <div style={{ fontSize: "0.75rem", color: "var(--text-muted)", marginTop: 3 }}>{alert.message}</div>
                </div>
              ))}
            </div>
          </details>
        )}
      </div>
    </div>
  );
}
