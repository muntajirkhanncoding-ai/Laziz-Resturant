import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Armchair, RefreshCw, Users } from 'lucide-react';
import api from '../api/client';
import Badge from '../components/ui/Badge';
import Modal from '../components/ui/Modal';
import Spinner from '../components/ui/Spinner';
import { currency } from '../lib/format';

const accents = {
  available: 'border-l-emerald-500',
  occupied: 'border-l-rose-500',
  reserved: 'border-l-amber-500',
  cleaning: 'border-l-sky-500',
};

const statusOptions = [
  { value: 'available', label: 'Available', hint: 'Ready to seat guests' },
  { value: 'occupied', label: 'Occupied', hint: 'Guests are dining' },
  { value: 'reserved', label: 'Reserved', hint: 'Held for a booking' },
  { value: 'cleaning', label: 'Cleaning', hint: 'Being reset by staff' },
];

export default function FloorPlan() {
  const [data, setData] = useState({ zones: [], tables: [] });
  const [loading, setLoading] = useState(true);
  const [zone, setZone] = useState('all');
  const [selected, setSelected] = useState(null);
  const [status, setStatus] = useState('available');
  const [saving, setSaving] = useState(false);
  const navigate = useNavigate();

  const load = () => {
    api
      .get('/tables')
      .then(setData)
      .catch((error) => toast.error(error.message))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  if (loading) return <Spinner label="Drawing the floor plan…" />;

  const tables = zone === 'all' ? data.tables : data.tables.filter((t) => t.zone_id === zone);
  const counts = data.tables.reduce((acc, table) => {
    acc[table.status] = (acc[table.status] || 0) + 1;
    return acc;
  }, {});

  const openTable = (table) => {
    setSelected(table);
    setStatus(table.status);
  };

  const save = async () => {
    setSaving(true);
    try {
      await api.put(`/tables/${selected.id}/status`, { status });
      toast.success(`${selected.table_number} marked ${status}`);
      setSelected(null);
      load();
    } catch (error) {
      toast.error(error.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            onClick={() => setZone('all')}
            className={`rounded-full px-4 py-2 text-xs font-semibold transition ${
              zone === 'all' ? 'bg-ink text-white' : 'bg-white text-stone-600 ring-1 ring-stone-200 hover:bg-stone-50'
            }`}
          >
            All zones
          </button>
          {data.zones.map((z) => (
            <button
              key={z.id}
              onClick={() => setZone(z.id)}
              className={`rounded-full px-4 py-2 text-xs font-semibold transition ${
                zone === z.id ? 'bg-ink text-white' : 'bg-white text-stone-600 ring-1 ring-stone-200 hover:bg-stone-50'
              }`}
            >
              {z.emoji} {z.name}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-3 text-xs text-stone-500">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-emerald-500" /> {counts.available || 0} free
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-rose-500" /> {counts.occupied || 0} busy
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-amber-500" /> {counts.reserved || 0} held
          </span>
          <button onClick={load} className="btn-ghost btn-sm" title="Refresh">
            <RefreshCw size={14} />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {tables.map((table) => (
          <button
            key={table.id}
            onClick={() => openTable(table)}
            className={`card border-l-4 p-4 text-left transition hover:-translate-y-0.5 hover:shadow-soft ${
              accents[table.status] || accents.available
            }`}
          >
            <div className="flex items-start justify-between">
              <div>
                <p className="font-display text-2xl font-semibold text-ink">{table.table_number}</p>
                <p className="mt-0.5 text-xs text-stone-400">
                  {table.zone_emoji} {table.zone_name}
                </p>
              </div>
              <Badge status={table.status} />
            </div>
            <div className="mt-4 flex items-center justify-between text-xs text-stone-500">
              <span className="inline-flex items-center gap-1">
                <Armchair size={14} /> {table.capacity} seats
              </span>
              {table.order_id && (
                <span className="font-semibold text-rose-600">Order #{table.order_id}</span>
              )}
            </div>
            {table.guest_name && (
              <div className="mt-3 rounded-lg bg-stone-50 px-2.5 py-1.5 text-xs text-stone-600">
                <Users size={12} className="mr-1 inline" /> {table.guest_name}
              </div>
            )}
          </button>
        ))}
      </div>

      <Modal
        open={!!selected}
        onClose={() => setSelected(null)}
        title={selected ? `${selected.table_number} · ${selected.zone_name}` : ''}
      >
        {selected && (
          <div>
            <div className="flex items-center justify-between rounded-xl bg-stone-50 px-4 py-3">
              <div className="flex items-center gap-2 text-sm text-stone-600">
                <Armchair size={16} /> Seats {selected.capacity} guests
              </div>
              <Badge status={selected.status} />
            </div>

            {selected.guest_name && (
              <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
                <p className="font-semibold">{selected.guest_name}</p>
                <p className="mt-0.5 text-xs text-amber-700">
                  Currently linked to this table
                  {selected.reservation_id ? ' (reservation)' : ''}
                </p>
              </div>
            )}

            <p className="label mt-5">Set table status</p>
            <div className="grid grid-cols-2 gap-2">
              {statusOptions.map((option) => (
                <button
                  key={option.value}
                  onClick={() => setStatus(option.value)}
                  className={`rounded-xl border px-3 py-2.5 text-left transition ${
                    status === option.value
                      ? 'border-emerald-600 bg-emerald-50 ring-1 ring-emerald-600'
                      : 'border-stone-200 bg-white hover:bg-stone-50'
                  }`}
                >
                  <p className="text-sm font-semibold capitalize text-ink">{option.label}</p>
                  <p className="text-[11px] text-stone-400">{option.hint}</p>
                </button>
              ))}
            </div>

            <div className="mt-6 flex items-center justify-between gap-2">
              {selected.order_id ? (
                <button
                  className="btn-secondary"
                  onClick={() => navigate(`/orders?open=${selected.order_id}`)}
                >
                  View active order
                </button>
              ) : (
                <span className="text-xs text-stone-400">
                  {selected.order_id ? '' : 'No active order on this table'}
                </span>
              )}
              <div className="flex gap-2">
                <button className="btn-secondary" onClick={() => setSelected(null)}>
                  Close
                </button>
                <button className="btn-primary" onClick={save} disabled={saving}>
                  {saving ? 'Saving…' : 'Save status'}
                </button>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
