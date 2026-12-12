import { Fragment, useState } from "react";
import { useVolcano } from "../App.jsx";
import { fmtDate, noticeTime, useApi } from "../api.js";
import { ErrorState, Loading } from "../components/State.jsx";

export default function Laporan() {
  const { code } = useVolcano();
  const [limit, setLimit] = useState(15);
  const { data, loading, error, reload } = useApi(`/api/reports?code=${code}&limit=${limit}`, [limit]);
  const [open, setOpen] = useState(null);

  return (
    <>
      <div className="page-head">
        <h1>Laporan aktivitas (VAR)</h1>
        <p>
          Arsip laporan aktivitas gunung api hasil pengambilan dari MAGMA, sudah
          diparse menjadi jenis gempa terstruktur. Berguna untuk menelusuri sumber
          angka yang dipakai modul lain.
        </p>
      </div>

      <section className="card">
        <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 10 }}>
          <h2 style={{ margin: 0 }}>Daftar laporan</h2>
          <span style={{ flex: 1 }} />
          <div className="seg">
            {[15, 30, 60].map((option) => (
              <button
                key={option}
                className={limit === option ? "on" : ""}
                onClick={() => setLimit(option)}
              >
                {option}
              </button>
            ))}
          </div>
        </div>

        {loading && <Loading text="Memuat laporan…" />}
        {error && <ErrorState message={error} onRetry={reload} />}

        {data && (
          <table>
            <thead>
              <tr>
                <th>Tanggal</th>
                <th>Jam</th>
                <th>Level</th>
                <th>Ringkasan gempa</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {data.items.map((item) => {
                const isOpen = open === item.noticenumber;
                return (
                  <Fragment key={item.noticenumber}>
                    <tr>
                      <td>{fmtDate(item.report_date)}</td>
                      <td className="mono">{noticeTime(item.noticenumber)}</td>
                      <td className="small">{item.level_label}</td>
                      <td className="small">
                        {item.gempa
                          .slice(0, 3)
                          .map((row) => `${row.quake_type} ${row.count}`)
                          .join(" · ") || "—"}
                      </td>
                      <td style={{ textAlign: "right" }}>
                        <button
                          className="btn ghost"
                          onClick={() => setOpen(isOpen ? null : item.noticenumber)}
                        >
                          {isOpen ? "Tutup" : "Detail"}
                        </button>
                      </td>
                    </tr>
                    {isOpen && (
                      <tr key={`${item.noticenumber}-detail`}>                        <td colSpan={5} style={{ background: "var(--bg)" }}>
                          <div className="grid cols-2">
                            <div>
                              <div className="small" style={{ marginBottom: 4 }}>
                                Gempa terparsing
                              </div>
                              <table>
                                <tbody>
                                  {item.gempa.map((row) => (
                                    <tr key={row.quake_type}>
                                      <td>{row.quake_type}</td>
                                      <td className="num">{row.count}</td>
                                      <td className="small">
                                        {row.amp_min !== null && row.amp_max !== null
                                          ? `${row.amp_min}–${row.amp_max} mm`
                                          : "—"}
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                            <div>
                              <div className="small" style={{ marginBottom: 4 }}>
                                Visual & rekomendasi
                              </div>
                              <p className="small" style={{ marginTop: 0 }}>
                                {item.visual || "—"}
                              </p>
                              <p className="rec" style={{ fontSize: 12.5 }}>
                                {item.rekomendasi || "—"}
                              </p>
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        )}
      </section>
    </>
  );
}
