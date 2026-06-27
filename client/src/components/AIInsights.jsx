import React, { useState } from "react";
import {
  Brain, Zap, AlertTriangle, Lightbulb, Loader2,
  RefreshCw, TrendingUp, Plane, Send, MessageCircle
} from "lucide-react";
import { useWeather } from "../context/WeatherContext";
import { weatherAPI } from "../utils/api";

const severityColor = {
  low: "var(--green)", medium: "var(--amber)",
  high: "var(--red)", critical: "var(--red)"
};
const severityBg = {
  low: "var(--green-dim)", medium: "var(--amber-dim)",
  high: "var(--red-dim)", critical: "var(--red-dim)"
};
const tripColor = {
  excellent: "var(--green)", good: "var(--green)",
  moderate: "var(--amber)", poor: "var(--red)", avoid: "var(--red)"
};
const tripBg = {
  excellent: "var(--green-dim)", good: "var(--green-dim)",
  moderate: "var(--amber-dim)", poor: "var(--red-dim)", avoid: "var(--red-dim)"
};
const tripEmoji = {
  excellent: "✈️", good: "🌤️", moderate: "🤔", poor: "🌧️", avoid: "⛔"
};

function toF(c) { return Math.round(c * 9 / 5 + 32); }
function toK(c) { return Math.round(c + 273.15); }

function TempToggle({ tempC, unit, setUnit }) {
  const display = unit === "C" ? `${Math.round(tempC)}°C`
    : unit === "F" ? `${toF(tempC)}°F`
    : `${toK(tempC)}K`;
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
      <span style={{ fontFamily: "var(--font-mono)", fontSize: "0.85rem", color: "var(--cyan)", fontWeight: 600 }}>
        {display}
      </span>
      <div style={{ display: "flex", gap: 3 }}>
        {["C", "F", "K"].map(u => (
          <button key={u} onClick={() => setUnit(u)} style={{
            padding: "2px 7px", fontSize: "0.65rem", fontWeight: 600,
            borderRadius: 4, border: "1px solid var(--sky-border)", cursor: "pointer",
            background: unit === u ? "var(--cyan)" : "var(--sky-layer)",
            color: unit === u ? "var(--sky-void)" : "var(--text-muted)",
            transition: "all 0.15s",
          }}>{u}</button>
        ))}
      </div>
    </div>
  );
}

function ComfortBar({ score }) {
  const color = score > 82 ? "var(--green)" : score > 60 ? "var(--amber)" : "var(--red)";
  const label = score > 82 ? "Comfortable" : score > 60 ? "Moderate"
    : score > 45 ? "Uncomfortable" : "Dangerous";
  return (
    <div style={{ marginTop: 14 }}>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6, fontSize: "0.78rem", color: "var(--text-muted)" }}>
        <span>Comfort — <span style={{ color }}>{label}</span></span>
        <span style={{ fontFamily: "var(--font-mono)", color }}>{score}/100</span>
      </div>
      <div style={{ height: 5, background: "var(--sky-muted)", borderRadius: 3, overflow: "hidden" }}>
        <div style={{
          width: `${score}%`, height: "100%", background: color,
          borderRadius: 3, transition: "width 1s cubic-bezier(.16,1,.3,1)",
          boxShadow: `0 0 10px ${color}`,
        }} />
      </div>
    </div>
  );
}

