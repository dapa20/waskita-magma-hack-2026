import { Component } from "react";

/**
 * Menangkap error render agar satu komponen rusak tidak memutihkan seluruh UI.
 * Pesan sengaja generik dan tidak menampilkan stack trace ke pengguna.
 */
export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, info) {
    // Dicatat ke konsol pengembang saja; tidak dikirim ke pihak ketiga.
    console.error("WASKITA render error:", error, info?.componentStack);
  }

  render() {
    if (this.state.hasError) {
      return (
        <section className="card" role="alert">
          <h2>Terjadi kesalahan tampilan</h2>
          <p className="small" style={{ marginTop: 0 }}>
            Sebagian data gagal ditampilkan. Muat ulang halaman untuk mencoba lagi.
            Status dan rekomendasi resmi tetap dapat dibaca di MAGMA Indonesia.
          </p>
          <button className="btn primary" onClick={() => window.location.reload()}>
            Muat ulang
          </button>
        </section>
      );
    }
    return this.props.children;
  }
}
