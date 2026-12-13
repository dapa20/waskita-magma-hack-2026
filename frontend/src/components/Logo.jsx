/**
 * Identitas visual WASKITA: siluet gunung api modern dengan pulsa seismik
 * dan aksen magma di dalam ubin gradien navy.
 */
export default function Logo({ size = 36, withText = true, tagline = "Pendukung keputusan gunung api" }) {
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
        <defs>
          <linearGradient id="waskita-bg" x1="0" y1="0" x2="40" y2="40" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#1b3559" />
            <stop offset="100%" stopColor="#091930" />
          </linearGradient>
          <linearGradient id="waskita-fire" x1="16" y1="6" x2="24" y2="18" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#ff7b47" />
            <stop offset="100%" stopColor="#e8571f" />
          </linearGradient>
        </defs>
        <rect width="40" height="40" rx="11" fill="url(#waskita-bg)" />
        <rect x="0.75" y="0.75" width="38.5" height="38.5" rx="10.25" fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="1" />
        {/* Cincin radar halus di puncak */}
        <circle cx="20" cy="12" r="6.5" fill="none" stroke="rgba(255,123,71,0.28)" strokeWidth="1.2" />
        {/* Siluet gunung berfaset modern */}
        <path d="M7.5 31.5 L16.8 15.5 L20 18.8 L23.2 15.5 L32.5 31.5 Z" fill="#ffffff" />
        <path d="M20 18.8 L23.2 15.5 L32.5 31.5 L20 31.5 Z" fill="#dbe4f0" />
        {/* Gelombang seismik / magma di kawah */}
        <path
          d="M17.2 13.8 L19 11.4 L20.8 13.6 L22.8 9.8"
          fill="none"
          stroke="url(#waskita-fire)"
          strokeWidth="2.3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="22.8" cy="9.8" r="1.6" fill="#ff7b47" />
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
