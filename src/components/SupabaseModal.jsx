import React, { useState } from "react";

const SQL = `CREATE TABLE IF NOT EXISTS flights (
  id          TEXT PRIMARY KEY,
  hex         TEXT,
  callsign    TEXT,
  airline     TEXT,
  origin      TEXT,
  dest        TEXT,
  aircraft    TEXT,
  reg         TEXT,
  altitude    FLOAT,
  speed       FLOAT,
  heading     FLOAT,
  lat         FLOAT,
  lon         FLOAT,
  vrate       FLOAT,
  squawk      TEXT,
  status      TEXT,
  emergency   BOOLEAN DEFAULT FALSE,
  military    BOOLEAN DEFAULT FALSE,
  rssi        FLOAT,
  messages    INT,
  seen        INT,
  source      TEXT,
  updated_at  TIMESTAMPTZ DEFAULT NOW()
);
ALTER TABLE flights ENABLE ROW LEVEL SECURITY;
CREATE POLICY "anon_read" ON flights FOR SELECT USING (true);`;

export default function SupabaseModal({ onClose, onSave }) {
  const [url,        setUrl]        = useState(localStorage.getItem("sp_url") || "");
  const [key,        setKey]        = useState(localStorage.getItem("sp_key") || "");
  const [showSQL,    setShowSQL]    = useState(false);
  const [testing,    setTesting]    = useState(false);
  const [testResult, setTestResult] = useState(null);

  async function test() {
    if (!url || !key) return;
    setTesting(true); setTestResult(null);
    try {
      const r = await fetch(`${url.replace(/\/$/,"")}/rest/v1/flights?select=id&limit=1`, {
        headers: { apikey: key, Authorization: `Bearer ${key}` },
        signal: AbortSignal.timeout(6000),
      });
      setTestResult(r.ok ? "success" : `error — HTTP ${r.status}`);
    } catch (e) { setTestResult("error — " + e.message); }
    setTesting(false);
  }

  return (
    <div style={{ position:"fixed",inset:0,background:"rgba(0,0,0,0.82)",zIndex:1000,display:"flex",alignItems:"center",justifyContent:"center" }}>
      <div style={{ background:"var(--bg2)",border:"1px solid var(--bdr2)",borderRadius:4,padding:24,width:500,maxWidth:"92vw",maxHeight:"90vh",overflowY:"auto" }}>

        <div style={{ display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:16 }}>
          <div>
            <div style={{ color:"var(--gold)",fontSize:16,fontWeight:700 }}>Supabase Configuration</div>
            <div style={{ color:"var(--dim)",fontSize:11,marginTop:4,lineHeight:1.5 }}>
              Persist live ADS-B flight snapshots across sessions. Without this, data resets on page reload.
            </div>
          </div>
          <button onClick={onClose} style={{ background:"none",border:"none",color:"var(--dim)",cursor:"pointer",fontSize:20,lineHeight:1 }}>✕</button>
        </div>

        <div style={{ marginBottom:12 }}>
          <div style={{ color:"var(--dim)",fontSize:9,letterSpacing:"0.1em",textTransform:"uppercase",marginBottom:5 }}>Supabase Project URL</div>
          <input style={{ width:"100%" }} placeholder="https://xxxxxxxxxxxx.supabase.co" value={url} onChange={e=>setUrl(e.target.value)} />
        </div>
        <div style={{ marginBottom:16 }}>
          <div style={{ color:"var(--dim)",fontSize:9,letterSpacing:"0.1em",textTransform:"uppercase",marginBottom:5 }}>Anon Public Key</div>
          <input style={{ width:"100%" }} type="password" placeholder="eyJ…" value={key} onChange={e=>setKey(e.target.value)} />
        </div>

        {testResult && (
          <div style={{ padding:"7px 10px",marginBottom:12,borderRadius:2,fontSize:11,background:testResult==="success"?"#1a3a2a":"#3a1a0e",color:testResult==="success"?"#4aaa7a":"#c87c2a",border:`1px solid ${testResult==="success"?"#2d8a4f":"#c87c2a"}` }}>
            {testResult === "success" ? "✓ Connected — flights table found" : `✗ ${testResult}`}
          </div>
        )}

        <div style={{ marginBottom:16 }}>
          <button className="btn" onClick={()=>setShowSQL(v=>!v)} style={{ width:"100%",textAlign:"left",padding:"6px 10px" }}>
            {showSQL ? "▼" : "▶"} View required SQL schema
          </button>
          {showSQL && (
            <pre style={{ background:"var(--bg)",border:"1px solid var(--bdr)",borderRadius:2,padding:10,fontSize:10,color:"var(--gold)",lineHeight:1.6,overflowX:"auto",marginTop:4,whiteSpace:"pre-wrap" }}>
              {SQL}
            </pre>
          )}
        </div>

        <div style={{ padding:"8px 10px",background:"var(--bg)",border:"1px solid var(--bdr)",borderRadius:2,marginBottom:16,fontSize:10,color:"var(--faint)",lineHeight:1.6 }}>
          SkyPulse works fully offline without Supabase — 200+ simulated flights update every 5 seconds. Supabase adds live snapshot persistence and multi-device sync.
        </div>

        <div style={{ display:"flex",gap:8,justifyContent:"flex-end" }}>
          <button className="btn" onClick={test} disabled={!url||!key||testing} style={{ minWidth:70 }}>
            {testing ? "Testing…" : "Test"}
          </button>
          <button className="btn" onClick={onClose}>Cancel</button>
          <button className="btn active" onClick={()=>onSave(url.trim(),key.trim())} disabled={!url||!key}>Connect</button>
        </div>
      </div>
    </div>
  );
}
