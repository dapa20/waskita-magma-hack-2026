/**
 * State standar untuk semua halaman: loading, error (dengan coba lagi), empty.
 * Satu bentuk agar pengalaman konsisten di seluruh aplikasi.
 */
export function Loading({ text = "Memuat data…" }) {
  return (
    <div className="skeleton" role="status" aria-live="polite">
      {text}
    </div>
  );
}

export function ErrorState({ message = "Gagal memuat data.", onRetry }) {
  return (
    <div className="state-error" role="alert">
      <span>{message}</span>
      {onRetry && (
        <button className="btn ghost" onClick={onRetry} type="button">
          Coba lagi
        </button>
      )}
    </div>
  );
}

export function Empty({ text = "Belum ada data untuk ditampilkan." }) {
  return <div className="skeleton">{text}</div>;
}
