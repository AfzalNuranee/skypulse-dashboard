import React, { useState, useMemo } from "react";
import { useFlights }    from "./hooks/useFlights";
import { AIRLINES }      from "./data/staticData";
import Header            from "./components/Header";
import TabBar            from "./components/TabBar";
import Sidebar           from "./components/Sidebar";
import LiveBoard         from "./components/LiveBoard";
import FlightDetail      from "./components/FlightDetail";
import Analytics         from "./components/Analytics";
import History           from "./components/History";
import SupabaseModal     from "./components/SupabaseModal";

const TABS     = ["Live Board", "Flight Detail", "Analytics", "History"];
const PAGE_SIZE = 25;
// Paste your Google Maps API key here OR set VITE_GOOGLE_MAPS_KEY in .env
const GMAPS_KEY = import.meta.env.VITE_GOOGLE_MAPS_KEY || "";

export default function App() {
  const { flights, liveMode, loading, error, stats, sbConnected, setCredentials } = useFlights();

  const [tab,           setTab]           = useState("Live Board");
  const [selectedFlight,setSelectedFlight]= useState(null);
  const [history,       setHistory]       = useState([]);
  const [filterAirline, setFilterAirline] = useState("");
  const [filterStatus,  setFilterStatus]  = useState("");
  const [sortField,     setSortField]     = useState("altitude");
  const [sortAsc,       setSortAsc]       = useState(false);
  const [page,          setPage]          = useState(0);
  const [showModal,     setShowModal]     = useState(false);

  // Keep selected flight live
  const liveSel = useMemo(() => {
    if (!selectedFlight) return null;
    return flights.find(f => f.id === selectedFlight.id) || selectedFlight;
  }, [flights, selectedFlight]);

  // Filter + sort
  const filtered = useMemo(() => {
    let list = flights;
    if (filterAirline) list = list.filter(f => f.airline === filterAirline);
    if (filterStatus)  list = list.filter(f => f.status  === filterStatus);
    return [...list].sort((a, b) => {
      const av = a[sortField] !== undefined ? a[sortField] : "";
      const bv = b[sortField] !== undefined ? b[sortField] : "";
      const cmp = av > bv ? 1 : av < bv ? -1 : 0;
      return sortAsc ? cmp : -cmp;
    });
  }, [flights, filterAirline, filterStatus, sortField, sortAsc]);

  const paged    = filtered.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);
  const totalPgs = Math.ceil(filtered.length / PAGE_SIZE);

  function pickFlight(f) {
    setSelectedFlight(f);
    setTab("Flight Detail");
    setHistory(prev => prev.find(h => h.id === f.id) ? prev : [f, ...prev].slice(0, 24));
  }

  function handleSort(field) {
    if (sortField === field) setSortAsc(a => !a);
    else { setSortField(field); setSortAsc(false); } // default desc (highest first)
    setPage(0);
  }

  const airlineOpts = [...new Set(flights.map(f => f.airline).filter(Boolean))].sort();

  return (
    <div style={{ display:"flex",flexDirection:"column",height:"100vh",overflow:"hidden",background:"var(--bg)" }}>
      <Header
        flights={flights}
        liveMode={liveMode}
        loading={loading}
        error={error}
        stats={stats}
        sbConnected={sbConnected}
        onSelect={pickFlight}
        onSupabaseClick={() => setShowModal(true)}
      />

      <TabBar tabs={TABS} active={tab} onSelect={setTab} />

      <div style={{ display:"flex",flex:1,overflow:"hidden" }}>
        <Sidebar
          flights={flights}
          filtered={filtered}
          paged={paged}
          page={page}
          totalPages={totalPgs}
          selectedId={liveSel ? liveSel.id : null}
          filterAirline={filterAirline}
          filterStatus={filterStatus}
          airlineOptions={airlineOpts}
          onSelect={pickFlight}
          onFilterAirline={v => { setFilterAirline(v); setPage(0); }}
          onFilterStatus={v  => { setFilterStatus(v);  setPage(0); }}
          onClearFilters={() => { setFilterAirline(""); setFilterStatus(""); setPage(0); }}
          onPageChange={d => setPage(p => Math.max(0, Math.min(totalPgs - 1, p + d)))}
        />

        <div style={{ flex:1,overflow:"hidden",display:"flex",flexDirection:"column" }}>
          {tab === "Live Board"    && <LiveBoard flights={flights} paged={paged} selectedFlight={liveSel} sortField={sortField} sortAsc={sortAsc} onSort={handleSort} onSelect={pickFlight} apiKey={GMAPS_KEY} />}
          {tab === "Flight Detail" && <FlightDetail flight={liveSel} allFlights={flights} apiKey={GMAPS_KEY} />}
          {tab === "Analytics"     && <Analytics flights={flights} liveMode={liveMode} />}
          {tab === "History"       && <History history={history} onSelect={pickFlight} />}
        </div>
      </div>
      {/* {showModal && (
        <SupabaseModal
          onClose={() => setShowModal(false)}
          onSave={(url, key) => { setCredentials(url, key); setShowModal(false); }}
        />
      )} */}
    </div>
  );
}
