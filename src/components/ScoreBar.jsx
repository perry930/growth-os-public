export default function ScoreBar({ value, max = 5, color = 'bg-indigo-500', height = 3 }) {
  const pct = Math.min((value / max) * 100, 100);
  return (
    <div className={`w-full rounded-full overflow-hidden bg-stone-200`} style={{ height }}>
      <div className={`h-full rounded-full transition-all duration-300 ${color}`} style={{ width: `${pct}%` }} />
    </div>
  );
}

export function ScoreDots({ value, max = 5, activeColor = 'bg-indigo-500', inactiveColor = 'bg-stone-300' }) {
  return (
    <span className="inline-flex gap-0.5">
      {Array.from({ length: max }, (_, i) => (
        <span key={i} className={`w-1.5 h-1.5 rounded-full ${i < value ? activeColor : inactiveColor}`} />
      ))}
    </span>
  );
}
