const styles = {
  available: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  occupied: 'bg-rose-50 text-rose-700 ring-rose-600/20',
  reserved: 'bg-amber-50 text-amber-700 ring-amber-600/20',
  cleaning: 'bg-sky-50 text-sky-700 ring-sky-600/20',
  confirmed: 'bg-sky-50 text-sky-700 ring-sky-600/20',
  seated: 'bg-violet-50 text-violet-700 ring-violet-600/20',
  completed: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  cancelled: 'bg-stone-100 text-stone-500 ring-stone-500/20',
  no_show: 'bg-stone-100 text-stone-500 ring-stone-500/20',
  open: 'bg-amber-50 text-amber-700 ring-amber-600/20',
  preparing: 'bg-orange-50 text-orange-700 ring-orange-600/20',
  served: 'bg-sky-50 text-sky-700 ring-sky-600/20',
  pending: 'bg-stone-100 text-stone-600 ring-stone-500/20',
};

export default function Badge({ status, children }) {
  const style = styles[status] || styles.pending;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ring-1 ring-inset ${style}`}
    >
      {children || String(status || '').replace('_', ' ')}
    </span>
  );
}
