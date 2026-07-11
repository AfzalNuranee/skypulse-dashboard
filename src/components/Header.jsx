import React, { useState, useMemo } from "react";
import { statusStyle, formatAlt, formatSpeed } from "../utils/helpers";

export default function Header({ flights, liveMode, loading, error, stats, sbConnected, onSelect, onSupabaseClick }) {
  const [query,    setQuery]    = useState("");
  const [showDrop, setShowDrop] = useState(false);
  const [searching,setSearching]= useState(false);

  const localResults = useMemo(() => {
    if (query.length < 2) return [];
    const q = query.toUpperCase();
    return flights.filter(f =>
      f.callsign.includes(q) || f.hex.includes(q) ||
      f.reg.includes(q)      || f.airline.includes(q) ||
      (f.origin  && f.origin.includes(q)) ||
      (f.dest    && f.dest.includes(q))
    ).slice(0, 8);
  }, [query, flights]);

  function handleInput(e) {
    setQuery(e.target.value);
    setShowDrop(e.target.value.length >= 2);
  }

  function pick(f) { onSelect(f); setQuery(""); setShowDrop(false); }

  return (
    <header style={{
      background: "var(--bg2)", borderBottom: "1px solid var(--bdr2)",
      padding: "8px 14px", display: "flex", alignItems: "center",
      gap: 10, flexWrap: "wrap", flexShrink: 0, zIndex: 50,
    }}>
      {/* Logo */}
      <div style={{ color: "var(--gold)", fontSize: 17, fontWeight: 700, letterSpacing: "0.07em", flexShrink: 0 }}>
        ✈ SKYPULSE
      </div>

      {/* Live mode badge */}
      <div style={{
        padding: "2px 8px", borderRadius: 2, fontSize: 9, letterSpacing: "0.1em",
        fontWeight: 700, flexShrink: 0,
        background: liveMode ? "#1a3a2a" : "#2a1e10",
        color:      liveMode ? "#4aaa7a" : "#c87c2a",
        border:     `1px solid ${liveMode ? "#2d8a4f" : "#c87c2a"}`,
      }}>
        {loading ? "LOADING…" : liveMode ? "● ADS-B LIVE" : "◌ SIMULATION"}
      </div>

      {/* Stats ticker */}
      <div style={{ flex: 1, fontSize: 11, color: "var(--gold)", letterSpacing: "0.04em", overflow: "hidden", whiteSpace: "nowrap", minWidth: 0 }}>
        {stats.total} AIRCRAFT · {stats.airborne} AIRBORNE · {stats.countries} AIRLINES
      </div>

      {/* Error banner */}
      {error && (
        <div style={{ fontSize: 9, color: "#c87c2a", letterSpacing: "0.06em", flexShrink: 0 }}>
          ⚠ {error}
        </div>
      )}

      {/* Search */}
      <div style={{ position: "relative", width: 260, flexShrink: 0 }}>
        <input
          value={query}
          onChange={handleInput}
          onBlur={() => setTimeout(() => setShowDrop(false), 150)}
          placeholder="Search callsign / hex / reg / airline…"
          style={{ width: "100%" }}
        />
        {showDrop && localResults.length > 0 && (
          <div style={{
            position: "absolute", top: "110%", left: 0, right: 0,
            background: "var(--bg2)", border: "1px solid var(--bdr2)",
            borderRadius: 2, zIndex: 200, maxHeight: 280, overflowY: "auto",
          }}>
            {localResults.map(f => {
              const sc = statusStyle(f.status);
              return (
                <div key={f.id} onMouseDown={() => pick(f)} style={{
                  padding: "7px 10px", borderBottom: "1px solid var(--bdr)",
                  cursor: "pointer", display: "flex", justifyContent: "space-between",
                  alignItems: "center", gap: 6, fontSize: 11,
                }}>
                  <span style={{ color: "var(--gold)", fontWeight: 700 }}>{f.callsign}</span>
                  <span style={{ color: "var(--dim)", fontSize: 10 }}>{f.aircraftName || f.aircraft}</span>
                  <span style={{ color: "var(--dim)", fontSize: 10 }}>{formatAlt(f.altitude)}</span>
                  <span className="badge" style={{ background: sc.bg, color: sc.color }}>{f.status}</span>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Supabase */}
      {/* <button onClick={onSupabaseClick} style={{
        padding: "5px 10px", fontSize: 10, letterSpacing: "0.08em",
        background: sbConnected ? "#1a3a2a" : "#2a1e10",
        border: `1px solid ${sbConnected ? "var(--green)" : "var(--orange)"}`,
        color: sbConnected ? "#4aaa7a" : "var(--orange)",
        borderRadius: 2, cursor: "pointer", fontFamily: "var(--font-mono)", flexShrink: 0,
      }}>
        {sbConnected ? "● SUPABASE" : "○ SUPABASE"}
      </button> */}

      {/* Pulse */}
      <div style={{ display: "flex", alignItems: "center", gap: 5, flexShrink: 0 }}>
        <div style={{
          width: 7, height: 7, borderRadius: "50%",
          background: liveMode ? "#2d8a4f" : "#c87c2a",
          animation: "blink 2s infinite",
        }} />
        <span style={{ fontSize: 8, color: "var(--faint)", letterSpacing: "0.1em" }}>
          {liveMode ? "LIVE" : "SIM"}
        </span>
      </div>
    </header>
  );
}
