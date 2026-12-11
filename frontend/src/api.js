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
  1: "#1B9AAA",
  2: "#F58A1F",
  3: "#E5383B",
};

export function fmtDate(iso, opts = { day: "numeric", month: "long", year: "numeric" }) {
  if (!iso) return "—";
  const value = iso.length === 10 ? iso + "T00:00:00" : iso;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("id-ID", opts);
}

export function fmtDateTime(iso) {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function fmtNumber(value) {
  if (value === null || value === undefined) return "—";
  return Number(value).toLocaleString("id-ID");
}

export function noticeTime(noticenumber) {
  if (!noticenumber || noticenumber.length < 12) return "—";
  return `${noticenumber.slice(8, 10)}:${noticenumber.slice(10, 12)}`;
}
