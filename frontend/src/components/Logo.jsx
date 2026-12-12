/**
 * Identitas visual WASKITA: siluet gunung api + asap di dalam ubin navy.
 * Dipakai di topbar, footer, dan landing. Teks memakai currentColor agar
 * menyesuaikan latar terang/gelap.
 */
export default function Logo({ size = 34, withText = true, tagline = "Pendukung keputusan gunung api" }) {
  return (
    <span className="logo">
      <svg
        className="logo-mark"
        width={size}
        height={size}
        viewBox="0 0 40 40"
        role="img"
        aria-label="Logo WASKITA"
      >
        <rect width="40" height="40" rx="10" fill="var(--navy-soft)" />
        <path d="M8 31 L17 15 L20 19 L23 15 L32 31 Z" fill="#ffffff" />
        <path
          d="M20 14 q3.2 -3 1 -6 q-2 -3 1 -6"
          fill="none"
          stroke="var(--fire)"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
      </svg>
      {withText && (
        <span className="logo-text">
          WASKITA
          {tagline && <small>{tagline}</small>}
        </span>
      )}
    </span>
  );
}
