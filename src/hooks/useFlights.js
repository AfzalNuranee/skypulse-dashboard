import { useState, useEffect, useRef, useCallback } from "react";
import { fetchByRadius, fetchByCallsign, fetchByHex } from "../utils/adsbService";
import { generateFlights, simulateFlight } from "../utils/flightGenerator";
import { SupabaseService } from "../utils/supabaseService";

const LIVE_POLL_MS   = 8000;   // poll live ADSB every 8s
const SIM_POLL_MS    = 5000;   // simulate every 5s if no live data

// Default map center — London (global coverage radius 250 NM from multiple centers)
const REGIONS = [
  { lat: 51.5,  lon: 0.0   }, // Europe
  { lat: 40.6,  lon: -73.8 }, // North America East
  { lat: 33.9,  lon: -118.4}, // North America West
  { lat: 25.2,  lon: 55.4  }, // Middle East
  { lat: 1.4,   lon: 104.0 }, // SE Asia
  { lat: 35.7,  lon: 140.4 }, // East Asia
];

export function useFlights() {
  const [flights,    setFlights]    = useState([]);
  const [liveMode,   setLiveMode]   = useState(false); // true = ADSB live
  const [loading,    setLoading]    = useState(true);
  const [error,      setError]      = useState(null);
  const [stats,      setStats]      = useState({ total:0, airborne:0, countries:0 });
  const [sbConnected,setSbConnected]= useState(false);

  const flightsRef = useRef([]);
  const sbRef      = useRef(null);
  const liveRef    = useRef(false);
  const timerRef   = useRef(null);

  // Keep refs in sync
  useEffect(() => { flightsRef.current = flights; }, [flights]);
  useEffect(() => { liveRef.current = liveMode; },  [liveMode]);

  function mergeFlights(fresh, existing) {
    // Upsert by id — keep existing if fresh doesn't have it (stale tolerance)
    const map = {};
    existing.forEach(f => { map[f.id] = f; });
    fresh.forEach(f    => { map[f.id] = f; });
    return Object.values(map);
  }

  async function fetchLive() {
    // Fetch from multiple regions in parallel, deduplicate by hex
    const results = await Promise.allSettled(
      REGIONS.map(r => fetchByRadius(r.lat, r.lon, 250))
    );
    const seen = new Set();
    const all = [];
    results.forEach(r => {
      if (r.status === "fulfilled") {
        r.value.forEach(f => {
          if (!seen.has(f.id)) { seen.add(f.id); all.push(f); }
        });
      }
    });
    return all;
  }

  // Bootstrap
  useEffect(() => {
    setLoading(true);

    // Seed with simulation while live loads
    const sim = generateFlights();
    flightsRef.current = sim;
    setFlights(sim);

    // Try Supabase
    const url = localStorage.getItem("sp_url") || "";
    const key = localStorage.getItem("sp_key") || "";
    if (url && key) {
      const sb = new SupabaseService(url, key);
      sbRef.current = sb;
      sb.ping().then(ok => setSbConnected(ok));
    }

    // Try live ADS-B
    fetchLive()
      .then(data => {
        if (data.length > 10) {
          flightsRef.current = data;
          setFlights(data);
          setLiveMode(true);
          setError(null);
        }
      })
      .catch(e => {
        console.warn("[useFlights] ADS-B bootstrap failed:", e.message);
        setError("Live data unavailable — using simulation");
      })
      .finally(() => setLoading(false));
  }, []);

  // Polling loop
  useEffect(() => {
    function tick() {
      if (liveRef.current) {
        // Live mode: fetch ADSB
        fetchLive()
          .then(data => {
            if (data.length > 5) {
              const merged = mergeFlights(data, flightsRef.current);
              flightsRef.current = merged;
              setFlights([...merged]);
              setError(null);
            }
          })
          .catch(e => {
            setError("Live feed interrupted — retrying…");
            // Fall back to simulation step
            const updated = flightsRef.current.map(simulateFlight);
            flightsRef.current = updated;
            setFlights([...updated]);
          });
      } else {
        // Sim mode
        const updated = flightsRef.current.map(simulateFlight);
        flightsRef.current = updated;
        setFlights([...updated]);
      }
    }

    const iv = setInterval(tick, liveMode ? LIVE_POLL_MS : SIM_POLL_MS);
    timerRef.current = iv;
    return () => clearInterval(iv);
  }, [liveMode]);

  // Update stats whenever flights change
  useEffect(() => {
    const airborne = flights.filter(f => f.altitude > 1000).length;
    const countries = new Set(flights.map(f => f.airline ? f.airline.slice(0,2) : null).filter(Boolean)).size;
    setStats({ total: flights.length, airborne, countries });
  }, [flights]);

  const setCredentials = useCallback((url, key) => {
    localStorage.setItem("sp_url", url);
    localStorage.setItem("sp_key", key);
    const sb = new SupabaseService(url, key);
    sbRef.current = sb;
    sb.ping().then(ok => setSbConnected(ok));
  }, []);

  // Manual search — fetch live by callsign/hex and add to list
  const searchAndAdd = useCallback(async (query) => {
    try {
      const results = await fetchByCallsign(query.trim().toUpperCase());
      if (results.length) {
        const merged = mergeFlights(results, flightsRef.current);
        flightsRef.current = merged;
        setFlights([...merged]);
        return results[0];
      }
      const byHex = await fetchByHex(query.trim().toUpperCase());
      if (byHex.length) {
        const merged = mergeFlights(byHex, flightsRef.current);
        flightsRef.current = merged;
        setFlights([...merged]);
        return byHex[0];
      }
    } catch (e) {
      console.warn("[searchAndAdd]", e.message);
    }
    return null;
  }, []);

  return { flights, liveMode, loading, error, stats, sbConnected, setCredentials, searchAndAdd };
}
