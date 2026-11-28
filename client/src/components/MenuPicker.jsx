import { useState } from 'react';
import { Minus, Plus } from 'lucide-react';
import { currency } from '../lib/format';

export default function MenuPicker({ categories, cart, setCart }) {
  const [activeId, setActiveId] = useState(categories[0]?.id ?? null);
  const active = categories.find((c) => c.id === activeId) || categories[0];
  const items = (active?.items || []).filter((item) => item.is_available);

  const change = (item, delta) => {
    setCart((prev) => {
      const next = { ...prev };
      const current = next[item.id]?.qty || 0;
      const qty = current + delta;
      if (qty <= 0) delete next[item.id];
      else next[item.id] = { item, qty };
      return next;
    });
  };

  return (
    <div>
      <div className="flex flex-wrap gap-1.5">
        {categories.map((category) => (
          <button
            key={category.id}
            type="button"
            onClick={() => setActiveId(category.id)}
            className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
              category.id === active?.id
                ? 'bg-emerald-700 text-white'
                : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
            }`}
          >
            {category.name}
          </button>
        ))}
      </div>

      <div className="mt-3 grid max-h-72 grid-cols-1 gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
        {items.map((item) => {
          const qty = cart[item.id]?.qty || 0;
          return (
            <div
              key={item.id}
              className={`rounded-xl border p-3 transition ${
                qty ? 'border-emerald-300 bg-emerald-50/60' : 'border-stone-200 bg-white'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-ink">
                    {item.emoji} {item.name}
                  </p>
                  <p className="mt-0.5 flex items-center gap-1.5 text-xs text-stone-500">
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        item.is_veg ? 'bg-emerald-500' : 'bg-rose-500'
                      }`}
                    />
                    {currency(item.price)}
                    {item.is_spicy && <span title="Spicy">🌶️</span>}
                  </p>
                </div>
                {qty === 0 ? (
                  <button
                    type="button"
                    onClick={() => change(item, 1)}
                    className="rounded-lg bg-emerald-700 p-1.5 text-white transition hover:bg-emerald-800"
                    aria-label={`Add ${item.name}`}
                  >
                    <Plus size={14} />
                  </button>
                ) : (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => change(item, -1)}
                      className="rounded-lg bg-white p-1 text-emerald-700 ring-1 ring-emerald-200"
                      aria-label={`Remove one ${item.name}`}
                    >
                      <Minus size={13} />
                    </button>
                    <span className="w-4 text-center text-sm font-bold text-emerald-800">{qty}</span>
                    <button
                      type="button"
                      onClick={() => change(item, 1)}
                      className="rounded-lg bg-emerald-700 p-1 text-white"
                      aria-label={`Add one ${item.name}`}
                    >
                      <Plus size={13} />
                    </button>
                  </div>
                )}
              </div>
            </div>
          );
        })}
        {items.length === 0 && (
          <p className="col-span-full py-6 text-center text-sm text-stone-400">
            No available dishes in this category.
          </p>
        )}
      </div>
    </div>
  );
}
