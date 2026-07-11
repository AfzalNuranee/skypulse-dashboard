import React from "react";
import WorldMap from "./WorldMap";
import { AIRLINES } from "../data/staticData";
import { formatAlt, formatSpeed, formatVRate, statusStyle } from "../utils/helpers";

function SortableTH({ label, field, sortField, sortAsc, onSort }) {
  const active = sortField === field;
  return (
    <th onClick={() => onSort(field)} style={{ color: active ? "var(--gold)" : undefined }}>
      {label}{active ? (sortAsc ? " ▲" : " ▼") : ""}
    </th>
  );
}

const COLS = [
  ["callsign","Callsign"], ["airlineName","Airline"], ["aircraft","Type"],
  ["origin","From"], ["dest","To"], ["status","Status"],
  ["altitude","Alt"], ["speed","Spd"], ["heading","Hdg"], ["vrate","V/S"],
];

export default function LiveBoard({ flights, paged, selectedFlight, sortField, sortAsc, onSort, onSelect, apiKey }) {
  const enRoute  = flights.filter(f => f.altitude > 1000).length;
  const delayed  = flights.filter(f => f.status === "Emergency").length;
  const military = flights.filter(f => f.military).length;
  const avgAlt   = flights.length
    ? Math.round(flights.filter(f => f.altitude > 5000).reduce((a, f) => a + f.altitude, 0) / (flights.filter(f => f.altitude > 5000).length || 1))
    : 0;

  return (
    <div style={{ padding: 12, overflowY: "auto", flex: 1 }}>

      {/* KPI strip */}
      <div className="stat-grid">
        {[
          ["Tracking",  flights.length],
          ["Airborne",  enRoute],
          ["Military",  military],
          ["Emergency", delayed],
          ["Avg Alt",   formatAlt(avgAlt)],
        ].map(([l, v]) => (
          <div key={l} className="stat-card">
            <div className="stat-label">{l}</div>
            <div className="stat-value" style={{ fontSize: l === "Emergency" && v > 0 ? 20 : undefined, color: l === "Emergency" && v > 0 ? "#ff5050" : undefined }}>{v}</div>
          </div>
        ))}
      </div>

      {/* Departure board table */}
      <div className="card" style={{ padding: 0, overflow: "hidden", marginBottom: 12 }}>
        <div style={{ padding: "5px 12px", borderBottom: "1px solid var(--bdr)", fontSize: 8, color: "var(--faint)", letterSpacing: "0.15em", display: "flex", justifyContent: "space-between" }}>
          <span>LIVE ADS-B BOARD — {paged.length} SHOWN</span>
          <span style={{ color: "var(--bdr3)" }}>{new Date().toUTCString().slice(17, 25)} UTC</span>
        </div>
        <div style={{ maxHeight: 300, overflowY: "auto" }}>
          <table>
            <thead>
              <tr>
                {COLS.map(([f, l]) => (
                  <SortableTH key={f} label={l} field={f} sortField={sortField} sortAsc={sortAsc} onSort={onSort} />
                ))}
              </tr>
            </thead>
            <tbody>
              {paged.map(f => {
                const sc = statusStyle(f.status);
                const isSel = selectedFlight && selectedFlight.id === f.id;
                return (
                  <tr key={f.id} onClick={() => onSelect(f)}
                    style={{ background: isSel ? "var(--bg4)" : undefined }}>
                    <td style={{ color: f.emergency ? "#ff5050" : f.military ? "#6088cc" : "var(--gold)", fontWeight: 700 }}>
                      {f.emergency ? "🆘 " : f.military ? "🎖 " : ""}{f.callsign}
                    </td>
                    <td style={{ color: "var(--dim)", fontSize: 10 }}>
                      {f.airlineName && f.airlineName !== "Unknown" ? f.airlineName.split(" ").slice(0,2).join(" ") : "—"}
                    </td>
                    <td style={{ color: "var(--dim)", fontSize: 10, fontFamily: "var(--font-mono)" }}>{f.aircraft || "—"}</td>
                    <td style={{ fontFamily: "var(--font-mono)", fontSize: 10 }}>{f.origin || "—"}</td>
                    <td style={{ fontFamily: "var(--font-mono)", fontSize: 10 }}>{f.dest || "—"}</td>
                    <td>
                      <span className="badge" style={{ background: sc.bg, color: sc.color }}>{f.status}</span>
                    </td>
                    <td style={{ color: "var(--gold)", fontFamily: "var(--font-mono)" }}>{formatAlt(f.altitude)}</td>
                    <td style={{ color: "var(--gold)", fontFamily: "var(--font-mono)" }}>{formatSpeed(f.speed)}</td>
                    <td style={{ color: "var(--dim)", fontSize: 10 }}>{Math.round(f.heading || 0)}°</td>
                    <td style={{ color: f.vrate > 100 ? "#6acc6a" : f.vrate < -100 ? "#c8c050" : "var(--dim)", fontSize: 10 }}>
                      {f.vrate > 100 ? "▲" : f.vrate < -100 ? "▼" : "▬"} {Math.abs(f.vrate || 0)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Google Map */}
      <div className="card" style={{ padding: 0, overflow: "hidden", height: 400 }}>
        <div style={{ padding: "5px 12px", borderBottom: "1px solid var(--bdr)", fontSize: 8, color: "var(--faint)", letterSpacing: "0.15em" }}>
          LIVE TRAFFIC MAP · {flights.length} AIRCRAFT · CLICK TO SELECT
        </div>
        <WorldMap
          flights={flights}
          selectedFlight={selectedFlight}
          onSelectFlight={onSelect}
          height={368}
          apiKey={apiKey}
        />
      </div>
    </div>
  );
}
