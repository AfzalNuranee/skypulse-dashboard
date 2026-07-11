/**
 * adsbService.js
 * Fetches REAL live ADS-B data from:
 *   Primary  → https://api.adsb.lol/v2   (free, no key, ADSBexchange format)
 *   Fallback → https://opendata.adsb.fi/api/v2  (same format, same free tier)
 *
 * ADS-B Exchange v2 aircraft fields:
 *   hex, flight, lat, lon, alt_baro, alt_geom, gs, track,
 *   baro_rate, squawk, type, r, t, category, emergency,
 *   seen, messages, rssi, dbFlags
 */

import { AIRLINES, AIRCRAFT } from "../data/staticData";

const PRIMARY  = "https://api.adsb.lol/v2";
const FALLBACK = "https://opendata.adsb.fi/api/v2";

async function fetchJSON(url) {
  const res = await fetch(url, {
    headers: { Accept: "application/json" },
    signal: AbortSignal.timeout(9000),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

async function apiFetch(path) {
  try {
    return await fetchJSON(`${PRIMARY}${path}`);
  } catch (e) {
    console.warn("[ADSB] primary failed:", e.message, "— trying fallback");
    return fetchJSON(`${FALLBACK}${path}`);
  }
}

/** Derive flight status from altitude + vertical rate */
function deriveStatus(alt, vrate, emergency) {
  if (emergency && emergency !== "none") return "Emergency";
  if (alt <= 0 || alt === "ground")     return "Ground";
  if (alt < 1000)                        return "Ground";
  if (vrate >  300)                      return "Climbing";
  if (vrate < -300)                      return "Descending";
  return "En Route";
}

/** Normalise raw ADS-B record → SkyPulse flight object */
export function normalise(raw) {
  const callsign   = (raw.flight || "").trim().replace(/\s+/g, "");
  const airlineCode = callsign.length >= 3 ? callsign.slice(0, 3).toUpperCase() : null;
  const alt        = typeof raw.alt_baro === "number" ? raw.alt_baro
                   : typeof raw.alt_geom === "number" ? raw.alt_geom : 0;
  const vrate      = raw.baro_rate || 0;
  const acType     = (raw.t || raw.type || "").toUpperCase().trim();
  const emergency  = raw.emergency || "none";
  const isMilitary = !!(raw.dbFlags & 1);

  return {
    id:           raw.hex ? raw.hex.toUpperCase() : callsign || "UNKN",
    hex:          (raw.hex || "").toUpperCase(),
    callsign:     callsign || (raw.hex || "UNKN").toUpperCase(),
    airline:      airlineCode || "---",
    airlineName:  (airlineCode && AIRLINES[airlineCode]) || airlineCode || "Unknown",
    origin:       raw.dep_iata || null,
    dest:         raw.arr_iata || null,
    aircraft:     acType || "UNKN",
    aircraftName: (AIRCRAFT[acType] && AIRCRAFT[acType].name) || acType || "Unknown",
    seats:        (AIRCRAFT[acType] && AIRCRAFT[acType].seats) || null,
    reg:          raw.r || "---",
    lat:          typeof raw.lat === "number" ? raw.lat : 0,
    lon:          typeof raw.lon === "number" ? raw.lon : 0,
    altitude:     typeof alt === "number" ? alt : 0,
    speed:        raw.gs   || 0,
    heading:      raw.track || raw.true_heading || 0,
    vrate,
    squawk:       raw.squawk || "----",
    category:     raw.category || "",
    emergency:    emergency !== "none",
    military:     isMilitary,
    rssi:         typeof raw.rssi === "number" ? raw.rssi : null,
    messages:     raw.messages || 0,
    seen:         raw.seen || 0,
    status:       deriveStatus(alt, vrate, emergency),
    progress:     0,
    source:       "live",
    updatedAt:    Date.now(),
  };
}

/* ─── Public API ─────────────────────────────────────────────────────────── */

/**
 * Fetch all aircraft within distNM nautical miles of lat/lon.
 * Max distance: 250 NM. Good for regional view.
 */
export async function fetchByRadius(lat, lon, distNM = 250) {
  const data = await apiFetch(`/lat/${lat.toFixed(4)}/lon/${lon.toFixed(4)}/dist/${distNM}`);
  const ac = data.ac || data.aircraft || [];
  return ac
    .filter((r) => typeof r.lat === "number" && typeof r.lon === "number" && r.lat !== 0)
    .map(normalise);
}

/**
 * Fetch all aircraft currently in the air globally (large response ~5-10k records).
 * Use sparingly — prefer radius queries for production.
 */
export async function fetchAllAirborne() {
  const data = await apiFetch("/flights/");
  const ac = data.ac || data.aircraft || [];
  return ac
    .filter((r) => typeof r.lat === "number" && r.lat !== 0 && (r.alt_baro || 0) > 500)
    .map(normalise);
}

/** Fetch a specific callsign (e.g. "EK203") */
export async function fetchByCallsign(callsign) {
  const data = await apiFetch(`/callsign/${callsign.trim().toUpperCase()}`);
  const ac = data.ac || data.aircraft || [];
  return ac.map(normalise);
}

/** Fetch by ICAO hex (e.g. "A1B2C3") */
export async function fetchByHex(hex) {
  const data = await apiFetch(`/hex/${hex.trim().toUpperCase()}`);
  const ac = data.ac || data.aircraft || [];
  return ac.map(normalise);
}

/** Search: tries callsign first, then hex */
export async function searchFlight(query) {
  const q = query.trim().toUpperCase();
  try {
    const r = await fetchByCallsign(q);
    if (r.length) return r;
  } catch (_) {}
  try {
    return await fetchByHex(q);
  } catch (_) {}
  return [];
}
