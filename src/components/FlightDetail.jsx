import React from "react";
import Gauge    from "./Gauge";
import Compass  from "./Compass";
import WorldMap from "./WorldMap";
import { AIRPORTS } from "../data/staticData";
import { formatAlt, formatSpeed, formatVRate, formatHdg, statusStyle } from "../utils/helpers";

function DataCell({ label, value, highlight }) {
  return (
    <div style={{ padding: "7px 9px", background: "var(--bg2)", border: "1px solid var(--bdr)", borderRadius: 2 }}>
      <div style={{ color: "var(--faint)", fontSize: 8, letterSpacing: "0.1em", textTransform: "uppercase" }}>{label}</div>
      <div style={{ color: highlight ? "var(--gold)" : "var(--text)", fontSize: 11, marginTop: 2, fontFamily: "var(--font-mono)" }}>{value || "—"}</div>
    </div>
  );
}

export default function FlightDetail({ flight, allFlights, apiKey }) {
  if (!flight) {
    return (
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", flex: 1, color: "var(--faint)" }}>
        <div style={{ fontSize: 44, marginBottom: 14 }}>✈</div>
        <div style={{ fontSize: 15, color: "var(--dim)" }}>No flight selected</div>
        <div style={{ fontSize: 11, marginTop: 6 }}>Search or click any aircraft on the map</div>
      </div>
    );
  }

  const f   = flight;
  const sc  = statusStyle(f.status);
  const vrColor = Math.abs(f.vrate) < 64 ? "#4a8ac8" : f.vrate > 0 ? "#6acc6a" : "#c8c050";
  const originAp = f.origin && AIRPORTS[f.origin];
  const destAp   = f.dest   && AIRPORTS[f.dest];

  return (
    <div style={{ padding: 12, overflowY: "auto", flex: 1 }}>

      {/* Flight header */}
      <div className="card" style={{ borderColor: f.emergency ? "#ff5050" : f.military ? "#6088cc" : "rgba(200,160,80,0.3)", marginBottom: 10 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 10, marginBottom: 12 }}>
          <div>
            {f.emergency && <div style={{ color: "#ff5050", fontSize: 11, fontWeight: 700, marginBottom: 4 }}>🆘 EMERGENCY DECLARED</div>}
            {f.military  && <div style={{ color: "#6088cc", fontSize: 11, fontWeight: 700, marginBottom: 4 }}>🎖 MILITARY AIRCRAFT</div>}
            <div style={{ color: "var(--dim)", fontSize: 10, marginBottom: 2 }}>{f.airlineName}</div>
            <div style={{ fontSize: 30, fontWeight: 700, letterSpacing: "0.04em", lineHeight: 1, color: f.emergency ? "#ff5050" : "var(--text)" }}>
              {f.callsign}
            </div>
            <div style={{ color: "var(--faint)", fontSize: 10, marginTop: 3 }}>
              ICAO {f.hex} · {f.reg} · {f.squawk !== "----" ? `Squawk ${f.squawk}` : ""}
            </div>
          </div>
          <div style={{ textAlign: "right" }}>
            <span className="badge" style={{ background: sc.bg, color: sc.color }}>{f.status}</span>
            <div style={{ color: "var(--dim)", fontSize: 10, marginTop: 7 }}>{f.aircraftName}</div>
            <div style={{ color: "var(--faint)", fontSize: 9 }}>{f.aircraft} · {f.seats ? `${f.seats} seats` : "—"}</div>
            {f.rssi !== null && (
              <div style={{ color: "var(--faint)", fontSize: 9, marginTop: 3 }}>Signal: {f.rssi?.toFixed(1)} dBFS</div>
            )}
          </div>
        </div>

        {/* Route bar */}
        {(f.origin || f.dest) && (
          <div style={{ display: "flex", alignItems: "center", gap: 10, paddingTop: 10, borderTop: "1px solid var(--bdr)" }}>
            <div>
              <div style={{ fontSize: 22, fontWeight: 700, fontFamily: "var(--font-mono)" }}>{f.origin || "UNKN"}</div>
              <div style={{ color: "var(--dim)", fontSize: 9 }}>{originAp ? originAp.city : ""}</div>
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ textAlign: "center", color: "var(--faint)", fontSize: 10 }}>————✈————</div>
            </div>
            <div style={{ textAlign: "right" }}>
              <div style={{ fontSize: 22, fontWeight: 700, fontFamily: "var(--font-mono)" }}>{f.dest || "UNKN"}</div>
              <div style={{ color: "var(--dim)", fontSize: 9 }}>{destAp ? destAp.city : ""}</div>
            </div>
          </div>
        )}
      </div>

      {/* Cockpit instruments */}
      <div className="card" style={{ marginBottom: 10 }}>
        <div className="lbl">Cockpit Instruments</div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", justifyContent: "center" }}>
          <Gauge label="Altitude"  value={f.altitude}        min={0}   max={45000} unit="ft"  color="var(--gold)" />
          <Gauge label="Airspeed"  value={f.speed}           min={0}   max={650}   unit="kt"  color="#7ab8cd"     />
          <Gauge label="Vert Rate" value={Math.abs(f.vrate)} min={0}   max={4000}  unit="fpm" color={vrColor}     />
          <Compass heading={f.heading} />
        </div>
      </div>

      {/* Real ADS-B data grid */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(145px,1fr))", gap: 7, marginBottom: 10 }}>
        <DataCell label="Callsign"     value={f.callsign}            highlight />
        <DataCell label="ICAO Hex"     value={f.hex}                 highlight />
        <DataCell label="Registration" value={f.reg}                 />
        <DataCell label="Aircraft"     value={f.aircraft}            />
        <DataCell label="Squawk"       value={f.squawk}              />
        <DataCell label="Latitude"     value={f.lat ? f.lat.toFixed(5) + "°" : "—"} />
        <DataCell label="Longitude"    value={f.lon ? f.lon.toFixed(5) + "°" : "—"} />
        <DataCell label="Altitude"     value={formatAlt(f.altitude)} highlight />
        <DataCell label="Ground Speed" value={formatSpeed(f.speed)}  highlight />
        <DataCell label="Heading"      value={formatHdg(f.heading)}  />
        <DataCell label="Vert Rate"    value={formatVRate(f.vrate)}  />
        <DataCell label="Messages"     value={f.messages ? f.messages.toLocaleString() : "—"} />
        <DataCell label="Last Seen"    value={f.seen !== undefined ? `${f.seen}s ago` : "—"} />
        <DataCell label="Signal (RSSI)" value={f.rssi !== null ? `${f.rssi?.toFixed(1)} dBFS` : "—"} />
        <DataCell label="Origin"       value={f.origin || "—"}       />
        <DataCell label="Destination"  value={f.dest   || "—"}       />
      </div>

      {/* Tracking map */}
      <div className="card" style={{ padding: 0, overflow: "hidden", marginBottom: 10, height: 320 }}>
        <div style={{ padding: "5px 12px", borderBottom: "1px solid var(--bdr)", fontSize: 8, color: "var(--faint)", letterSpacing: "0.15em" }}>
          TRACKING: {f.callsign} · {f.lat?.toFixed(4)}° {f.lon?.toFixed(4)}°
        </div>
        <WorldMap
          flights={allFlights}
          selectedFlight={f}
          onSelectFlight={() => {}}
          height={285}
          apiKey={apiKey}
        />
      </div>
    </div>
  );
}
