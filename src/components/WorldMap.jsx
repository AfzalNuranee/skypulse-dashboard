import React, { useEffect, useRef, useState, useCallback } from "react";
import { GOOGLE_MAP_STYLES, AIRPORTS } from "../data/staticData";
import { formatAlt, formatSpeed, statusStyle } from "../utils/helpers";

/**
 * WorldMap
 *
 * Loads the Google Maps JavaScript API directly via a <script> tag
 * (no npm package required — works even when @react-google-maps/api
 * cannot be installed). Falls back to a canvas world map automatically
 * when no API key is supplied or the script fails to load.
 */

const MAP_CENTER = { lat: 30, lng: 10 };
let googleMapsPromise = null;

function loadGoogleMaps(apiKey) {
  if (window.google && window.google.maps) return Promise.resolve(window.google.maps);
  if (googleMapsPromise) return googleMapsPromise;

  googleMapsPromise = new Promise((resolve, reject) => {
    const existing = document.getElementById("gmaps-script");
    if (existing) {
      existing.addEventListener("load", () => resolve(window.google.maps));
      existing.addEventListener("error", reject);
      return;
    }
    const script = document.createElement("script");
    script.id = "gmaps-script";
    script.src = `https://maps.googleapis.com/maps/api/js?key=${apiKey}&libraries=geometry`;
    script.async = true;
    script.onload = () => resolve(window.google.maps);
    script.onerror = (e) => reject(e);
    document.head.appendChild(script);
  });

  return googleMapsPromise;
}

function aircraftColor(f, isSel) {
  if (f.emergency) return "#ff5050";
  if (f.military)  return "#6088cc";
  if (isSel)        return "#c8a050";
  if (f.status === "Climbing")   return "#6acc6a";
  if (f.status === "Descending") return "#c8c050";
  if (f.altitude < 1000)         return "#a060c0";
  return "#f0e2c0";
}

