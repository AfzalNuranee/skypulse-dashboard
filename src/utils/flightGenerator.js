/**
 * flightGenerator.js
 * Fallback simulation — used when ADS-B live feed is unavailable.
 * Generates realistic flight objects in the same schema as normalise() in adsbService.js
 */
import { ROUTES, AIRPORTS, AIRLINES, AIRCRAFT } from "../data/staticData";

const REGS = ["A6","G","D","F","TC","9V","JA","A7","VT","PH","HL","B","OE","HB","LN"];

function bearing(o, d) {
  const dL  = (d.lon - o.lon) * Math.PI / 180;
  const la1 = o.lat * Math.PI / 180;
  const la2 = d.lat * Math.PI / 180;
  return ((Math.atan2(Math.sin(dL) * Math.cos(la2), Math.cos(la1) * Math.sin(la2) - Math.sin(la1) * Math.cos(la2) * Math.cos(dL)) * 180 / Math.PI) + 360) % 360;
}

function deriveStatus(alt, vrate) {
  if (alt < 500)    return "Ground";
  if (vrate > 300)  return "Climbing";
  if (vrate < -300) return "Descending";
  return "En Route";
}

function randomHex(len) {
  return Array.from({ length: len }, () => Math.floor(Math.random() * 16).toString(16)).join("").toUpperCase();
}

export function generateFlights() {
  const out = [];
  let idx = 0;

  ROUTES.forEach(r => {
    const copies = 1 + Math.floor(Math.random() * 2);
    for (let c = 0; c < copies; c++) {
      const o = AIRPORTS[r.o];
      const d = AIRPORTS[r.d];
      if (!o || !d) { idx++; continue; }

      const p       = 0.04 + Math.random() * 0.92;
      const lat     = o.lat + (d.lat - o.lat) * p + Math.sin(p * Math.PI) * 2.5 * (Math.random() - 0.5);
      const lon     = o.lon + (d.lon - o.lon) * p + Math.sin(p * Math.PI) * 2.5 * (Math.random() - 0.5);
      const hdg     = bearing(o, d);
      const narrow  = ["A320","A321","B738","A20N","B38M"].includes(r.t);
      const alt     = p < 0.06 || p > 0.94 ? 3000 + p * 30000 : 28000 + Math.random() * 12000;
      const spd     = narrow ? 420 + Math.random() * 60 : 470 + Math.random() * 90;
      const vrate   = Math.abs(alt - 35000) < 3000 ? Math.round((Math.random() - 0.5) * 200) : alt < 15000 ? 800 + Math.random() * 1200 : -600 - Math.random() * 800;
      const hex     = randomHex(6);
      const reg     = REGS[idx % REGS.length] + "-" + String.fromCharCode(65 + idx % 26) + String.fromCharCode(65 + (idx * 7) % 26) + String.fromCharCode(65 + (idx * 13) % 26);
      const ac      = AIRCRAFT[r.t] || { name: r.t, seats: 0 };
      const roll    = Math.random();
      const status  = p < 0.01 ? "Ground" : deriveStatus(alt, vrate);

      out.push({
        id:           hex,
        hex,
        callsign:     r.a + (100 + idx),
        iata:         r.a + (100 + idx),
        airline:      r.a,
        airlineName:  AIRLINES[r.a] || r.a,
        origin:       r.o,
        dest:         r.d,
        aircraft:     r.t,
        aircraftName: ac.name,
        seats:        ac.seats,
        reg,
        lat:          Math.round(lat  * 10000) / 10000,
        lon:          Math.round(lon  * 10000) / 10000,
        altitude:     Math.round(alt),
        speed:        Math.round(spd),
        heading:      Math.round(hdg),
        vrate:        Math.round(vrate),
        squawk:       String(Math.floor(1000 + Math.random() * 6777)).padStart(4, "0"),
        category:     narrow ? "A3" : "A5",
        emergency:    false,
        military:     false,
        rssi:         -(10 + Math.random() * 30),
        messages:     Math.floor(100 + Math.random() * 5000),
        seen:         Math.floor(Math.random() * 15),
        status,
        progress:     Math.round(p * 100),
        source:       "sim",
        updatedAt:    Date.now(),
      });
      idx++;
    }
  });

  return out;
}

export function simulateFlight(f) {
  const rad    = (f.heading || 0) * Math.PI / 180;
  const step   = 0.035;
  const newAlt = Math.max(0, f.altitude + (f.vrate / 60) * 5 + (Math.random() - 0.5) * 50);
  // Recompute vrate as aircraft levels off near cruise
  const targetAlt = 36000;
  const altErr    = targetAlt - newAlt;
  const newVrate  = f.status === "Climbing" || f.status === "Descending"
    ? f.vrate + (Math.random() - 0.5) * 100
    : Math.round(altErr * 0.4 + (Math.random() - 0.5) * 80);

  const newStatus = newAlt < 500 ? "Ground"
    : newVrate >  300 ? "Climbing"
    : newVrate < -300 ? "Descending"
    : "En Route";

  return {
    ...f,
    lat:       Math.round((f.lat + Math.cos(rad) * step) * 10000) / 10000,
    lon:       Math.round((f.lon + Math.sin(rad) * step) * 10000) / 10000,
    altitude:  Math.round(newAlt),
    speed:     Math.round(Math.max(200, f.speed + (Math.random() - 0.5) * 8)),
    vrate:     Math.round(newVrate),
    rssi:      f.rssi !== null ? +(f.rssi + (Math.random() - 0.5) * 2).toFixed(1) : null,
    messages:  (f.messages || 0) + Math.floor(Math.random() * 8),
    seen:      Math.floor(Math.random() * 10),
    status:    newStatus,
    updatedAt: Date.now(),
  };
}
