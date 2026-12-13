import { Fragment, useEffect, useMemo, useState } from "react";
import { useVolcano } from "../App.jsx";
import { fmtDate, noticeTime, useApi } from "../api.js";
import { Empty, ErrorState, Loading } from "../components/State.jsx";
import Term from "../components/Term.jsx";

const MAGMA_API = "https://vsi.esdm.go.id/data/api/v2/volcano/var";

function toCsv(items) {
  const header = ["noticenumber", "report_date", "jam", "level", "gempa_jenis", "gempa_jumlah"];
  const lines = [header.join(",")];
  for (const item of items) {
    const gempa = item.gempa.length ? item.gempa : [{ quake_type: "", count: "" }];
    for (const row of gempa) {
      lines.push(
        [
          item.noticenumber,
          item.report_date,
          noticeTime(item.noticenumber),
          item.level ?? "",
          `"${row.quake_type}"`,
          row.count,
        ].join(",")
      );
    }
  }
  return lines.join("\n");
}

export default function Laporan() {
  const { code } = useVolcano();
  const [limit, setLimit] = useState(30);
  const [rawQuery, setRawQuery] = useState("");
  const [query, setQuery] = useState("");
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [quakeType, setQuakeType] = useState("");
  const [open, setOpen] = useState(null);
  const [copied, setCopied] = useState(null);
  const [copyError, setCopyError] = useState("");
  const typesApi = useApi(`/api/series?code=${code}&days=400`);

  useEffect(() => {
    const id = setTimeout(() => setQuery(rawQuery.trim()), 350);
    return () => clearTimeout(id);
  }, [rawQuery]);

  const params = new URLSearchParams({ code, limit: String(limit) });
  if (query) params.set("q", query);
  if (start) params.set("start", start);
  if (end) params.set("end", end);
  if (quakeType) params.set("quake_type", quakeType);
  const path = `/api/reports?${params.toString()}`;

  const { data, loading, error, reload } = useApi(path, [query, start, end, quakeType, limit]);
  const quakeTypes = typesApi.data?.types || [];

  const items = data?.items || [];
  const totalEvents = useMemo(
    () => items.reduce((acc, item) => acc + item.gempa.reduce((s, r) => s + (r.count || 0), 0), 0),
    [items]
  );

  const exportCsv = () => {
    const blob = new Blob([toCsv(items)], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `waskita-var-${code}-${new Date().toISOString().slice(0, 10)}.csv`;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  const copyNotice = async (notice) => {
    try {
      await navigator.clipboard.writeText(notice);
      setCopied(notice);
      setCopyError("");
      setTimeout(() => setCopied(null), 1500);
    } catch {
      setCopied(null);
      setCopyError("Nomor laporan tidak dapat disalin. Periksa izin clipboard peramban.");
    }
  };

  const resetFilters = () => {
    setRawQuery("");
    setStart("");
    setEnd("");
    setQuakeType("");
  };

  return (
    <>
      <div className="page-intro span-12">
        <h2>Telusuri sumber data aktivitas</h2>
        <p>
          Arsip <Term term="VAR" /> dari MAGMA, sudah diparse menjadi jenis gempa
          terstruktur. Telusuri sumber angka yang dipakai modul lain.
        </p>
      </div>

      <section className="card filter-bar span-12">
        <div className="filter-field grow">
          <label htmlFor="var-search">Cari laporan</label>
          <input
            id="var-search"
            type="search"
            placeholder="Nomor laporan, visual, atau rekomendasi"
            value={rawQuery}
            onChange={(event) => setRawQuery(event.target.value)}
          />
        </div>
        <div className="filter-field">
          <label htmlFor="var-start">Dari tanggal</label>
          <input
            id="var-start"
            type="date"
            value={start}
            max={end || undefined}
            onChange={(event) => setStart(event.target.value)}
          />
        </div>
        <div className="filter-field">
          <label htmlFor="var-end">Sampai tanggal</label>
          <input
            id="var-end"
            type="date"
            value={end}
            min={start || undefined}
            onChange={(event) => setEnd(event.target.value)}
          />
        </div>
        <div className="filter-field">
          <label htmlFor="var-type">Jenis gempa</label>
          <select
            id="var-type"
            value={quakeType}
            onChange={(event) => setQuakeType(event.target.value)}
          >
            <option value="">Semua jenis</option>
            {quakeTypes.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
        </div>
        <div className="filter-field">
          <label htmlFor="var-limit">Jumlah</label>
          <select id="var-limit" value={limit} onChange={(event) => setLimit(Number(event.target.value))}>
            {[15, 30, 60, 120].map((option) => (
              <option key={option} value={option}>
                {option} laporan
              </option>
            ))}
          </select>
        </div>
        <div className="filter-actions">
          <button className="btn ghost" type="button" onClick={resetFilters}>
            Reset
          </button>
          <button className="btn primary" type="button" onClick={exportCsv} disabled={items.length === 0}>
            Ekspor CSV
          </button>
        </div>
      </section>

      <section className="card report-table-card span-12">
        <div className="result-head">
          <h2 style={{ margin: 0 }}>Daftar laporan</h2>
          <span className="small">
            {items.length} laporan · {totalEvents} kejadian gempa
          </span>
        </div>

        {loading && <Loading text="Memuat laporan…" />}
        {error && <ErrorState message={error} onRetry={reload} />}
        <div className="action-status" role="status" aria-live="polite">
          {copied ? `Nomor ${copied} berhasil disalin.` : copyError}
        </div>
        {!loading && !error && items.length === 0 && (
          <Empty text="Tidak ada laporan yang cocok dengan filter. Coba ubah kata kunci atau rentang tanggal." />
        )}

        {items.length > 0 && (
          <div className="table-wrap">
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
                {items.map((item) => {
                  const isOpen = open === item.noticenumber;
                  return (
                    <Fragment key={item.noticenumber}>
                      <tr>
                        <td>{fmtDate(item.report_date)}</td>
                        <td className="mono">{noticeTime(item.noticenumber)}</td>
                        <td className="small">{item.level_label || "-"}</td>
                        <td className="small">
                          {item.gempa
                            .slice(0, 3)
                            .map((row) => `${row.quake_type} ${row.count}`)
                            .join(" · ") || "-"}
                        </td>
                        <td style={{ textAlign: "right", whiteSpace: "nowrap" }}>
                          <button
                            className="btn ghost"
                            type="button"
                            onClick={() => setOpen(isOpen ? null : item.noticenumber)}
                          >
                            {isOpen ? "Tutup" : "Detail"}
                          </button>
                        </td>
                      </tr>
                      {isOpen && (
                        <tr>
                          <td colSpan={5} className="detail-cell">
                            <div className="detail-head">
                              <span className="mono small">No. {item.noticenumber}</span>
                              <span style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                                <button
                                  className="btn ghost"
                                  type="button"
                                  onClick={() => copyNotice(item.noticenumber)}
                                >
                                  {copied === item.noticenumber ? "Tersalin" : "Salin nomor"}
                                </button>
                                <a
                                  className="btn ghost"
                                  href={`${MAGMA_API}/${code}/${item.noticenumber}`}
                                  target="_blank"
                                  rel="noreferrer"
                                  title="Endpoint API MAGMA untuk laporan ini (butuh token Bearer)"
                                >
                                  Sumber MAGMA
                                </a>
                              </span>
                            </div>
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
                                            ? `${row.amp_min}-${row.amp_max} mm`
                                            : "-"}
                                        </td>
                                      </tr>
                                    ))}
                                    {item.gempa.length === 0 && (
                                      <tr>
                                        <td colSpan={3} className="small">
                                          Tidak ada gempa tercatat.
                                        </td>
                                      </tr>
                                    )}
                                  </tbody>
                                </table>
                              </div>
                              <div>
                                <div className="small" style={{ marginBottom: 4 }}>
                                  Visual & rekomendasi
                                </div>
                                <p className="small" style={{ marginTop: 0 }}>
                                  {item.visual || "-"}
                                </p>
                                <p className="rec" style={{ fontSize: 12.5 }}>
                                  {item.rekomendasi || "-"}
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
          </div>
        )}
      </section>
    </>
  );
}
