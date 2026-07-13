export function HealthRing({ score, size = 80 }: { score: number; size?: number }) {
  const stroke = Math.max(4, Math.round(size * 0.08));
  const r = size / 2 - stroke;
  const c = 2 * Math.PI * r;
  const dash = (Math.max(0, Math.min(100, score)) / 100) * c;
  const color =
    score >= 65 ? "var(--color-success)"
      : score >= 40 ? "var(--color-warning)"
        : "var(--color-destructive)";
  return (
    <div className="relative grid shrink-0 place-items-center" style={{ height: size, width: size }}>
      <svg viewBox={`0 0 ${size} ${size}`} className="-rotate-90" style={{ height: size, width: size }}>
        <circle cx={size / 2} cy={size / 2} r={r} stroke="var(--color-border)" strokeWidth={stroke} fill="none" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          fill="none"
          strokeDasharray={`${dash} ${c - dash}`}
        />
      </svg>
      <span className="absolute font-bold" style={{ fontSize: size * 0.28 }}>{score}</span>
    </div>
  );
}