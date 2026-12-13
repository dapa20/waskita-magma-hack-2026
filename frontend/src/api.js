import { useCallback, useEffect, useState } from "react";

const BASE = import.meta.env.VITE_API_BASE || "";

export function useApi(path, deps = []) {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);
  const [nonce, setNonce] = useState(0);

  useEffect(() => {
    if (!path) return;
    let alive = true;
    setLoading(true);
    setError(null);
    fetch(BASE + path)
      .then(async (response) => {
        if (!response.ok) {
          throw new Error(`Permintaan gagal (${response.status})`);
        }
        return response.json();
      })
      .then((payload) => {
        if (alive) setData(payload);
      })
      .catch((err) => {
        if (alive) setError(err.message || "Gagal memuat data");
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [path, nonce, ...deps]);

  const reload = useCallback(() => setNonce((value) => value + 1), []);
  return { data, error, loading, reload };
}

export const LEVEL_COLORS = {
  1: "var(--l1)",
  2: "var(--l2)",
  3: "var(--l3)",
  4: "var(--l4)",
};

export const LEVEL_TEXT = {
  1: "Normal",
  2: "Waspada",
  3: "Siaga",
  4: "Awas",
};

export const KRB_COLORS = {
  1: "#FACC15",
  2: "#F97316",
  3: "#DC2626",
};

// Warna tetap per jenis gempa agar makna tidak berubah saat urutan data berubah.
const QUAKE_COLORS = {
  "Gempa Vulkanik Dangkal": "#E8571F",
  "Gempa Vulkanik Dalam": "#0E5C67",
  "Gempa Fase Banyak": "#217A66",
  "Gempa Guguran": "#9A6A22",
  "Gempa Hembusan": "#58708F",
  "Gempa Tektonik Lokal": "#38566F",
  "Gempa Tektonik Jauh": "#738095",
  "Gempa Low Frequency": "#6D7250",
  "Gempa Hybrid/Fase Banyak": "#317B80",
  Tremor: "#B8400F",
};

const QUAKE_FALLBACK = ["#0E5C67", "#217A66", "#58708F", "#9A6A22", "#38566F", "#6D7250"];

export function quakeColor(name = "") {
  if (QUAKE_COLORS[name]) return QUAKE_COLORS[name];
  const normalized = name.toLowerCase();
  const known = Object.keys(QUAKE_COLORS).find((key) => {
    const candidate = key.toLowerCase();
    return normalized.includes(candidate) || candidate.includes(normalized);
  });
  if (known) return QUAKE_COLORS[known];
  const hash = [...name].reduce((total, char) => total + char.charCodeAt(0), 0);
  return QUAKE_FALLBACK[hash % QUAKE_FALLBACK.length];
}

export function fmtDate(iso, opts = { day: "numeric", month: "long", year: "numeric" }) {
  if (!iso) return "-";
  const value = iso.length === 10 ? iso + "T00:00:00" : iso;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return date.toLocaleDateString("id-ID", opts);
}

export function fmtDateTime(iso) {
  if (!iso) return "-";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "-";
  return date.toLocaleString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function fmtNumber(value) {
  if (value === null || value === undefined) return "-";
  return Number(value).toLocaleString("id-ID");
}

export function noticeTime(noticenumber) {
  if (!noticenumber || noticenumber.length < 12) return "-";
  return `${noticenumber.slice(8, 10)}:${noticenumber.slice(10, 12)}`;
}

/**
 * Umur data dari timestamp pembaruan. Dipakai penanda kedaluwarsa otomatis.
 * level: "fresh" (< 6 jam), "aging" (6-24 jam), "stale" (> 24 jam).
 */
export function dataAge(iso) {
  if (!iso) return null;
  const then = new Date(iso);
  if (Number.isNaN(then.getTime())) return null;
  const hours = Math.max(0, (Date.now() - then.getTime()) / 3_600_000);
  let level = "fresh";
  if (hours > 24) level = "stale";
  else if (hours > 6) level = "aging";
  return { hours, level };
}

export function fmtAge(hours) {
  if (hours === null || hours === undefined) return "-";
  if (hours < 1) return "kurang dari 1 jam lalu";
  if (hours < 24) return `${Math.round(hours)} jam lalu`;
  const days = Math.floor(hours / 24);
  return `${days} hari lalu`;
}
