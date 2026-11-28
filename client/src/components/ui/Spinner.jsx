export default function Spinner({ label }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-20">
      <div className="h-8 w-8 animate-spin rounded-full border-2 border-emerald-600 border-t-transparent" />
      {label && <p className="text-sm text-stone-400">{label}</p>}
    </div>
  );
}
