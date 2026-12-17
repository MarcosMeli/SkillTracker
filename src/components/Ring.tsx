export default function Ring({ pct, size = 96, stroke = 8 }: { pct: number; size?: number; stroke?: number }) {
  const r = 40 - stroke / 2 - 2
  const c = 2 * Math.PI * r
  const dash = (Math.max(0, Math.min(100, pct)) / 100) * c
  return (
    <svg width={size} height={size} viewBox="0 0 80 80" role="img" aria-label={`${pct}%`}>
      <circle cx="40" cy="40" r={r} fill="none" stroke="var(--color-track)" strokeWidth={stroke} />
      {dash > 0 && <circle
        cx="40" cy="40" r={r} fill="none" stroke="var(--color-accent)" strokeWidth={stroke}
        strokeLinecap="round" strokeDasharray={`${dash} ${c}`} transform="rotate(-90 40 40)"
        style={{ transition: 'stroke-dasharray .5s ease' }}
      />}
      <text x="40" y="46" textAnchor="middle" fontSize="18" fontWeight="700" fill="var(--color-fg)">{pct}%</text>
    </svg>
  )
}

export function Bar({ pct, className = '' }: { pct: number; className?: string }) {
  return (
    <div className={`h-1.5 rounded-full bg-track overflow-hidden ${className}`}>
      <div className="h-full rounded-full bg-accent transition-[width] duration-500" style={{ width: `${pct}%` }} />
    </div>
  )
}
