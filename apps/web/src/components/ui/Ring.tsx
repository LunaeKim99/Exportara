// Circular score ring shared by the readiness hero, the score cards and the
// supplier catalog. Value is always 0-100 so the same component can show a
// percentage or a /100 match score.
export default function Ring({
  value,
  size = 64,
  stroke = 6,
  suffix = "%",
  caption,
  tone,
  ariaLabel,
}: {
  value: number;
  size?: number;
  stroke?: number;
  suffix?: string;
  caption?: string;
  tone?: "yellow";
  ariaLabel?: string;
}) {
  const safe = Math.max(0, Math.min(100, Number.isFinite(value) ? value : 0));
  // 1px of breathing room so the stroke never sits tangent to (and clips
  // against) the SVG viewport edge.
  const radius = Math.max(1, (size - stroke) / 2 - 1);
  const circumference = 2 * Math.PI * radius;
  const center = size / 2;
  return (
    // Class is .score-ring, not .ring: Tailwind's `ring` utility adds a
    // square 1px box-shadow, which drew a box around every circular ring.
    <div
      className={
        "score-ring" +
        (size >= 120 ? " score-ring-lg" : size <= 50 ? " score-ring-sm" : "") +
        (tone === "yellow" ? " score-ring-yellow" : "")
      }
      style={{ width: size, height: size }}
      role="img"
      aria-label={
        ariaLabel ??
        `${Math.round(safe)}${suffix}${caption ? " " + caption : ""}`
      }
    >
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        aria-hidden="true"
        focusable="false"
      >
        <circle
          className="score-ring-track"
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          strokeWidth={stroke}
        />
        <circle
          className="score-ring-arc"
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          strokeWidth={stroke}
          strokeLinecap={safe === 0 ? "butt" : "round"}
          strokeDasharray={`${(circumference * safe) / 100} ${circumference}`}
          transform={`rotate(-90 ${center} ${center})`}
        />
      </svg>
      <span className="score-ring-center" aria-hidden="true">
        <b>
          {Math.round(safe)}
          {suffix}
        </b>
        {caption && <small>{caption}</small>}
      </span>
    </div>
  );
}
