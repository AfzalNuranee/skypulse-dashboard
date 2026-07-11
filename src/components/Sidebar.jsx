import React from "react";
import { AIRLINES } from "../data/staticData";
import { formatAlt, formatSpeed, statusStyle } from "../utils/helpers";

function BoardingPass({ f, onSelect, selected }) {
  const sc = statusStyle(f.status);
  return (
    <div onClick={() => onSelect(f)} style={{
      background: selected ? "var(--bg4)" : "var(--bg3)",
      border: `1px solid ${selected ? "var(--gold)" : f.emergency ? "#ff505055" : "var(--bdr)"}`,
      borderRadius: 3, padding: "8px 10px 8px 16px",
      marginBottom: 5, cursor: "pointer", position: "relative",
      transition: "border-color 0.15s",
    }}>
      <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: 4, backgroundImage: "radial-gradient(circle at -3px 8px,transparent 3px,rgba(200,160,80,0.15) 3px)", backgroundSize: "8px 16px" }} />

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
        <div>
          <div style={{ color: "var(--dim)", fontSize: 8 }}>
            {f.airlineName && f.airlineName !== "Unknown" ? f.airlineName : f.airline}
          </div>
          <div style={{ color: f.emergency ? "#ff5050" : f.military ? "#6088cc" : "var(--text)", fontSize: 13, fontWeight: 700, letterSpacing: "0.03em" }}>
            {f.emergency ? "🆘 " : f.military ? "🎖 " : ""}{f.callsign}
          </div>
        </div>
        <span className="badge" style={{ background: sc.bg, color: sc.color }}>{f.status}</span>
      </div>

      {/* Route */}
      <div style={{ display: "flex", alignItems: "center", gap: 5, marginBottom: 4 }}>
        <div style={{ color: "var(--text)", fontSize: 13, fontWeight: 700, fontFamily: "var(--font-mono)" }}>{f.origin || "????"}</div>
        <div style={{ flex: 1, textAlign: "center", color: "var(--faint)", fontSize: 9 }}>——✈——</div>
        <div style={{ color: "var(--text)", fontSize: 13, fontWeight: 700, fontFamily: "var(--font-mono)" }}>{f.dest || "????"}</div>
      </div>

      {/* Stats row */}
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
        {[
          ["ALT", formatAlt(f.altitude)],
          ["SPD", formatSpeed(f.speed)],
          ["HDG", Math.round(f.heading || 0) + "°"],
          ["TYP", f.aircraft || "—"],
        ].map(([l, v]) => (
          <div key={l}>
            <div style={{ color: "var(--faint)", fontSize: 7, letterSpacing: "0.1em" }}>{l}</div>
            <div style={{ color: "var(--gold)", fontSize: 10 }}>{v}</div>
          </div>
        ))}
      </div>

      {/* RSSI signal bar */}
      {f.rssi !== null && f.rssi !== undefined && (
        <div style={{ marginTop: 5, display: "flex", alignItems: "center", gap: 5 }}>
          <div style={{ color: "var(--faint)", fontSize: 7, letterSpacing: "0.1em" }}>SIGNAL</div>
          <div style={{ flex: 1, background: "var(--bg)", height: 3, borderRadius: 2 }}>
            <div style={{
              height: "100%", borderRadius: 2,
              width: `${Math.min(100, Math.max(0, (f.rssi + 50) * 2))}%`,
              background: f.rssi > -15 ? "#2d8a4f" : f.rssi > -25 ? "#c8a050" : "#c84a3a",
              transition: "width 0.8s",
            }} />
          </div>
          <div style={{ color: "var(--dim)", fontSize: 7 }}>{f.rssi?.toFixed(0)} dB</div>
        </div>
      )}
    </div>
  );
}

export default function Sidebar({
  flights, filtered, paged, page, totalPages,
  selectedId, filterAirline, filterStatus, airlineOptions,
  onSelect, onFilterAirline, onFilterStatus, onClearFilters, onPageChange,
}) {
  const enRoute  = flights.filter(f => f.altitude > 1000).length;
  const emergency = flights.filter(f => f.emergency).length;
  const military  = flights.filter(f => f.military).length;

  return (
    <aside style={{ width: 278, background: "var(--bg2)", borderRight: "1px solid var(--bdr)", overflowY: "auto", padding: 10, flexShrink: 0 }}>
      <div className="lbl">Filters</div>
      <div style={{ display: "flex", gap: 5, marginBottom: 8, flexWrap: "wrap" }}>
        <select value={filterAirline} onChange={e => onFilterAirline(e.target.value)} style={{ flex: 1, minWidth: 90 }}>
          <option value="">All Airlines</option>
          {airlineOptions.map(a => <option key={a} value={a}>{AIRLINES[a] || a}</option>)}
        </select>
        <select value={filterStatus} onChange={e => onFilterStatus(e.target.value)} style={{ flex: 1, minWidth: 80 }}>
          <option value="">All Status</option>
          {["En Route","Climbing","Descending","Ground","Emergency","Military"].map(s => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </div>

      {(filterAirline || filterStatus) && (
        <button className="btn" onClick={onClearFilters} style={{ width: "100%", marginBottom: 8 }}>✕ Clear</button>
      )}

      <div className="lbl" style={{ display: "flex", justifyContent: "space-between" }}>
        <span>{filtered.length} aircraft</span>
        {filtered.length !== flights.length && <span style={{ color: "var(--gold)" }}>filtered</span>}
      </div>

      {paged.map(f => (
        <BoardingPass key={f.id} f={f} onSelect={onSelect} selected={selectedId === f.id} />
      ))}

      {totalPages > 1 && (
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", margin: "6px 0 10px" }}>
          <button className="btn" onClick={() => onPageChange(-1)} disabled={page === 0}>← Prev</button>
          <span style={{ color: "var(--dim)", fontSize: 10 }}>{page + 1} / {totalPages}</span>
          <button className="btn" onClick={() => onPageChange(1)} disabled={page === totalPages - 1}>Next →</button>
        </div>
      )}

      <div style={{ borderTop: "1px solid var(--bdr)", paddingTop: 8, marginTop: 4 }}>
        <div className="lbl">Dispatch Log</div>
        {[
          { warn: false, msg: `${enRoute} aircraft airborne` },
          { warn: emergency > 0, msg: `${emergency} emergency squawk${emergency !== 1 ? "s" : ""}` },
          { warn: false, msg: `${military} military contacts` },
          { warn: false, msg: `${flights.filter(f => f.altitude > 40000).length} above FL400` },
        ].map((n, i) => (
          <div key={i} style={{ padding: "5px 7px", marginBottom: 4, borderLeft: `3px solid ${n.warn ? "#ff5050" : "var(--gold)"}`, background: "var(--bg)", fontSize: 10, lineHeight: 1.5, color: n.warn ? "#ff8080" : "var(--text)" }}>
            {n.msg}
          </div>
        ))}
      </div>
    </aside>
  );
}
