function Reel({ cx, cy, spinning }: { cx: number; cy: number; spinning?: boolean }) {
  const spokes = [0, 60, 120, 180, 240, 300];
  return (
    <g className={spinning ? "reel spinning" : "reel"}>
      <circle cx={cx} cy={cy} r="36" fill="#1a1410" stroke="#6a5c4a" strokeWidth="2.5" />
      <circle cx={cx} cy={cy} r="28" fill="none" stroke="#3d342c" strokeWidth="10" />
      {spokes.map((deg) => {
        const rad = (deg * Math.PI) / 180;
        return (
          <line
            key={deg}
            x1={cx}
            y1={cy}
            x2={cx + Math.cos(rad) * 20}
            y2={cy + Math.sin(rad) * 20}
            stroke="#d4c4a8"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        );
      })}
      <circle cx={cx} cy={cy} r="8" fill="#cbb89a" />
      <circle cx={cx} cy={cy} r="3.2" fill="#1a1612" />
    </g>
  );
}

export function Cassette({
  title,
  subtitle,
  image,
  side = "A",
  spinning = false,
  note,
}: {
  title: string;
  subtitle?: string;
  image?: string | null;
  side?: "A" | "B";
  spinning?: boolean;
  note?: string;
}) {
  return (
    <div className="cassette">
      <svg className="cassette-svg" viewBox="0 0 420 260" aria-hidden="true">
        <defs>
          <linearGradient id={`shell-${side}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#3a342c" />
            <stop offset="42%" stopColor="#241f1a" />
            <stop offset="100%" stopColor="#14110e" />
          </linearGradient>
          <linearGradient id={`window-${side}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#1c1814" />
            <stop offset="100%" stopColor="#0a0908" />
          </linearGradient>
        </defs>
        <rect x="8" y="12" width="404" height="236" rx="18" fill={`url(#shell-${side})`} stroke="#4a4338" strokeWidth="2" />
        <rect x="20" y="24" width="10" height="212" rx="3" fill="#e8c39a" />
        <circle cx="42" cy="42" r="5" fill="#4a4338" stroke="#2a241e" />
        <circle cx="378" cy="42" r="5" fill="#4a4338" stroke="#2a241e" />
        <circle cx="42" cy="218" r="5" fill="#4a4338" stroke="#2a241e" />
        <circle cx="378" cy="218" r="5" fill="#4a4338" stroke="#2a241e" />
        <rect x="90" y="128" width="240" height="80" rx="8" fill={`url(#window-${side})`} stroke="#2c2823" />
        <path
          d="M148 151 H272 A16 16 0 0 1 272 183 H148 A16 16 0 0 1 148 151 Z"
          fill="none"
          stroke="#5c5040"
          strokeWidth="6"
        />
        <Reel cx={148} cy={167} spinning={spinning} />
        <Reel cx={272} cy={167} spinning={spinning} />
        <rect x="118" y="214" width="184" height="18" rx="4" fill="#0c0b0a" />
        <circle cx="148" cy="223" r="5" fill="#2a241e" />
        <circle cx="272" cy="223" r="5" fill="#2a241e" />
        <rect x="188" y="218" width="44" height="10" rx="2" fill="#1a1612" />
      </svg>
      <div className="cassette-label">
        {image ? <img src={image} alt="" /> : <span className="cassette-thumb" />}
        <div>
          <span className="cassette-side">Side {side}</span>
          <p className="tape-title">{title}</p>
          {subtitle ? <p className="tape-artist">{subtitle}</p> : null}
          {note ? <p className="tape-note">{note}</p> : null}
        </div>
      </div>
    </div>
  );
}
