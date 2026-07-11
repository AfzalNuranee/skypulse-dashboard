# ✈ SkyPulse v3 — Live ADS-B Flight Dashboard

Real-time flight tracking powered by **live ADS-B data** from `api.adsb.lol`, displayed on **Google Maps** with a dark aviation theme.

---

## Quick Start

```bash
npm install
cp .env.example .env          # add your Google Maps key
npm run dev                   # → http://localhost:3000
```

---

## Live Data Source

SkyPulse fetches **real aircraft** from two free, no-key-required ADS-B APIs:

| Provider | Endpoint | Notes |
|---|---|---|
| **ADSB.lol** (primary) | `api.adsb.lol/v2` | ADSBexchange-compatible, community-funded |
| **ADSB.fi** (fallback) | `opendata.adsb.fi/api/v2` | Same format, auto-failover |

Six geographic regions are polled in parallel every 8 seconds:
`Europe · North America East · North America West · Middle East · SE Asia · East Asia`

When the live feed is unavailable, SkyPulse falls back to a 200+ aircraft simulation that updates every 5 seconds with realistic physics.

---

## Google Maps Setup

1. Go to [Google Cloud Console](https://console.cloud.google.com/google/maps-apis/)
2. Enable **Maps JavaScript API**
3. Create an API key (restrict to your domain in production)
4. Add to `.env`:
   ```
   VITE_GOOGLE_MAPS_KEY=AIzaSy…
   ```

Without a key the app renders a **canvas fallback map** — all features still work.

---

## Project Structure

```
skypulse/
├── .env.example
├── index.html
├── vite.config.js
└── src/
    ├── App.jsx                    # Root — wires all state
    ├── main.jsx
    ├── styles/global.css          # CSS variables + utilities
    │
    ├── data/
    │   └── staticData.js          # Airlines, airports, aircraft, Google Maps theme
    │
    ├── utils/
    │   ├── adsbService.js         # Live ADS-B fetch (adsb.lol + adsb.fi fallback)
    │   ├── flightGenerator.js     # Simulation fallback (same schema as live)
    │   ├── helpers.js             # Formatters, analytics builder, status styles
    │   └── supabaseService.js     # Optional persistence layer
    │
    ├── hooks/
    │   ├── useFlights.js          # Multi-region polling, live↔sim switching
    │   └── useSort.js             # Column sort state
    │
    └── components/
        ├── Header.jsx             # Logo, live/sim badge, search, Supabase toggle
        ├── TabBar.jsx             # Navigation
        ├── Sidebar.jsx            # Filter + boarding-pass cards + RSSI bars
        ├── LiveBoard.jsx          # ADS-B table + Google Map
        ├── FlightDetail.jsx       # Full ADS-B data + instruments + tracking map
        ├── Analytics.jsx          # Chart.js charts (live data driven)
        ├── History.jsx            # Passport stamps + session log
        ├── WorldMap.jsx           # Google Maps + canvas fallback
        ├── Gauge.jsx              # SVG analog gauge
        ├── Compass.jsx            # SVG compass rose
        └── SupabaseModal.jsx      # Credentials + SQL schema
```

---

## ADS-B Data Fields Shown

| Field | Source |
|---|---|
| ICAO Hex | `hex` |
| Callsign | `flight` |
| Registration | `r` |
| Aircraft type | `t` |
| Lat / Lon | `lat`, `lon` |
| Altitude (baro) | `alt_baro` |
| Ground speed | `gs` |
| Track / Heading | `track` |
| Vertical rate | `baro_rate` |
| Squawk | `squawk` |
| RSSI signal | `rssi` |
| Message count | `messages` |
| Last seen (s) | `seen` |
| Emergency flag | `emergency` |
| Military flag | `dbFlags` |

---

## Supabase (Optional)

Persist live ADS-B snapshots for historical replay and multi-device sync.

```sql
-- Run in Supabase SQL Editor:
CREATE TABLE IF NOT EXISTS flights (
  id TEXT PRIMARY KEY, hex TEXT, callsign TEXT,
  airline TEXT, origin TEXT, dest TEXT,
  aircraft TEXT, reg TEXT,
  altitude FLOAT, speed FLOAT, heading FLOAT,
  lat FLOAT, lon FLOAT, vrate FLOAT,
  squawk TEXT, status TEXT,
  emergency BOOLEAN DEFAULT FALSE,
  military  BOOLEAN DEFAULT FALSE,
  rssi FLOAT, messages INT, seen INT,
  source TEXT, updated_at TIMESTAMPTZ DEFAULT NOW()
);
ALTER TABLE flights ENABLE ROW LEVEL SECURITY;
CREATE POLICY "anon_read" ON flights FOR SELECT USING (true);
```

Click **○ SUPABASE** in the header to connect.

---

## Scripts

```bash
npm run dev      # Dev server
npm run build    # Production build → /dist
npm run preview  # Preview build
npm run lint     # ESLint
```
