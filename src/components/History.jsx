import React from "react";
import { AIRLINES } from "../data/staticData";
import { formatAlt, formatSpeed, statusStyle } from "../utils/helpers";

const STAMP_COLORS = ["#8b4513","#1a3a5c","#2d5a27","#7a1e1e","#1a4a4a","#4a2a6a","#4a3a0a","#2a0a4a"];

function PassportStamp({ flight, onClick }) {
  const color = STAMP_COLORS[parseInt(flight.hex || "0", 16) % STAMP_COLORS.length];
  return (
    <div onClick={onClick} title={`${flight.callsign} · ${flight.origin || "?"} → ${flight.dest || "?"}`}
      style={{ width:76,height:76,border:`2.5px solid ${color}`,borderRadius:"50%",display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",background:`${color}20`,cursor:"pointer",position:"relative",flexShrink:0,transition:"transform 0.15s,box-shadow 0.15s" }}
      onMouseEnter={e=>{e.currentTarget.style.transform="scale(1.08)";e.currentTarget.style.boxShadow=`0 0 14px ${color}66`;}}
      onMouseLeave={e=>{e.currentTarget.style.transform="scale(1)";e.currentTarget.style.boxShadow="none";}}>
      <div style={{ position:"absolute",inset:4,border:`1px solid ${color}`,borderRadius:"50%",opacity:0.4 }}/>
      <div style={{ color:"var(--text)",fontSize:10,fontWeight:700,letterSpacing:"0.02em",zIndex:1 }}>{flight.callsign}</div>
      <div style={{ color,fontSize:8,zIndex:1 }}>{flight.origin || "????"}</div>
      <div style={{ color:"var(--dim)",fontSize:7,zIndex:1 }}>→ {flight.dest || "????"}</div>
      {flight.source === "live" && <div style={{ color:"#2d8a4f",fontSize:7,zIndex:1 }}>● LIVE</div>}
    </div>
  );
}

export default function History({ history, onSelect }) {
  if (history.length === 0) {
    return (
      <div style={{ display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",flex:1,color:"var(--faint)" }}>
        <div style={{ fontSize:48,marginBottom:16 }}>🛂</div>
        <div style={{ fontSize:15,color:"var(--dim)" }}>No stamps yet</div>
        <div style={{ fontSize:11,marginTop:6 }}>Click any aircraft to start collecting</div>
      </div>
    );
  }

  const liveCount = history.filter(f => f.source === "live").length;
  const airlines  = [...new Set(history.map(f => f.airline).filter(Boolean))];

  return (
    <div style={{ padding:12,overflowY:"auto",flex:1 }}>
      <div style={{ display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:14,flexWrap:"wrap",gap:8 }}>
        <div>
          <div style={{ color:"var(--gold)",fontSize:14,fontWeight:700,letterSpacing:"0.06em" }}>SESSION PASSPORT</div>
          <div style={{ color:"var(--dim)",fontSize:11,marginTop:2 }}>
            {history.length} aircraft tracked · {liveCount} live ADS-B
          </div>
        </div>
        <div style={{ color:"var(--faint)",fontSize:9,letterSpacing:"0.1em",textTransform:"uppercase" }}>
          {new Date().toUTCString().slice(0,16)} UTC
        </div>
      </div>

      {/* Stamps */}
      <div className="card">
        <div className="lbl">Passport Stamps</div>
        <div style={{ display:"flex",flexWrap:"wrap",gap:12 }}>
          {history.map(f => <PassportStamp key={f.id} flight={f} onClick={() => onSelect(f)} />)}
        </div>
      </div>

      {/* Airlines flown */}
      <div className="card">
        <div className="lbl">Airlines Encountered</div>
        <div style={{ display:"flex",flexWrap:"wrap",gap:6 }}>
          {airlines.map(code => (
            <span key={code} style={{ background:"var(--bg2)",border:"1px solid var(--bdr2)",color:"var(--gold)",fontSize:10,padding:"3px 9px",borderRadius:2,letterSpacing:"0.05em" }}>
              {code} · {AIRLINES[code] || code}
            </span>
          ))}
        </div>
      </div>

      {/* Session log table */}
      <div className="card">
        <div className="lbl">Session Log — {history.length} entries</div>
        <table>
          <thead>
            <tr>
              {["Callsign","Hex","Airline","Route","Type","Status","Alt","Spd","Source"].map(h => (
                <th key={h}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {history.map(f => {
              const sc = statusStyle(f.status);
              return (
                <tr key={f.id} onClick={() => onSelect(f)}>
                  <td style={{ color:"var(--gold)",fontWeight:700 }}>{f.callsign}</td>
                  <td style={{ color:"var(--dim)",fontFamily:"var(--font-mono)",fontSize:10 }}>{f.hex}</td>
                  <td style={{ color:"var(--dim)",fontSize:10 }}>{(AIRLINES[f.airline] || f.airline || "—").split(" ")[0]}</td>
                  <td style={{ fontFamily:"var(--font-mono)",fontSize:10 }}>{f.origin || "?"} → {f.dest || "?"}</td>
                  <td style={{ color:"var(--dim)",fontSize:10 }}>{f.aircraft || "—"}</td>
                  <td><span className="badge" style={{ background:sc.bg,color:sc.color }}>{f.status}</span></td>
                  <td style={{ color:"var(--gold)",fontFamily:"var(--font-mono)" }}>{formatAlt(f.altitude)}</td>
                  <td style={{ color:"var(--gold)",fontFamily:"var(--font-mono)" }}>{formatSpeed(f.speed)}</td>
                  <td>
                    <span style={{ fontSize:9,color:f.source==="live"?"#2d8a4f":"#c87c2a",letterSpacing:"0.06em" }}>
                      {f.source === "live" ? "● LIVE" : "◌ SIM"}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
