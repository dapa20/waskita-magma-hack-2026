import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { NavLink, Route, Routes, Link } from "react-router-dom";
import { useApi } from "./api.js";
import ErrorBoundary from "./components/ErrorBoundary.jsx";
import Logo from "./components/Logo.jsx";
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
  { to: "/ringkasan", label: "Ringkasan" },
  { to: "/analog", label: "Analog Engine" },
  { to: "/dampak", label: "Impact Simulator" },
  { to: "/sitrep", label: "Auto-SitRep" },
  { to: "/timemachine", label: "Time Machine" },
  { to: "/laporan", label: "Laporan" },
];

export default function App() {
  const [theme, setTheme] = useState(
    () => localStorage.getItem("waskita-theme") || "light"
  );
  const [code, setCode] = useState(
    () => localStorage.getItem("waskita-volcano") || "MER"
  );
  const { data: volcanoData } = useApi("/api/volcanoes");

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("waskita-theme", theme);
  }, [theme]);

  useEffect(() => {
    localStorage.setItem("waskita-volcano", code);
  }, [code]);

  const volcanoes = volcanoData?.items || [];
  const contextValue = useMemo(
    () => ({ code, setCode, volcanoes }),
    [code, volcanoes]
  );

  return (
    <VolcanoContext.Provider value={contextValue}>
      <div className="app">
        <header className="topbar">
          <div className="topbar-inner">
            <Link to="/" className="brand" aria-label="WASKITA, ke halaman utama">
              <Logo />
            </Link>
            <nav className="nav">
              {NAV.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) => (isActive ? "active" : "")}
                >
                  {item.label}
                </NavLink>
              ))}
            </nav>
            <div className="topbar-actions">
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
              <button
                className="icon-btn"
                onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
                title={theme === "dark" ? "Mode terang" : "Mode gelap"}
                aria-label="Ubah tema"
              >
                {theme === "dark" ? (
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                    <circle cx="12" cy="12" r="4.5" />
                    <path d="M12 2v2M12 20v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M2 12h2M20 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4" />
                  </svg>
                ) : (
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M20.5 14.5A8.5 8.5 0 1 1 9.5 3.5a7 7 0 0 0 11 11Z" />
                  </svg>
                )}
              </button>
            </div>
          </div>
        </header>

        <main className="page">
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
    </VolcanoContext.Provider>
  );
}