//Chatbot
function ChatBox({ city, currentWeather, forecast }) {
  const [messages, setMessages] = useState([
    { role: "ai", text: `Hi! 👋 I'm SkyWatcher AI. Ask me anything — weather, what to wear, date plans, tomorrow's forecast, anything!` }
  ]);
  const [input, setInput]     = useState("");
  const [loading, setLoading] = useState(false);
  const messagesEndRef = React.useRef(null);

  React.useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const send = async () => {
    const q = input.trim();
    if (!q || loading) return;
    setInput("");
    setMessages(prev => [...prev, { role: "user", text: q }]);
    setLoading(true);
    try {
      // Pass both currentWeather AND forecast so server can answer prediction questions
      const { data } = await weatherAPI.chat(city, q, currentWeather, forecast);
      setMessages(prev => [...prev, { role: "ai", text: data.answer }]);
    } catch (err) {
      const msg = err.response?.data?.detail || err.message || "";
      const isRateLimit = msg.includes("429") || msg.includes("quota") || msg.includes("rate");
      const isTimeout   = msg.includes("timed out") || msg.includes("timeout");
      setMessages(prev => [...prev, {
        role: "ai",
        text: isRateLimit
          ? "⏳ AI rate limit hit. Please wait 30 seconds and try again."
          : isTimeout
          ? "⏱ Response took too long. Try a shorter question!"
          : "Sorry, couldn't connect right now. Try again in a moment."
      }]);
    }
    setLoading(false);
  };

  const quickQs = [
    "Should I carry an umbrella?",
    "Is it good for outdoor exercise?",
    "What should I wear today?",
    "Is it safe to drive?",
    "Should I go on a date?",
    "What's tomorrow's weather?",
  ];

  return (
    <div>
      <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 10 }}>
        <MessageCircle size={13} color="var(--cyan)" />
        <span style={{ fontSize: "0.75rem", fontWeight: 600, color: "var(--text-secondary)", textTransform: "uppercase", letterSpacing: "0.06em" }}>
          Ask AI
        </span>
      </div>

      {/* Quick questions */}
      <div style={{ display: "flex", gap: 5, flexWrap: "wrap", marginBottom: 10 }}>
        {quickQs.map((q, i) => (
          <button key={i}
            onClick={() => setInput(q)}
            style={{
              fontSize: "0.68rem", padding: "3px 8px", borderRadius: 12,
              border: "1px solid var(--sky-border)", background: "var(--sky-layer)",
              color: "var(--text-muted)", cursor: "pointer", transition: "all 0.15s",
            }}
            onMouseEnter={e => { e.target.style.color = "var(--cyan)"; e.target.style.borderColor = "var(--cyan)"; }}
            onMouseLeave={e => { e.target.style.color = "var(--text-muted)"; e.target.style.borderColor = "var(--sky-border)"; }}
          >
            {q}
          </button>
        ))}
      </div>

      {/* Message thread */}
      <div style={{
        maxHeight: 240, overflowY: "auto", display: "flex",
        flexDirection: "column", gap: 8, marginBottom: 10, padding: "4px 2px",
      }}>
        {messages.map((m, i) => (
          <div key={i} style={{
            alignSelf: m.role === "user" ? "flex-end" : "flex-start",
            background: m.role === "user" ? "var(--cyan-dim)" : "var(--sky-layer)",
            border: `1px solid ${m.role === "user" ? "rgba(0,212,255,0.2)" : "var(--sky-border)"}`,
            borderRadius: 8, padding: "9px 12px", maxWidth: "90%",
            fontSize: "0.8rem", color: "var(--text-secondary)", lineHeight: 1.55,
          }}>
            {m.text}
          </div>
        ))}
        {loading && (
          <div style={{
            alignSelf: "flex-start", background: "var(--sky-layer)",
            border: "1px solid var(--sky-border)", borderRadius: 8, padding: "9px 14px",
          }}>
            <Loader2 size={12} color="var(--cyan)" style={{ animation: "spin 1s linear infinite" }} />
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div style={{ display: "flex", gap: 6 }}>
        <input
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => e.key === "Enter" && send()}
          placeholder="Ask anything — weather, date plans, what to wear…"
          style={{
            flex: 1, background: "var(--sky-layer)",
            border: "1px solid var(--sky-border)", borderRadius: 8,
            padding: "8px 12px", fontSize: "0.8rem",
            color: "var(--text-primary)", fontFamily: "var(--font-ui)", outline: "none",
          }}
          onFocus={e => e.target.style.borderColor = "var(--cyan)"}
          onBlur={e => e.target.style.borderColor = "var(--sky-border)"}
        />
        <button
          onClick={send}
          disabled={loading || !input.trim()}
          style={{
            background: loading || !input.trim() ? "var(--sky-muted)" : "var(--cyan)",
            border: "none", borderRadius: 8, padding: "8px 14px",
            cursor: loading || !input.trim() ? "not-allowed" : "pointer",
            display: "flex", alignItems: "center", transition: "all 0.15s",
          }}
        >
          <Send size={13} color="var(--sky-void)" />
        </button>
      </div>
    </div>
  );
}

