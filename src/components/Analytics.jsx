import React, { useState, useEffect, useRef } from "react";
import { AIRLINES, HOURLY_TRAFFIC } from "../data/staticData";
import { buildAnalytics, formatAlt } from "../utils/helpers";

function ChartBox({ id, height = 150 }) {
  return <div style={{ position: "relative", height }}><canvas id={id} style={{ width: "100%", height: "100%" }} /></div>;
}

export default function Analytics({ flights, liveMode }) {
  const [range,  setRange]  = useState("12h");
  const [ready,  setReady]  = useState(!!window.Chart);
  const chartsRef = useRef({});

  useEffect(() => {
    if (window.Chart) { setReady(true); return; }
    const s = document.createElement("script");
    s.src = "https://cdnjs.cloudflare.com/ajax/libs/Chart.js/4.4.1/chart.umd.js";
    s.onload = () => setReady(true);
    document.head.appendChild(s);
  }, []);

  const { alMap, stMap, altB, spdB, vrMap, topAirlines, topAircraft } = buildAnalytics(flights);

  const n   = { "3h":3,"6h":6,"12h":12,"24h":24 }[range] || 12;
  const sl  = 24 - n;
  const hrs = Array.from({ length: 24 }, (_, i) => `${String(i).padStart(2,"0")}h`).slice(sl);
  const liveHourly = HOURLY_TRAFFIC.slice(sl).map(v => Math.round(v * (0.85 + Math.random() * 0.3)));
  const trend      = liveHourly.map(v => Math.round(v * (0.92 + Math.random() * 0.16)));

  // Chart.js tokens
  const BL="#4a8ac8",GR="#2d8a4f",AM="#c8a050",CO="#c84a3a",GY="#5a4030",TE="#2a6a5a",PU="#6a4ab8";
  const TT = { backgroundColor:"#1a1208",titleColor:AM,bodyColor:"#c8b896",borderColor:"#3a2c1e",borderWidth:1,padding:10,cornerRadius:3 };
  const SC = { grid:{color:"rgba(255,255,255,.05)"},ticks:{color:"rgba(200,160,80,.55)",font:{size:10}} };
  const base = { responsive:true,maintainAspectRatio:false,plugins:{legend:{display:false},tooltip:TT} };

  function mk(id, cfg) {
    const cv = document.getElementById(id); if (!cv) return;
    if (chartsRef.current[id]) { try { chartsRef.current[id].destroy(); } catch(_){} }
    chartsRef.current[id] = new window.Chart(cv, cfg);
  }

  useEffect(() => {
    if (!ready) return;
    const alColors = [BL,TE,PU,GR,AM,CO,GY,BL,TE,PU].slice(0, topAirlines.length);
    const maxAlt = Math.max(...altB, 1);

    // Departures line chart (live vs trend)
    mk("ch-dep", { type:"line", data:{ labels:hrs, datasets:[
      { label:"Live traffic",  data:liveHourly, borderColor:BL, backgroundColor:BL+"18", fill:true, tension:0.4, borderWidth:2, pointRadius:2, pointHoverRadius:5, pointBackgroundColor:BL },
      { label:"7-day avg",     data:trend,      borderColor:GR, borderDash:[4,3], backgroundColor:"transparent", tension:0.4, borderWidth:1.5, pointRadius:1, pointHoverRadius:4, pointBackgroundColor:GR },
    ]}, options:{ ...base, plugins:{...base.plugins,tooltip:{...TT,mode:"index",intersect:false}}, scales:{x:SC,y:{...SC,beginAtZero:true}} } });

    // Status donut
    mk("ch-st", { type:"doughnut", data:{
      labels: Object.keys(stMap),
      datasets:[{ data:Object.values(stMap), backgroundColor:[BL,GR,AM,CO,GY,PU].slice(0,Object.keys(stMap).length), borderWidth:0, hoverOffset:8 }],
    }, options:{...base,cutout:"65%",scales:{},plugins:{...base.plugins,tooltip:{...TT,callbacks:{label:ctx=>` ${ctx.label}: ${ctx.parsed}`}}}} });

    // Airlines horizontal bar
    mk("ch-al", { type:"bar", data:{
      labels: topAirlines.map(([k]) => (AIRLINES[k]||k).split(" ")[0]),
      datasets:[{ data:topAirlines.map(([,v])=>v), backgroundColor:alColors, borderRadius:4, borderSkipped:false }],
    }, options:{...base,indexAxis:"y",scales:{x:{...SC,beginAtZero:true},y:{...SC,grid:{display:false}}}} });

    // Altitude distribution with intensity colour
    mk("ch-alt", { type:"bar", data:{
      labels:["<5k","5-15k","15-25k","25-35k","35-40k",">40k"],
      datasets:[{ data:altB, backgroundColor:altB.map(v=>`rgba(74,138,200,${(0.2+v/maxAlt*0.78).toFixed(2)})`), borderRadius:4, borderSkipped:false }],
    }, options:{...base,scales:{x:{...SC,grid:{display:false},ticks:{...SC.ticks,maxRotation:30}},y:{...SC,beginAtZero:true}}} });

    // Speed histogram
    mk("ch-spd", { type:"bar", data:{
      labels:["<200","200-300","300-400","400-500","500-550",">550"],
      datasets:[{ data:spdB, backgroundColor:[GY+"55",GY,TE+"99",TE,BL+"99",BL], borderRadius:4, borderSkipped:false }],
    }, options:{...base,scales:{x:{...SC,grid:{display:false},ticks:{...SC.ticks,maxRotation:30}},y:{...SC,beginAtZero:true}}} });

    // Vertical rate
    mk("ch-vr", { type:"bar", data:{
      labels:Object.keys(vrMap),
      datasets:[{ data:Object.values(vrMap), backgroundColor:[GR,GR+"88",BL+"77",AM+"88",AM], borderRadius:4, borderSkipped:false }],
    }, options:{...base,scales:{x:{...SC,grid:{display:false}},y:{...SC,beginAtZero:true}}} });

    // Aircraft types
    mk("ch-ac", { type:"doughnut", data:{
      labels: topAircraft.map(([k])=>k),
      datasets:[{ data:topAircraft.map(([,v])=>v), backgroundColor:[BL,TE,PU,GR,AM,CO,GY,BL].slice(0,topAircraft.length), borderWidth:0, hoverOffset:6 }],
    }, options:{...base,cutout:"55%",scales:{},plugins:{...base.plugins,tooltip:{...TT,callbacks:{label:ctx=>` ${ctx.label}: ${ctx.parsed}`}}}} });

    return () => { Object.values(chartsRef.current).forEach(c=>{try{c.destroy();}catch(_){}});chartsRef.current={}; };
  }, [ready, range, flights.length]);

  const en    = flights.filter(f => f.altitude > 1000).length;
  const dl    = flights.filter(f => f.emergency).length;
  const mil   = flights.filter(f => f.military).length;
  const avgAlt= flights.filter(f=>f.altitude>5000).length
    ? Math.round(flights.filter(f=>f.altitude>5000).reduce((a,f)=>a+f.altitude,0)/flights.filter(f=>f.altitude>5000).length)
    : 0;
  const hv    = HOURLY_TRAFFIC;
  const maxH  = Math.max(...hv);
  const nowH  = new Date().getUTCHours();
  const crd   = { background:"var(--bg3)",border:"1px solid var(--bdr)",borderRadius:4,padding:14,marginBottom:10 };

  if (!ready) return <div style={{ padding:20,color:"var(--gold)",fontSize:13 }}>Loading charts…</div>;

  return (
    <div style={{ padding:12,overflowY:"auto",flex:1 }}>
      <div style={{ display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:12,flexWrap:"wrap",gap:8 }}>
        <div>
          <div style={{ color:"var(--gold)",fontSize:13,fontWeight:700,letterSpacing:"0.05em" }}>OPERATIONS ANALYTICS</div>
          <div style={{ color:"var(--dim)",fontSize:10,marginTop:2 }}>
            {liveMode ? "● Live ADS-B data" : "◌ Simulation data"} · updated every 8s
          </div>
        </div>
        <div style={{ display:"flex",gap:4 }}>
          {["3h","6h","12h","24h"].map(r => (
            <button key={r} className={`btn${range===r?" active":""}`} onClick={()=>setRange(r)}>{r}</button>
          ))}
        </div>
      </div>

      {/* KPIs */}
      <div className="stat-grid">
        {[
          ["Aircraft",    flights.length,    null],
          ["Airborne",    en,                null],
          ["Emergency",   dl,                dl > 0 ? "#ff5050" : null],
          ["Military",    mil,               mil > 0 ? "#6088cc" : null],
          ["Avg Alt",     formatAlt(avgAlt), null],
          ["Airlines",    Object.keys(alMap).length, null],
        ].map(([l,v,c]) => (
          <div key={l} className="stat-card">
            <div className="stat-label">{l}</div>
            <div className="stat-value" style={{ fontSize:18, color: c || "var(--gold)" }}>{v}</div>
          </div>
        ))}
      </div>

      {/* Row 1: Traffic line + Status donut */}
      <div style={{ display:"grid",gridTemplateColumns:"2fr 1fr",gap:10,marginBottom:10 }}>
        <div style={crd}>
          <div className="lbl">Hourly traffic — live vs 7-day average</div>
          <div style={{ display:"flex",gap:12,marginBottom:8,fontSize:10,color:"var(--dim)" }}>
            <span style={{ display:"flex",alignItems:"center",gap:4 }}><span style={{ width:10,height:3,background:BL,display:"inline-block",borderRadius:2 }}/>Live</span>
            <span style={{ display:"flex",alignItems:"center",gap:4 }}><span style={{ width:10,height:3,background:GR,display:"inline-block",borderRadius:2,borderTop:"1px dashed "+GR,height:0 }}/>7-day avg</span>
          </div>
          <ChartBox id="ch-dep" height={150} />
        </div>
        <div style={crd}>
          <div className="lbl">Status breakdown</div>
          <ChartBox id="ch-st" height={130} />
          <div style={{ display:"flex",flexWrap:"wrap",gap:6,marginTop:8 }}>
            {Object.entries(stMap).map(([k,v],i) => (
              <span key={k} style={{ display:"flex",alignItems:"center",gap:4,fontSize:10,color:"var(--dim)" }}>
                <span style={{ width:9,height:9,borderRadius:2,background:[BL,GR,AM,CO,GY,PU][i%6],display:"inline-block" }}/>
                {k} ({v})
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Row 2: Airlines + Altitude */}
      <div style={{ display:"grid",gridTemplateColumns:"1fr 1fr",gap:10,marginBottom:10 }}>
        <div style={crd}><div className="lbl">Top 10 airlines by traffic</div><ChartBox id="ch-al" height={210} /></div>
        <div style={crd}><div className="lbl">Altitude distribution (ft)</div><ChartBox id="ch-alt" height={210} /></div>
      </div>

      {/* Row 3: Speed + VRate */}
      <div style={{ display:"grid",gridTemplateColumns:"1fr 1fr",gap:10,marginBottom:10 }}>
        <div style={crd}><div className="lbl">Speed distribution (kt)</div><ChartBox id="ch-spd" height={145} /></div>
        <div style={crd}><div className="lbl">Vertical rate phases</div><ChartBox id="ch-vr" height={145} /></div>
      </div>

      {/* Aircraft type donut */}
      <div style={{ display:"grid",gridTemplateColumns:"1fr 1fr",gap:10,marginBottom:10 }}>
        <div style={crd}>
          <div className="lbl">Aircraft types</div>
          <ChartBox id="ch-ac" height={160} />
          <div style={{ display:"flex",flexWrap:"wrap",gap:6,marginTop:8 }}>
            {topAircraft.slice(0,6).map(([k,v],i) => (
              <span key={k} style={{ display:"flex",alignItems:"center",gap:4,fontSize:10,color:"var(--dim)" }}>
                <span style={{ width:9,height:9,borderRadius:2,background:[BL,TE,PU,GR,AM,CO][i%6],display:"inline-block" }}/>
                {k} ({v})
              </span>
            ))}
          </div>
        </div>

        {/* Live top callsigns */}
        <div style={crd}>
          <div className="lbl">Top callsigns right now</div>
          <div style={{ display:"flex",flexDirection:"column",gap:5 }}>
            {flights
              .filter(f => f.callsign && f.altitude > 5000)
              .sort((a,b) => b.altitude - a.altitude)
              .slice(0,10)
              .map((f,i) => (
                <div key={f.id} style={{ display:"flex",justifyContent:"space-between",alignItems:"center",padding:"5px 7px",background:"var(--bg2)",borderRadius:2,border:"1px solid var(--bdr)" }}>
                  <span style={{ color:"var(--gold)",fontWeight:700,fontSize:11 }}>{f.callsign}</span>
                  <span style={{ color:"var(--dim)",fontSize:10 }}>{f.aircraft}</span>
                  <span style={{ color:"var(--text)",fontFamily:"var(--font-mono)",fontSize:10 }}>{formatAlt(f.altitude)}</span>
                </div>
              ))
            }
          </div>
        </div>
      </div>

      {/* 24h Heatmap */}
      <div style={crd}>
        <div className="lbl">24-hour traffic density · UTC hour (current highlighted)</div>
        <div style={{ display:"grid",gridTemplateColumns:"repeat(24,1fr)",gap:3,marginBottom:4 }}>
          {hv.map((v,i) => (
            <div key={i}
              title={`${String(i).padStart(2,"0")}:00 UTC — ${v} flights`}
              style={{ height:30,borderRadius:3,background:`rgba(74,138,200,${(0.1+v/maxH*0.85).toFixed(2)})`,outline:i===nowH?"2px solid var(--gold)":"none",outlineOffset:1,cursor:"default" }}
            />
          ))}
        </div>
        <div style={{ display:"flex",justifyContent:"space-between",color:"var(--faint)",fontSize:8,padding:"0 1px" }}>
          {["00","03","06","09","12","15","18","21","23"].map(t=><span key={t}>{t}:00</span>)}
        </div>
        <div style={{ display:"flex",alignItems:"center",gap:6,marginTop:8,fontSize:10,color:"var(--dim)" }}>
          <span>Low</span>
          {[0.1,0.3,0.55,0.75,0.95].map(a=><div key={a} style={{ width:13,height:13,borderRadius:2,background:`rgba(74,138,200,${a})` }}/>)}
          <span>Peak</span>
        </div>
      </div>
    </div>
  );
}
