export default function Field({ label, hint, children, className = '' }) {
  return (
    <div className={className}>
      <label className="label">{label}</label>
      {children}
      {hint && <p className="mt-1 text-xs leading-relaxed text-stone-400">{hint}</p>}
    </div>
  );
}
