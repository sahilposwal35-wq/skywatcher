import React, { useEffect, useCallback } from "react";
import { WeatherProvider, useWeather } from "./context/WeatherContext";
import { useWeatherSocket } from "./hooks/useWeatherSocket";
import CitySearch from "./components/CitySearch";
import CitySidebar from "./components/CitySidebar";
import WeatherCard from "./components/WeatherCard";
import HistoryChart from "./components/HistoryChart";
import AIInsights from "./components/AIInsights";
import AlertsPanel from "./components/AlertsPanel";
import ForecastStrip from "./components/ForecastStrip";
import { Cloud, WifiOff } from "lucide-react";

class ErrorBoundary extends React.Component {
  constructor(props) { super(props); this.state = { error: null }; }
  static getDerivedStateFromError(error) { return { error }; }
  render() {
    if (this.state.error) {
      return (
        <div style={{ minHeight:"100vh", background:"#080c14", display:"flex", alignItems:"center", justifyContent:"center", padding:32, fontFamily:"monospace" }}>
          <div style={{ background:"#1a0a0a", border:"1px solid #ff4d6a", borderRadius:12, padding:"28px 32px", maxWidth:700, width:"100%" }}>
            <div style={{ color:"#ff4d6a", fontSize:"1.1rem", fontWeight:700, marginBottom:12 }}>⚠ React crashed — exact error:</div>
            <pre style={{ color:"#ffb3bf", fontSize:"0.82rem", lineHeight:1.7, whiteSpace:"pre-wrap", wordBreak:"break-word", background:"#0d0505", padding:16, borderRadius:8, border:"1px solid #3a1010" }}>
              {this.state.error.message}{"\n\n"}{this.state.error.stack}
            </pre>
            <button onClick={() => window.location.reload()} style={{ marginTop:14, padding:"8px 20px", background:"#00d4ff", color:"#080c14", border:"none", borderRadius:8, cursor:"pointer", fontWeight:600 }}>
              Reload
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function Dashboard() {
  const { activeCity, currentWeather, history, loading, error, pushLiveUpdate, pushLiveAnalysis } = useWeather();
  const [liveUpdated, setLiveUpdated] = React.useState(false);
  const [connected, setConnected]     = React.useState(false);

  const onUpdate   = useCallback((p) => { pushLiveUpdate(p.data); setLiveUpdated(true); setTimeout(() => setLiveUpdated(false), 3000); }, [pushLiveUpdate]);
  const onAnalysis = useCallback((p) => { pushLiveAnalysis(p.analysis); }, [pushLiveAnalysis]);
  const { socket } = useWeatherSocket(activeCity, { onUpdate, onAnalysis });

  useEffect(() => {
    socket.on("connect",    () => setConnected(true));
    socket.on("disconnect", () => setConnected(false));
    setConnected(socket.connected);
    return () => { socket.off("connect"); socket.off("disconnect"); };
  }, [socket]);

  return (
    <div style={{ position:"relative", minHeight:"100vh" }}>
      <div className="starfield" />
      <div style={{ position:"relative", zIndex:1 }}>
        <header style={{ display:"flex", alignItems:"center", justifyContent:"space-between", padding:"18px 28px", borderBottom:"1px solid var(--sky-border)", backdropFilter:"blur(12px)", background:"rgba(8,12,20,0.7)", position:"sticky", top:0, zIndex:50, gap:20 }}>
          <div style={{ display:"flex", alignItems:"center", gap:10, flexShrink:0 }}>
            <Cloud size={22} color="var(--cyan)" />
            <span style={{ fontFamily:"var(--font-mono)", fontWeight:700, fontSize:"1rem", letterSpacing:"0.08em", color:"var(--cyan)" }}>
              SKY<span style={{ color:"var(--text-secondary)" }}>WATCHER</span>
            </span>
          </div>
          <div style={{ flex:1, maxWidth:460 }}><CitySearch /></div>
          <div style={{ display:"flex", alignItems:"center", gap:6, fontSize:"0.75rem", color:connected?"var(--green)":"var(--text-muted)", flexShrink:0, background:connected?"var(--green-dim)":"var(--sky-panel)", border:`1px solid ${connected?"rgba(0,229,160,0.25)":"var(--sky-border)"}`, borderRadius:20, padding:"4px 12px" }}>
            {connected
              ? <span style={{ width:6, height:6, borderRadius:"50%", background:"var(--green)", animation:"pulse-live 2s ease-in-out infinite", flexShrink:0 }} />
              : <WifiOff size={12} />}
            <span style={{ fontFamily:"var(--font-mono)", fontWeight:500 }}>{connected?"Live":"Offline"}</span>
          </div>
        </header>

        <main style={{ display:"flex", gap:24, padding:"28px", maxWidth:1280, margin:"0 auto", alignItems:"flex-start" }}>
          <ErrorBoundary><CitySidebar /></ErrorBoundary>
          <div style={{ flex:1, minWidth:0 }}>
            {loading && (
              <div style={{ display:"flex", flexDirection:"column", gap:16 }}>
                {[160,220,180].map((h,i) => <div key={i} className="skeleton" style={{ height:h, borderRadius:12 }} />)}
              </div>
            )}
            {error && !loading && (
              <div style={{ background:"var(--red-dim)", border:"1px solid rgba(255,77,106,0.3)", borderRadius:12, padding:"20px 24px", color:"var(--red)", fontWeight:500 }}>{error}</div>
            )}
            {!activeCity && !loading && !error && (
              <div style={{ textAlign:"center", padding:"80px 24px", color:"var(--text-muted)" }}>
                <Cloud size={56} color="var(--sky-muted)" style={{ margin:"0 auto 20px" }} />
                <h2 style={{ fontSize:"1.4rem", color:"var(--text-secondary)", marginBottom:10 }}>Start monitoring a city</h2>
                <p style={{ fontSize:"0.9rem", lineHeight:1.6 }}>Search for any city above to see real-time weather data,<br />AI-powered insights, and anomaly alerts.</p>
              </div>
            )}
            {activeCity && !loading && currentWeather && (
              <div style={{ display:"flex", flexDirection:"column", gap:20 }}>
                <div style={{ display:"grid", gridTemplateColumns:"1fr 360px", gap:20, alignItems:"start" }}>
                  <ErrorBoundary><WeatherCard data={currentWeather} liveUpdated={liveUpdated} /></ErrorBoundary>
                  <div style={{ display:"flex", flexDirection:"column", gap:16 }}>
                    <ErrorBoundary><AIInsights /></ErrorBoundary>
                    <ErrorBoundary><AlertsPanel /></ErrorBoundary>
                  </div>
                </div>
                <ErrorBoundary><HistoryChart history={history} /></ErrorBoundary>
                <ErrorBoundary><ForecastStrip /></ErrorBoundary>
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <WeatherProvider>
        <Dashboard />
      </WeatherProvider>
    </ErrorBoundary>
  );
}