//Main component
export default function AIInsights() {
  //  forecast from the context
  const { analysis, analysing, activeCity, runAnalysis, currentWeather, forecast } = useWeather();
  const [unit, setUnit] = useState("C");

  if (!activeCity) return null;

  return (
    <div className="card animate-fade-up" style={{ padding: "20px 20px 22px" }}>

      {/* Header */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 18 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <Brain size={16} color="var(--cyan)" />
          <h3 style={{ fontSize: "0.9rem", fontWeight: 600, color: "var(--text-secondary)", textTransform: "uppercase", letterSpacing: "0.04em" }}>
            AI Insights
          </h3>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          {currentWeather && (
            <TempToggle tempC={currentWeather.temp} unit={unit} setUnit={setUnit} />
          )}
          <button
            className="btn btn-ghost"
            onClick={() => runAnalysis(activeCity)}
            disabled={analysing}
            style={{ padding: "6px 12px", fontSize: "0.78rem" }}
          >
            {analysing
              ? <><Loader2 size={13} style={{ animation: "spin 1s linear infinite" }} /> Analysing…</>
              : <><RefreshCw size={13} /> Run</>
            }
          </button>
        </div>
      </div>

      {/* Loading skeleton */}
      {analysing && !analysis && (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {[80, 60, 90, 70].map((w, i) => (
            <div key={i} className="skeleton" style={{ height: 13, width: `${w}%` }} />
          ))}
        </div>
      )}

      {/* Empty state */}
      {!analysing && !analysis && (
        <div style={{ textAlign: "center", padding: "16px 0 10px", color: "var(--text-muted)", fontSize: "0.875rem" }}>
          <Brain size={26} color="var(--sky-muted)" style={{ marginBottom: 8 }} />
          <p>Click <strong style={{ color: "var(--text-secondary)" }}>Run</strong> for AI insights on {activeCity}.</p>
        </div>
      )}

      {/* Analysis results */}
      {analysis && (
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <p style={{ fontSize: "0.875rem", lineHeight: 1.65, color: "var(--text-secondary)" }}>
            {analysis.summary}
          </p>

          {typeof analysis.comfort_score === "number" && (
            <ComfortBar score={analysis.comfort_score} />
          )}

          {analysis.trip_rating && (
            <div style={{
              background: tripBg[analysis.trip_rating] || "var(--sky-layer)",
              border: `1px solid ${tripColor[analysis.trip_rating]}30`,
              borderLeft: `3px solid ${tripColor[analysis.trip_rating]}`,
              borderRadius: 8, padding: "11px 14px",
            }}>
              <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 4 }}>
                <Plane size={13} color={tripColor[analysis.trip_rating]} />
                <span style={{ fontSize: "0.8rem", fontWeight: 600, color: tripColor[analysis.trip_rating] }}>
                  Trip: {tripEmoji[analysis.trip_rating]} {analysis.trip_rating.charAt(0).toUpperCase() + analysis.trip_rating.slice(1)}
                </span>
              </div>
              {analysis.trip_reason && (
                <p style={{ fontSize: "0.8rem", color: "var(--text-secondary)", lineHeight: 1.5, margin: 0 }}>
                  {analysis.trip_reason}
                </p>
              )}
            </div>
          )}

          {analysis.possibility && (
            <div style={{ display: "flex", gap: 10, background: "var(--cyan-dim)", border: "1px solid rgba(0,212,255,0.18)", borderRadius: 8, padding: "11px 14px" }}>
              <TrendingUp size={14} color="var(--cyan)" style={{ flexShrink: 0, marginTop: 1 }} />
              <div>
                <div style={{ fontSize: "0.7rem", fontWeight: 600, color: "var(--cyan)", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 4 }}>
                  What could happen next
                </div>
                <p style={{ fontSize: "0.82rem", color: "var(--text-secondary)", lineHeight: 1.55, margin: 0 }}>
                  {analysis.possibility}
                </p>
              </div>
            </div>
          )}

          {analysis.anomalies?.length > 0 && (
            <div style={{ background: "var(--amber-dim)", border: "1px solid rgba(255,181,71,0.2)", borderRadius: 8, padding: "12px 14px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 6, color: "var(--amber)", fontSize: "0.75rem", fontWeight: 600, letterSpacing: "0.06em", marginBottom: 8, textTransform: "uppercase" }}>
                <AlertTriangle size={12} /> Anomalies
              </div>
              <ul style={{ paddingLeft: 16, margin: 0 }}>
                {analysis.anomalies.map((a, i) => (
                  <li key={i} style={{ fontSize: "0.82rem", color: "var(--text-secondary)", marginBottom: 3 }}>{a}</li>
                ))}
              </ul>
            </div>
          )}

          {analysis.alerts?.map((alert, i) => (
            <div key={i} style={{
              background: severityBg[alert.severity] || "var(--sky-layer)",
              border: `1px solid ${severityColor[alert.severity] || "var(--sky-border)"}30`,
              borderLeft: `3px solid ${severityColor[alert.severity] || "var(--cyan)"}`,
              borderRadius: 8, padding: "11px 14px",
            }}>
              <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 4 }}>
                <Zap size={12} color={severityColor[alert.severity]} />
                <span style={{ fontSize: "0.8rem", fontWeight: 600, color: severityColor[alert.severity] }}>
                  {alert.title}
                </span>
                <span style={{ marginLeft: "auto", fontSize: "0.65rem", fontFamily: "var(--font-mono)", color: severityColor[alert.severity], textTransform: "uppercase", background: severityBg[alert.severity], padding: "1px 6px", borderRadius: 3 }}>
                  {alert.severity}
                </span>
              </div>
              <p style={{ fontSize: "0.82rem", color: "var(--text-secondary)", lineHeight: 1.5, margin: 0 }}>
                {alert.message}
              </p>
            </div>
          ))}

          {analysis.tip && (
            <div style={{ display: "flex", gap: 10, background: "var(--sky-layer)", border: "1px solid var(--sky-border)", borderRadius: 8, padding: "11px 14px" }}>
              <Lightbulb size={14} color="var(--cyan)" style={{ flexShrink: 0, marginTop: 1 }} />
              <p style={{ fontSize: "0.82rem", color: "var(--text-secondary)", lineHeight: 1.55, margin: 0 }}>
                {analysis.tip}
              </p>
            </div>
          )}
        </div>
      )}

      {/*Chatbot — always visible*/}
      <div style={{ marginTop: 18, paddingTop: 16, borderTop: "1px solid var(--sky-border)" }}>
        {/*forecast so chat can answer tomorrow/2-day questions */}
        <ChatBox city={activeCity} currentWeather={currentWeather} forecast={forecast} />
      </div>

      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}
