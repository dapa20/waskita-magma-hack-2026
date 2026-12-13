import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { NavLink, Route, Routes, Link, useLocation } from "react-router-dom";
import { dataAge, fmtAge, useApi } from "./api.js";
import ErrorBoundary from "./components/ErrorBoundary.jsx";
import Logo from "./components/Logo.jsx";
import {
  IconHome,
  IconOverview,
  IconAnalog,
  IconMap,
  IconReport,
  IconClock,
  IconArchive,
  IconMore,
} from "./components/Icons.jsx";
import Landing from "./pages/Landing.jsx";
import Ringkasan from "./pages/Ringkasan.jsx";
import Analog from "./pages/Analog.jsx";
import Dampak from "./pages/Dampak.jsx";
import Sitrep from "./pages/Sitrep.jsx";
import TimeMachine from "./pages/TimeMachine.jsx";
import Laporan from "./pages/Laporan.jsx";

const VolcanoContext = createContext({
  code: "MER",
  setCode: () => {},
  volcanoes: [],
});

export function useVolcano() {
  return useContext(VolcanoContext);
}

const NAV = [
  { to: "/", label: "Dashboard", icon: IconHome, end: true },
  { to: "/ringkasan", label: "Ringkasan", icon: IconOverview },
  { to: "/analog", label: "Analog Engine", icon: IconAnalog },
  { to: "/dampak", label: "Impact Simulator", icon: IconMap },
  { to: "/sitrep", label: "Auto-SitRep", icon: IconReport },
  { to: "/timemachine", label: "Time Machine", icon: IconClock },
  { to: "/laporan", label: "Laporan", icon: IconArchive },
];

const TITLES = {
  "/": { title: "WASKITA", sub: "Pendukung keputusan gunung api" },
  "/ringkasan": { title: "Ringkasan", sub: "Kondisi terkini gunung api" },
  "/analog": { title: "Analog Engine", sub: "Pembanding historis DTW" },
  "/dampak": { title: "Impact Simulator", sub: "Peta paparan KRB" },
  "/sitrep": { title: "Auto-SitRep", sub: "Draf laporan situasi" },
  "/timemachine": { title: "Time Machine", sub: "Putar ulang kejadian" },
  "/laporan": { title: "Laporan", sub: "Arsip VAR" },
};

const DEFAULT_TITLE = { title: "WASKITA", sub: "Pendukung keputusan gunung api" };

export default function App() {
  const [code, setCode] = useState(
    () => localStorage.getItem("waskita-volcano") || "MER"
  );
  const [moreOpen, setMoreOpen] = useState(false);
  const { data: volcanoData } = useApi("/api/volcanoes");
  const { data: summaryData } = useApi(`/api/summary?code=${code}`);
  const location = useLocation();

  useEffect(() => {
    localStorage.setItem("waskita-volcano", code);
  }, [code]);

  useEffect(() => setMoreOpen(false), [location.pathname]);

  const volcanoes = volcanoData?.items || [];
  const contextValue = useMemo(
    () => ({ code, setCode, volcanoes }),
    [code, volcanoes]
  );

  const meta = TITLES[location.pathname] || DEFAULT_TITLE;
  const age = dataAge(summaryData?.attribution?.data_updated_at);
  const chipClass =
    "chip" +
    (age
      ? age.level === "stale"
        ? " stale"
        : age.level === "aging"
        ? " aging"
        : " ok"
      : "");

  return (
    <VolcanoContext.Provider value={contextValue}>
      <a className="skip-link" href="#main-content">Lewati ke konten utama</a>
      <div className="app">
        <aside className="rail">
          <Link to="/" className="rail-logo" aria-label="WASKITA, ke halaman utama">
            <Logo size={36} withText={true} tagline="MAGMA · PVMBG" />
          </Link>
          <nav className="rail-nav" aria-label="Navigasi utama">
            {NAV.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={Boolean(item.end)}
                  className={({ isActive }) =>
                    `${item.to === "/timemachine" || item.to === "/laporan" ? "nav-secondary" : ""}${isActive ? " active" : ""}`.trim()
                  }
                  aria-label={item.label}
                  title={item.label}
                >
                  <Icon />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
            <button
              className={`nav-more ${moreOpen ? "active" : ""}`}
              type="button"
              aria-expanded={moreOpen}
              aria-controls="mobile-more-menu"
              onClick={() => setMoreOpen((value) => !value)}
            >
              <IconMore />
              <span>Lainnya</span>
            </button>
            <div className="mobile-more" id="mobile-more-menu" hidden={!moreOpen}>
              {NAV.slice(4).map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink key={`more-${item.to}`} to={item.to}>
                    <Icon />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </div>
          </nav>
          <span className="rail-spacer" aria-hidden="true" />
          <span className="rail-foot">MAGMA · PVMBG</span>
        </aside>

        <div className="app-shell">
          <header className="appbar">
            <div className="appbar-titles">
              <h1 className="appbar-title">{meta.title}</h1>
              <span className="appbar-sub">{meta.sub}</span>
            </div>
            <div className="appbar-actions">
              {volcanoes.length > 0 && (
                <select
                  value={code}
                  onChange={(event) => setCode(event.target.value)}
                  aria-label="Pilih gunung api"
                >
                  {volcanoes.map((volcano) => (
                    <option key={volcano.code} value={volcano.code}>
                      {volcano.name || volcano.code}
                    </option>
                  ))}
                </select>
              )}
              {age && (
                <span className={chipClass} title="Umur data terakhir">
                  Data {fmtAge(age.hours)}
                </span>
              )}
            </div>
          </header>

          <main className="content" id="main-content" tabIndex={-1}>
            <ErrorBoundary>
              <Routes>
                <Route path="/" element={<Landing />} />
                <Route path="/ringkasan" element={<Ringkasan />} />
                <Route path="/analog" element={<Analog />} />
                <Route path="/dampak" element={<Dampak />} />
                <Route path="/sitrep" element={<Sitrep />} />
                <Route path="/timemachine" element={<TimeMachine />} />
                <Route path="/laporan" element={<Laporan />} />
                <Route path="*" element={<Ringkasan />} />
              </Routes>
            </ErrorBoundary>
          </main>

          <footer className="footer">
            <div className="footer-inner">
              <span>
                Sumber data: <strong>MAGMA Indonesia, PVMBG</strong> · Aplikasi ini
                <strong> bukan</strong> kanal peringatan resmi PVMBG. Selalu ikuti
                informasi resmi Badan Geologi.
              </span>
              <span>
                WASKITA · MAGMA API Hackathon 2026 · Alat bantu analisis, bukan alat
                prediksi letusan.
              </span>
            </div>
          </footer>
        </div>
      </div>
    </VolcanoContext.Provider>
  );
}
