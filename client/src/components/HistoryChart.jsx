import React from "react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import { format } from "date-fns";

function CustomTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div style={{
      background: "var(--sky-layer)",
      border: "1px solid var(--sky-border)",
      borderRadius: 8,
      padding: "10px 14px",
      fontFamily: "var(--font-mono)",
      fontSize: "0.8rem",
    }}>
      <div style={{ color: "var(--text-muted)", marginBottom: 4 }}>{label}</div>
      {payload.map((p, i) => (
        <div key={i} style={{ color: p.color }}>
          {p.name}: {Math.round(p.value * 10) / 10}{p.name === "Humidity" ? "%" : "°C"}
        </div>
      ))}
    </div>
  );
}

export default function HistoryChart({ history }) {
  if (!history || history.length < 2) {
    return (
      <div className="card" style={{ padding: 24, display: "flex", alignItems: "center", justifyContent: "center", minHeight: 180 }}>
        <p style={{ color: "var(--text-muted)", fontSize: "0.85rem" }}>
          Not enough history data yet. Check back in a few minutes.
        </p>
      </div>
    );
  }
  const chartData = history.map((h) => ({
    time: format(new Date(h.fetched_at), "HH:mm"),
    Temperature: h.temp,
    "Feels Like": h.feels_like,
    Humidity: h.humidity,
  }));
  return (
    <div className="card" style={{ padding: "20px 16px 12px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20, paddingRight: 8 }}>
        <h3 style={{ fontSize: "0.9rem", fontWeight: 600, letterSpacing: "0.04em", color: "var(--text-secondary)", textTransform: "uppercase" }}>
          Temperature History
        </h3>
        <span style={{ fontFamily: "var(--font-mono)", fontSize: "0.72rem", color: "var(--text-muted)" }}>
          Last {history.length} readings
        </span>
      </div>

      <ResponsiveContainer width="100%" height={200}>
        <AreaChart data={chartData} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
          <defs>
            <linearGradient id="tempGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#00d4ff" stopOpacity={0.3} />
              <stop offset="95%" stopColor="#00d4ff" stopOpacity={0} />
            </linearGradient>
            <linearGradient id="feelsGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#00e5a0" stopOpacity={0.2} />
              <stop offset="95%" stopColor="#00e5a0" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
          <XAxis
            dataKey="time"
            tick={{ fontSize: 10, fill: "var(--text-muted)", fontFamily: "var(--font-mono)" }}
            tickLine={false}
            axisLine={{ stroke: "var(--sky-border)" }}
            interval="preserveStartEnd"
          />
          <YAxis
            tick={{ fontSize: 10, fill: "var(--text-muted)", fontFamily: "var(--font-mono)" }}
            tickLine={false}
            axisLine={false}
            tickFormatter={(v) => `${v}°`}
          />
          <Tooltip content={<CustomTooltip />} />
          <Area
            type="monotone"
            dataKey="Temperature"
            stroke="#00d4ff"
            strokeWidth={2}
            fill="url(#tempGrad)"
            dot={false}
            activeDot={{ r: 4, fill: "#00d4ff", strokeWidth: 0 }}
          />
          <Area
            type="monotone"
            dataKey="Feels Like"
            stroke="#00e5a0"
            strokeWidth={1.5}
            fill="url(#feelsGrad)"
            dot={false}
            strokeDasharray="4 3"
            activeDot={{ r: 3, fill: "#00e5a0", strokeWidth: 0 }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
