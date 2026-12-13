import { useEffect, useState } from "react";
import { useVolcano } from "../App.jsx";
import { fmtDateTime, useApi } from "../api.js";
import { ErrorState, Loading } from "../components/State.jsx";

const STEPS = [
  { key: "waspada", label: "Waspada" },
  { key: "siaga", label: "Siaga" },
  { key: "awas", label: "Awas" },
];

const STEP_LABEL = Object.fromEntries(STEPS.map((step) => [step.key, step.label]));
const HISTORY_KEY = "waskita-sitrep-history";

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export default function Sitrep() {
  const { code } = useVolcano();
  const [step, setStep] = useState("siaga");
  const [approved, setApproved] = useState(false);
  const [approvedAt, setApprovedAt] = useState(null);
  const [officer, setOfficer] = useState("");
  const [agency, setAgency] = useState("");
  const [edited, setEdited] = useState(null);
  const [copyStatus, setCopyStatus] = useState("");
  const [history, setHistory] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(HISTORY_KEY) || "[]");
    } catch {
      return [];
    }
  });
  const { data, loading, error, reload } = useApi(`/api/sitrep?code=${code}&impact_step=${step}`, [step]);

  const text = edited ?? data?.text ?? "";
  const canApprove = Boolean(officer.trim() && agency.trim());

  const approve = () => {
    if (!canApprove) return;
    const at = new Date().toISOString();
    setApproved(true);
    setApprovedAt(at);
    const entry = {
      id: `${code}-${step}-${at}`,
      code,
      step,
      officer: officer.trim(),
      agency: agency.trim(),
      at,
      text,
    };
    setHistory((list) => [entry, ...list].slice(0, 20));
  };

  useEffect(() => {
    try {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
    } catch {
      /* penyimpanan penuh atau ditolak: riwayat hanya di memori */
    }
  }, [history]);

  const download = () => {
    const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `sitrep-${code}-${new Date().toISOString().slice(0, 10)}.txt`;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  const exportWord = () => {
    const identity = officer || agency
      ? `<p>Disusun oleh: ${escapeHtml(officer || "-")}${agency ? `, ${escapeHtml(agency)}` : ""}</p>`
      : "";
    const statusLine = approved
      ? `<p>Status: DISETUJUI petugas pada ${escapeHtml(fmtDateTime(approvedAt))}</p>`
      : `<p>Status: DRAF, menunggu tinjauan petugas</p>`;
    const facts = (data?.facts || [])
      .map(
        (fact) =>
          `<tr><td>${fact.n}</td><td>${escapeHtml(fact.label)}</td><td>${escapeHtml(
            fact.value
          )}</td><td>${escapeHtml(fact.source)}</td></tr>`
      )
      .join("");
    const html = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word"><head><meta charset="utf-8"><title>Laporan Situasi ${escapeHtml(
      code
    )}</title></head><body style="font-family:Arial,sans-serif;font-size:11pt">
      <h1 style="font-size:15pt">Laporan Situasi Gunung Api ${escapeHtml(code)}</h1>
      <p>Skenario dampak ${escapeHtml(STEP_LABEL[step] || step)} (simulasi, bukan status resmi)</p>
      ${identity}${statusLine}
      <p>Disusun sistem: ${escapeHtml(fmtDateTime(data?.generated_at))}</p>
      <pre style="white-space:pre-wrap;font-family:Arial,sans-serif;font-size:11pt">${escapeHtml(text)}</pre>
      <h2 style="font-size:12pt">Sumber angka</h2>
      <table border="1" cellspacing="0" cellpadding="4" style="border-collapse:collapse;font-size:10pt">
        <tr><th>No</th><th>Butir</th><th>Nilai</th><th>Sumber</th></tr>${facts}
      </table>
      <p style="font-size:9pt;color:#555">Aplikasi ini bukan kanal peringatan resmi PVMBG. Setiap angka tertelusur ke sumber dan wajib ditinjau petugas.</p>
    </body></html>`;
    const blob = new Blob([html], { type: "application/msword" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `sitrep-${code}-${new Date().toISOString().slice(0, 10)}.doc`;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  const copyText = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopyStatus("Teks berhasil disalin.");
      setTimeout(() => setCopyStatus(""), 3000);
    } catch {
      setCopyStatus("Teks tidak dapat disalin. Periksa izin clipboard peramban.");
    }
  };

  const exportPdf = () => {
    const facts = (data?.facts || [])
      .map(
        (fact) =>
          `<tr><td>${fact.n}</td><td>${escapeHtml(fact.label)}</td><td>${escapeHtml(
            fact.value
          )}</td><td>${escapeHtml(fact.source)}</td></tr>`
      )
      .join("");
    const identity = officer || agency
      ? `<p class="meta">Disusun oleh: ${escapeHtml(officer || "-")}${
          agency ? `, ${escapeHtml(agency)}` : ""
        }</p>`
      : "";
    const statusLine = approved
      ? `<p class="meta">Status: DISETUJUI petugas pada ${escapeHtml(fmtDateTime(approvedAt))}</p>`
      : `<p class="meta">Status: DRAF, menunggu tinjauan petugas</p>`;

    const html = `<!doctype html><html lang="id"><head><meta charset="utf-8"><title>Laporan Situasi ${escapeHtml(
      code
    )}</title><style>
      body{font-family:Inter,Arial,sans-serif;color:#111;margin:32px;line-height:1.5}
      h1{font-size:20px;margin:0 0 4px}
      .sub{color:#555;font-size:13px;margin:0 0 16px}
      .meta{color:#444;font-size:12.5px;margin:2px 0}
      pre{white-space:pre-wrap;font-family:Inter,Arial,sans-serif;font-size:13.5px;
          border-top:1px solid #ccc;border-bottom:1px solid #ccc;padding:12px 0;margin:16px 0}
      table{border-collapse:collapse;width:100%;font-size:12px;margin-top:8px}
      th,td{border:1px solid #ccc;padding:5px 7px;text-align:left}
      .disc{margin-top:16px;font-size:11.5px;color:#555}
    </style></head><body>
      <h1>Laporan Situasi Gunung Api ${escapeHtml(code)}</h1>
      <p class="sub">Skenario dampak ${escapeHtml(STEP_LABEL[step] || step)} (simulasi, bukan status resmi)</p>
      ${identity}
      ${statusLine}
      <p class="meta">Disusun sistem: ${escapeHtml(fmtDateTime(data?.generated_at))}</p>
      <pre>${escapeHtml(text)}</pre>
      <h2 style="font-size:14px">Sumber angka</h2>
      <table><thead><tr><th>No</th><th>Butir</th><th>Nilai</th><th>Sumber</th></tr></thead><tbody>${facts}</tbody></table>
      <p class="disc">Aplikasi ini bukan kanal peringatan resmi PVMBG. Setiap angka tertelusur ke sumbernya dan wajib ditinjau petugas. Angka penduduk mengikuti keterbatasan Impact Simulator (perkiraan tingkat kecamatan, belum diverifikasi BPS).</p>
    </body></html>`;

    const win = window.open("", "_blank", "width=820,height=920");
    if (!win) return;
    win.document.write(html);
    win.document.close();
    win.focus();
    win.print();
  };

  return (
    <>
      <div className="page-intro span-12">
        <h2>Susun laporan yang dapat ditelusuri</h2>
        <p>
          Draf laporan situasi disusun dari template deterministik (bukan model bahasa
          generatif). Setiap angka tertelusur ke sumbernya dan wajib ditinjau petugas
          sebelum disebarkan.
        </p>
      </div>

      <div className="workspace-grid sitrep-workspace span-12">
        <section className="card editor-card">
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10 }}>
            <h2 style={{ margin: 0 }}>Draf laporan</h2>
            <span style={{ flex: 1 }} />
            <span className={`pill ${approved ? "" : "warn"}`}>
              {approved ? "Disetujui" : "Menunggu tinjauan"}
            </span>
          </div>

          <div className="seg" style={{ marginBottom: 8 }}>
            {STEPS.map((option) => (
              <button
                key={option.key}
                className={step === option.key ? "on" : ""}
                aria-pressed={step === option.key}
                onClick={() => {
                  setStep(option.key);
                  setEdited(null);
                  setApproved(false);
                  setApprovedAt(null);
                }}
              >
                Skenario {option.label}
              </button>
            ))}
          </div>
          <div className="small" style={{ marginBottom: 12 }}>
            Skenario dampak ini adalah simulasi, bukan status resmi gunung api. Status
            resmi tetap mengikuti MAGMA/PVMBG.
          </div>

          {loading && <Loading text="Menyusun draf…" />}
          {error && <ErrorState message={error} onRetry={reload} />}

          {data && (
            <>
              <textarea
                className="sitrep"
                value={text}
                onChange={(event) => {
                  setEdited(event.target.value);
                  setApproved(false);
                  setApprovedAt(null);
                }}
                rows={24}
                style={{ width: "100%", resize: "vertical" }}
                aria-label="Draf laporan situasi"
              />

              <fieldset className="approve-box">
                <legend>Identitas penyusun</legend>
                <div className="approve-fields">
                  <div className="filter-field">
                    <label htmlFor="officer">Nama petugas</label>
                    <input
                      id="officer"
                      type="text"
                      value={officer}
                      placeholder="Nama lengkap"
                      onChange={(event) => {
                        setOfficer(event.target.value);
                        setApproved(false);
                        setApprovedAt(null);
                      }}
                    />
                  </div>
                  <div className="filter-field">
                    <label htmlFor="agency">Instansi</label>
                    <input
                      id="agency"
                      type="text"
                      value={agency}
                      placeholder="BPBD / Pos Pengamatan"
                      onChange={(event) => {
                        setAgency(event.target.value);
                        setApproved(false);
                        setApprovedAt(null);
                      }}
                    />
                  </div>
                </div>
                <div className="form-help">Nama petugas dan instansi wajib diisi sebelum draf disetujui.</div>
                {approved && (
                  <div className="small" style={{ marginTop: 8 }}>
                    Disetujui {officer} ({agency}) pada {fmtDateTime(approvedAt)}.
                  </div>
                )}
              </fieldset>

              <div style={{ display: "flex", gap: 8, marginTop: 12, flexWrap: "wrap" }}>
                <button
                  className="btn primary"
                  onClick={approve}
                  disabled={!canApprove}
                  title={canApprove ? "" : "Isi nama petugas dan instansi dulu"}
                >
                  Setujui draf
                </button>
                <button className="btn" onClick={exportPdf} type="button">
                  Unduh PDF
                </button>
                <button className="btn" onClick={exportWord} type="button">
                  Unduh Word
                </button>
                <button className="btn ghost" onClick={copyText} type="button">
                  {copyStatus.startsWith("Teks berhasil") ? "Tersalin" : "Salin teks"}
                </button>
                <button className="btn ghost" onClick={download} type="button">
                  Unduh .txt
                </button>
                <button
                  className="btn ghost"
                  onClick={() => {
                    setEdited(null);
                    setApproved(false);
                    setApprovedAt(null);
                  }}
                  disabled={edited === null}
                >
                  Kembalikan versi sistem
                </button>
              </div>
              <div className="action-status" role="status" aria-live="polite">{copyStatus}</div>
            </>
          )}
        </section>

        <section className="card">
          <h2>Panel sumber angka</h2>
          {(data?.facts || []).map((fact) => (
            <div className="fact" key={fact.n}>
              <span className="n">{fact.n}</span>
              <div style={{ flex: 1 }}>
                <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
                  <strong style={{ fontWeight: 500 }}>{fact.label}</strong>
                  <span>{fact.value}</span>
                </div>
                <div className="small" style={{ marginTop: 2 }}>
                  {fact.source}
                  {fact.matched ? " · cocok" : " · perlu tinjauan"}
                </div>
              </div>
            </div>
          ))}

          <div className="small" style={{ marginTop: 12 }}>
            Disusun {fmtDateTime(data?.generated_at)}
          </div>

          <div className="banner" style={{ marginTop: 12 }}>
            Setiap angka tertelusur ke sumber dan wajib ditinjau petugas. Angka penduduk
            mengikuti keterbatasan Impact Simulator (perkiraan tingkat kecamatan, belum
            diverifikasi BPS). Aplikasi ini bukan kanal peringatan resmi PVMBG.
          </div>

          <h2 style={{ marginTop: 18 }}>Riwayat laporan disetujui</h2>
          {history.length === 0 ? (
            <div className="small">Belum ada laporan disetujui. Riwayat tersimpan di peramban ini.</div>
          ) : (
            <ul className="history-list">
              {history.map((entry) => (
                <li key={entry.id}>
                  <div>
                    <b style={{ fontWeight: 600 }}>
                      Skenario {STEP_LABEL[entry.step] || entry.step}
                    </b>
                    <div className="small">
                      {entry.officer} · {entry.agency} · {fmtDateTime(entry.at)}
                    </div>
                  </div>
                  <div className="history-actions">
                    <button
                      className="btn ghost"
                      type="button"
                      onClick={() => {
                        setStep(entry.step);
                        setOfficer(entry.officer);
                        setAgency(entry.agency);
                        setEdited(entry.text);
                        setApproved(true);
                        setApprovedAt(entry.at);
                      }}
                    >
                      Muat
                    </button>
                    <button
                      className="btn ghost"
                      type="button"
                      onClick={() => setHistory((list) => list.filter((item) => item.id !== entry.id))}
                    >
                      Hapus
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}
