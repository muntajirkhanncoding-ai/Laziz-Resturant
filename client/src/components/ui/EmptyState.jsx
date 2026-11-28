import { Inbox } from 'lucide-react';

export default function EmptyState({ icon: Icon = Inbox, title = 'Nothing here yet', hint }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 py-14 text-center">
      <span className="rounded-2xl bg-stone-100 p-3 text-stone-400">
        <Icon size={22} />
      </span>
      <p className="text-sm font-semibold text-stone-600">{title}</p>
      {hint && <p className="max-w-sm text-xs text-stone-400">{hint}</p>}
    </div>
  );
}