function aircraftSvgIcon(color, size, heading) {
  // Encoded as a data URI so it can be used as a Google Maps marker icon
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="${size}" height="${size}">
      <g transform="rotate(${heading} 12 12)">
        <path d="M12 2L8 9H4l4 3-2 8 6-4 6 4-2-8 4-3h-4L12 2z" fill="${color}"/>
      </g>
    </svg>`;
  return "data:image/svg+xml;base64," + btoa(svg);
}

export default function WorldMap({ flights, selectedFlight, onSelectFlight, height = 420, apiKey }) {
  const containerRef = useRef(null);
  const mapRef        = useRef(null);
  const markersRef     = useRef({});
  const airportMarkersRef = useRef([]);
  const [ready, setReady]   = useState(false);
  const [failed, setFailed] = useState(false);

  // Load + initialise the map once
  useEffect(() => {
    if (!apiKey) return;
    let cancelled = false;

    loadGoogleMaps(apiKey)
      .then((maps) => {
        if (cancelled || !containerRef.current) return;
        mapRef.current = new maps.Map(containerRef.current, {
          center: MAP_CENTER,
          zoom: 3,
          minZoom: 2,
          maxZoom: 14,
          styles: GOOGLE_MAP_STYLES,
          disableDefaultUI: false,
          zoomControl: true,
          mapTypeControl: false,
          streetViewControl: false,
          fullscreenControl: true,
          backgroundColor: "#080a10",
        });

        // Airport markers (static, drawn once)
        Object.entries(AIRPORTS).forEach(([code, ap]) => {
          const m = new maps.Marker({
            position: { lat: ap.lat, lng: ap.lon },
            map: mapRef.current,
            title: `${code} — ${ap.city}`,
            icon: {
              path: maps.SymbolPath.CIRCLE,
              scale: 2.5,
              fillColor: "#c8a050",
              fillOpacity: 0.5,
              strokeWeight: 0,
            },
          });
          airportMarkersRef.current.push(m);
        });

        setReady(true);
      })
      .catch(() => { if (!cancelled) setFailed(true); });

    return () => { cancelled = true; };
  }, [apiKey]);

  // Update aircraft markers whenever flights change
  useEffect(() => {
    if (!ready || !mapRef.current || !window.google) return;
    const maps = window.google.maps;
    const seen = new Set();

    flights.forEach((f) => {
      if (!f.lat || !f.lon) return;
      seen.add(f.id);
      const isSel = selectedFlight && selectedFlight.id === f.id;
      const color = aircraftColor(f, isSel);
      const size  = isSel ? 30 : f.military ? 20 : 18;
      const icon  = {
        url: aircraftSvgIcon(color, size, f.heading || 0),
        scaledSize: new maps.Size(size, size),
        anchor: new maps.Point(size / 2, size / 2),
      };

      if (markersRef.current[f.id]) {
        markersRef.current[f.id].setPosition({ lat: f.lat, lng: f.lon });
        markersRef.current[f.id].setIcon(icon);
      } else {
        const marker = new maps.Marker({
          position: { lat: f.lat, lng: f.lon },
          map: mapRef.current,
          icon,
          title: `${f.callsign}\n${f.airlineName || ""}\n${formatAlt(f.altitude)} · ${formatSpeed(f.speed)}`,
          zIndex: isSel ? 999 : 1,
        });
        marker.addListener("click", () => onSelectFlight && onSelectFlight(f));
        markersRef.current[f.id] = marker;
      }
    });

    // Remove markers for flights no longer present
    Object.keys(markersRef.current).forEach((id) => {
      if (!seen.has(id)) {
        markersRef.current[id].setMap(null);
        delete markersRef.current[id];
      }
    });
  }, [flights, selectedFlight, ready, onSelectFlight]);

  // Pan to selected flight
  useEffect(() => {
    if (ready && selectedFlight && mapRef.current) {
      mapRef.current.panTo({ lat: selectedFlight.lat, lng: selectedFlight.lon });
      if (mapRef.current.getZoom() < 5) mapRef.current.setZoom(6);
    }
  }, [selectedFlight, ready]);

  // ── No API key OR load failed → canvas fallback ───────────────────────
  if (!apiKey || failed) {
    return (
      <div style={{ position: "relative", height, background: "#080a10", overflow: "hidden" }}>
        <CanvasFallbackMap flights={flights} selectedFlight={selectedFlight} onSelect={onSelectFlight} />
        <div style={{
          position: "absolute", top: 0, left: 0, right: 0,
          background: "rgba(10,8,6,0.85)", borderBottom: "1px solid rgba(200,160,80,0.3)",
          padding: "6px 12px", fontSize: 10, color: "#c8a050",
          display: "flex", alignItems: "center", justifyContent: "space-between",
          fontFamily: "Courier New", gap: 8, flexWrap: "wrap",
        }}>
          <span>{failed ? "⚠ Google Maps failed to load — using canvas map" : "⚠ No Google Maps API key — using canvas map"}</span>
          <span style={{ color: "#4a3020" }}>Set VITE_GOOGLE_MAPS_KEY in .env to enable Google Maps</span>
        </div>
      </div>
    );
  }

  return (
    <div style={{ position: "relative", height }}>
      <div ref={containerRef} style={{ width: "100%", height: "100%" }} />
      {!ready && (
        <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", background: "#080a10" }}>
          <div style={{ color: "#c8a050", fontFamily: "Courier New", fontSize: 12 }}>Loading Google Maps…</div>
        </div>
      )}
    </div>
  );
}

// ── Canvas fallback (no API key / load failure) ──────────────────────────────
function CanvasFallbackMap({ flights, selectedFlight, onSelect }) {
  const ref = useRef(null);
  const CONTS = [
    [[60,-140],[50,-125],[42,-124],[32,-117],[25,-110],[20,-90],[25,-80],[35,-76],[42,-70],[50,-55],[60,-65],[70,-80],[72,-90],[70,-110],[75,-130],[70,-140]],
    [[10,-75],[0,-80],[-10,-78],[-20,-70],[-30,-65],[-50,-68],[-55,-67],[-45,-65],[-35,-57],[-15,-38],[-5,-35],[5,-52],[10,-61]],
    [[35,28],[40,28],[43,12],[46,6],[48,0],[52,-5],[54,-10],[60,5],[65,14],[70,25],[68,30],[60,25],[55,20],[50,14],[47,8],[44,4],[40,0],[37,0],[35,5]],
    [[35,28],[35,10],[25,-17],[10,-17],[0,-8],[-20,35],[-25,33],[-34,26],[-30,17],[-20,44],[0,41],[10,42],[20,37],[30,32]],
    [[70,30],[65,55],[45,60],[25,60],[10,78],[5,100],[10,105],[20,110],[35,120],[45,135],[55,160],[65,160],[72,130],[72,70],[70,50]],
    [[-12,130],[-18,146],[-25,153],[-38,146],[-37,140],[-35,136],[-32,133],[-30,115],[-20,119]],
  ];

  useEffect(() => {
    const cv = ref.current; if (!cv) return;
    cv.width = cv.offsetWidth || 800;
    const w = cv.width, h = cv.height;
    const ctx = cv.getContext("2d");
    function proj(la, lo) {
      const x = ((lo + 180) / 360) * w;
      const r = la * Math.PI / 180;
      const n = Math.log(Math.tan(Math.PI / 4 + r / 2));
      return { x, y: h / 2 - (w * n) / (2 * Math.PI) };
    }
    ctx.fillStyle = "#080a10"; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "#12161e"; ctx.lineWidth = 0.4;
    for (let la = -80; la <= 80; la += 20) { const p = proj(la, -180); ctx.beginPath(); ctx.moveTo(0, p.y); ctx.lineTo(w, p.y); ctx.stroke(); }
    for (let lo = -180; lo <= 180; lo += 30) { const p = proj(0, lo); ctx.beginPath(); ctx.moveTo(p.x, 0); ctx.lineTo(p.x, h); ctx.stroke(); }
    CONTS.forEach((pts) => {
      ctx.beginPath();
      pts.forEach(([la, lo], i) => { const p = proj(la, lo); i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y); });
      ctx.closePath(); ctx.fillStyle = "#141e10"; ctx.fill(); ctx.strokeStyle = "#1e2c18"; ctx.lineWidth = 0.6; ctx.stroke();
    });
    flights.forEach((f) => {
      if (!f.lat || !f.lon) return;
      const p = proj(f.lat, f.lon);
      const isSel = selectedFlight && selectedFlight.id === f.id;
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate((f.heading || 0) * Math.PI / 180);
      ctx.font = (isSel ? "13" : "9") + "px Arial"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillStyle = aircraftColor(f, isSel);
      ctx.fillText("✈", 0, 0); ctx.restore();
      if (isSel) { ctx.fillStyle = "#c8a050"; ctx.font = "bold 9px Courier New"; ctx.textAlign = "left"; ctx.fillText(f.callsign, p.x + 10, p.y - 5); }
    });
    Object.values(AIRPORTS).forEach((a) => {
      const p = proj(a.lat, a.lon);
      ctx.beginPath(); ctx.arc(p.x, p.y, 1.5, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(200,160,80,.4)"; ctx.fill();
    });
  }, [flights, selectedFlight]);

  return (
    <canvas
      ref={ref}
      height={380}
      onClick={(e) => {
        const cv = ref.current; if (!cv) return;
        const rect = cv.getBoundingClientRect();
        const mx = e.clientX - rect.left, my = e.clientY - rect.top;
        const w = cv.width, h = cv.height;
        function proj(la, lo) {
          const x = ((lo + 180) / 360) * w;
          const r = la * Math.PI / 180, n = Math.log(Math.tan(Math.PI / 4 + r / 2));
          return { x, y: h / 2 - (w * n) / (2 * Math.PI) };
        }
        let closest = null, minDist = 14;
        flights.forEach((f) => {
          if (!f.lat || !f.lon) return;
          const p = proj(f.lat, f.lon);
          const d = Math.hypot(p.x - mx, p.y - my);
          if (d < minDist) { minDist = d; closest = f; }
        });
        if (closest && onSelect) onSelect(closest);
      }}
      style={{ width: "100%", display: "block", cursor: "crosshair" }}
    />
  );
}
