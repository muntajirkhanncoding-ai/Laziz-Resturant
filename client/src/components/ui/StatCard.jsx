const tones = {
  emerald: 'bg-emerald-50 text-emerald-700',
  amber: 'bg-amber-50 text-amber-700',
  rose: 'bg-rose-50 text-rose-700',
  sky: 'bg-sky-50 text-sky-700',
  violet: 'bg-violet-50 text-violet-700',
};

export default function StatCard({ icon: Icon, label, value, sub, tone = 'emerald' }) {
  return (
    <div className="card p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wide text-stone-400">{label}</p>
          <p className="mt-2 truncate font-display text-3xl font-semibold text-ink">{value}</p>
          {sub && <p className="mt-1 text-xs text-stone-500">{sub}</p>}
        </div>
        <span className={`shrink-0 rounded-xl p-2.5 ${tones[tone] || tones.emerald}`}>
          <Icon size={20} />
        </span>
      </div>
    </div>
  );
}
