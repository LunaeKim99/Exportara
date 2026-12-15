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
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const center = size / 2;
  return (
    <div
      className={
        "ring" +
        (size >= 120 ? " ring-lg" : size <= 50 ? " ring-sm" : "") +
        (tone === "yellow" ? " ring-yellow" : "")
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
          className="ring-track"
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          strokeWidth={stroke}
        />
        <circle
          className="ring-arc"
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={`${(circumference * safe) / 100} ${circumference}`}
          transform={`rotate(-90 ${center} ${center})`}
        />
      </svg>
      <span className="ring-center" aria-hidden="true">
        <b>
          {Math.round(safe)}
          {suffix}
        </b>
        {caption && <small>{caption}</small>}
      </span>
    </div>
  );
}
