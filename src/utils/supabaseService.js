/**
 * supabaseService.js
 * Zero-dependency Supabase REST client.
 *
 * Required table (run in Supabase SQL Editor):
 * ─────────────────────────────────────────────
 * CREATE TABLE IF NOT EXISTS flights (
 *   id          TEXT PRIMARY KEY,
 *   hex         TEXT,
 *   callsign    TEXT,
 *   airline     TEXT,
 *   origin      TEXT,
 *   dest        TEXT,
 *   aircraft    TEXT,
 *   reg         TEXT,
 *   altitude    FLOAT,
 *   speed       FLOAT,
 *   heading     FLOAT,
 *   lat         FLOAT,
 *   lon         FLOAT,
 *   vrate       FLOAT,
 *   squawk      TEXT,
 *   status      TEXT,
 *   emergency   BOOLEAN DEFAULT FALSE,
 *   military    BOOLEAN DEFAULT FALSE,
 *   rssi        FLOAT,
 *   messages    INT,
 *   seen        INT,
 *   source      TEXT,
 *   updated_at  TIMESTAMPTZ DEFAULT NOW()
 * );
 * ALTER TABLE flights ENABLE ROW LEVEL SECURITY;
 * CREATE POLICY "anon_read" ON flights FOR SELECT USING (true);
 */

export class SupabaseService {
  constructor(url, key) {
    this.url   = (url  || "").replace(/\/$/, "");
    this.key   = key   || "";
    this.ready = !!(url && key);
  }

  _headers() {
    return {
      apikey:          this.key,
      Authorization:   `Bearer ${this.key}`,
      "Content-Type":  "application/json",
    };
  }

  async _get(path) {
    if (!this.ready) return null;
    try {
      const res = await fetch(`${this.url}/rest/v1/${path}`, {
        headers: this._headers(),
        signal:  AbortSignal.timeout(8000),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res.json();
    } catch (e) {
      console.warn("[Supabase]", e.message);
      return null;
    }
  }

  async _upsert(table, record) {
    if (!this.ready) return;
    try {
      await fetch(`${this.url}/rest/v1/${table}`, {
        method:  "POST",
        headers: { ...this._headers(), Prefer: "resolution=merge-duplicates" },
        body:    JSON.stringify({ ...record, updated_at: new Date().toISOString() }),
        signal:  AbortSignal.timeout(8000),
      });
    } catch (e) {
      console.warn("[Supabase upsert]", e.message);
    }
  }

  /** Fetch active flights (altitude > 0), most recently updated first */
  async fetchFlights() {
    return this._get("flights?select=*&altitude=gt.0&order=updated_at.desc&limit=500");
  }

  /** Fetch one flight by callsign */
  async fetchByCallsign(callsign) {
    const rows = await this._get(`flights?callsign=eq.${encodeURIComponent(callsign)}&select=*&limit=1`);
    return rows && rows[0] ? rows[0] : null;
  }

  /** Persist (upsert) a flight record */
  async saveFlight(flight) {
    return this._upsert("flights", flight);
  }

  /** Batch upsert — 20 at a time */
  async saveFlights(flights) {
    const BATCH = 20;
    for (let i = 0; i < flights.length; i += BATCH) {
      await Promise.all(flights.slice(i, i + BATCH).map(f => this._upsert("flights", f)));
    }
  }

  /** Ping — returns true if the table is reachable */
  async ping() {
    const rows = await this._get("flights?select=id&limit=1");
    return Array.isArray(rows);
  }
}
