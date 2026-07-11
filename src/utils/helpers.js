export function formatAlt(ft) {
  if (!ft || ft <= 0) return "GND";
  return ft >= 1000 ? `FL${Math.round(ft / 100)}` : `${Math.round(ft)}ft`;
}
export function formatSpeed(kt) { return kt ? `${Math.round(kt)}kt` : "---"; }
export function formatVRate(fpm) {
  if (!fpm || Math.abs(fpm) < 64) return "▬ Level";
  return fpm > 0 ? `▲ +${fpm}fpm` : `▼ ${fpm}fpm`;
}
export function formatHdg(h) {
  return String(Math.round(h || 0)).padStart(3, "0") + "°";
}
export function statusStyle(s) {
  const m = {
    "En Route":   {bg:"#1a3a2a",color:"#4aaa7a"},
    "Climbing":   {bg:"#1a2e1a",color:"#6acc6a"},
    "Descending": {bg:"#2a2a12",color:"#c8c050"},
    "Ground":     {bg:"#2a1a2a",color:"#a060c0"},
    "Emergency":  {bg:"#5a0a0a",color:"#ff5050"},
    "Military":   {bg:"#1a1a3a",color:"#6088cc"},
  };
  return m[s] || m["En Route"];
}
export function buildAnalytics(flights) {
  const alMap={}, stMap={}, acMap={};
  const altB=[0,0,0,0,0,0], spdB=[0,0,0,0,0,0];
  const vrMap={Climbing:0,"Slow climb":0,Level:0,"Slow desc":0,Descending:0};
  flights.forEach(f=>{
    if(f.airline) alMap[f.airline]=(alMap[f.airline]||0)+1;
    stMap[f.status]=(stMap[f.status]||0)+1;
    if(f.aircraft) acMap[f.aircraft]=(acMap[f.aircraft]||0)+1;
    const a=f.altitude;
    if(a<5000)altB[0]++;else if(a<15000)altB[1]++;else if(a<25000)altB[2]++;
    else if(a<35000)altB[3]++;else if(a<40000)altB[4]++;else altB[5]++;
    const s=f.speed;
    if(s<200)spdB[0]++;else if(s<300)spdB[1]++;else if(s<400)spdB[2]++;
    else if(s<500)spdB[3]++;else if(s<550)spdB[4]++;else spdB[5]++;
    const vr=f.vrate;
    if(vr>1000)vrMap["Climbing"]++;else if(vr>100)vrMap["Slow climb"]++;
    else if(Math.abs(vr)<=100)vrMap["Level"]++;else if(vr>-1000)vrMap["Slow desc"]++;
    else vrMap["Descending"]++;
  });
  const topAirlines=Object.entries(alMap).sort((a,b)=>b[1]-a[1]).slice(0,10);
  const topAircraft=Object.entries(acMap).sort((a,b)=>b[1]-a[1]).slice(0,8);
  return {alMap,stMap,altB,spdB,vrMap,topAirlines,topAircraft};
}
