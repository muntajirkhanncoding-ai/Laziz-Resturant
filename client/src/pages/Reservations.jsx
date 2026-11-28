import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { CalendarCheck, Plus, Search } from 'lucide-react';
import api from '../api/client';
import { useAuthStore } from '../store/authStore';
import Badge from '../components/ui/Badge';
import EmptyState from '../components/ui/EmptyState';
import Field from '../components/ui/Field';
import Modal from '../components/ui/Modal';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import Spinner from '../components/ui/Spinner';
import { fmtDate, fmtTime, todayStr } from '../lib/format';

const tabs = [
  { key: 'all', label: 'All' },
  { key: 'confirmed', label: 'Confirmed' },
  { key: 'seated', label: 'Seated' },
  { key: 'completed', label: 'Completed' },
  { key: 'cancelled', label: 'Cancelled' },
];

function ReservationFormModal({ open, onClose, initial, defaultDate, tables, onSaved }) {
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setForm(
      initial
        ? {
            guest_name: initial.guest_name,
            phone: initial.phone,
            email: initial.email || '',
            reservation_date: initial.reservation_date,
            reservation_time: initial.reservation_time,
            party_size: initial.party_size,
            table_id: initial.table_id || '',
            special_requests: initial.special_requests || '',
          }
        : {
            guest_name: '',
            phone: '',
            email: '',
            reservation_date: defaultDate,
            reservation_time: '19:00',
            party_size: 2,
            table_id: '',
            special_requests: '',
          }
    );
  }, [open, initial, defaultDate]);

  if (!open || !form) return null;

  const set = (key) => (event) => setForm((prev) => ({ ...prev, [key]: event.target.value }));

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        party_size: Number(form.party_size),
        table_id: form.table_id ? Number(form.table_id) : null,
      };
      if (initial) await api.put(`/reservations/${initial.id}`, payload);
      else await api.post('/reservations', payload);
      toast.success(initial ? 'Reservation updated' : 'Reservation confirmed');
      onSaved();
      onClose();
    } catch (error) {
      toast.error(error.message);
    } finally {
      setSaving(false);
    }
  };

  const tableOptions = tables.filter((table) => table.capacity >= Number(form.party_size || 1));

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initial ? 'Edit reservation' : 'New reservation'}
      wide
    >
      <form onSubmit={submit} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Guest name">
          <input
            className="input"
            required
            value={form.guest_name}
            onChange={set('guest_name')}
            placeholder="e.g. Rohan Mehta"
          />
        </Field>
        <Field label="Phone">
          <input
            className="input"
            required
            value={form.phone}
            onChange={set('phone')}
            placeholder="10-digit mobile"
          />
        </Field>
        <Field label="Email (optional)">
          <input type="email" className="input" value={form.email} onChange={set('email')} />
        </Field>
        <Field label="Party size">
          <input
            type="number"
            min="1"
            max="20"
            className="input"
            required
            value={form.party_size}
            onChange={set('party_size')}
          />
        </Field>
        <Field label="Date">
          <input
            type="date"
            className="input"
            required
            value={form.reservation_date}
            onChange={set('reservation_date')}
          />
        </Field>
        <Field label="Time">
          <input
            type="time"
            className="input"
            required
            value={form.reservation_time}
            onChange={set('reservation_time')}
          />
        </Field>
        <Field
          label="Table"
          hint="Leave on auto-assign and Laziz picks the smallest table that fits the party."
          className="sm:col-span-2"
        >
          <select className="input" value={form.table_id} onChange={set('table_id')}>
            <option value="">Auto-assign best table</option>
            {tableOptions.map((table) => (
              <option key={table.id} value={table.id}>
                {table.table_number} · {table.zone_name} · {table.capacity} seats
                {table.status === 'occupied' ? ' (occupied now)' : ''}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Special requests" className="sm:col-span-2">
          <textarea
            className="input"
            rows="2"
            value={form.special_requests}
            onChange={set('special_requests')}
            placeholder="Jain food, birthday setup, window seat…"
          />
        </Field>
        <div className="flex justify-end gap-2 sm:col-span-2">
          <button type="button" className="btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button className="btn-primary" disabled={saving}>
            {saving ? 'Saving…' : initial ? 'Save changes' : 'Confirm reservation'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export default function Reservations() {
  const user = useAuthStore((state) => state.user);
  const [date, setDate] = useState(todayStr());
  const [tab, setTab] = useState('all');
  const [search, setSearch] = useState('');
  const [data, setData] = useState({ reservations: [], counts: { all: 0 } });
  const [tables, setTables] = useState([]);
  const [loading, setLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [confirm, setConfirm] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = { date };
      if (tab !== 'all') params.status = tab;
      if (search.trim()) params.search = search.trim();
      const response = await api.get('/reservations', { params });
      setData(response);
    } catch (error) {
      toast.error(error.message);
    } finally {
      setLoading(false);
    }
  }, [date, tab, search]);

  useEffect(() => {
    const timer = setTimeout(load, 250);
    return () => clearTimeout(timer);
  }, [load]);

  useEffect(() => {
    api
      .get('/tables')
      .then((response) => setTables(response.tables))
      .catch(() => {});
  }, []);

  const runAction = async (reservation, action) => {
    setBusy(true);
    try {
      if (action === 'seat') await api.post(`/reservations/${reservation.id}/seat`);
      if (action === 'complete') await api.post(`/reservations/${reservation.id}/complete`);
      if (action === 'cancel') await api.post(`/reservations/${reservation.id}/cancel`);
      if (action === 'delete') await api.delete(`/reservations/${reservation.id}`);
      toast.success('Reservation updated');
      setConfirm(null);
      load();
    } catch (error) {
      toast.error(error.message);
    } finally {
      setBusy(false);
    }
  };

  const openNew = () => {
    setEditing(null);
    setFormOpen(true);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="date"
            className="input w-auto"
            value={date}
            onChange={(event) => setDate(event.target.value)}
          />
          <div className="relative">
            <Search
              size={15}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400"
            />
            <input
              className="input w-56 pl-9"
              placeholder="Search guest, phone, table…"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>
        </div>
        <button className="btn-primary" onClick={openNew}>
          <Plus size={16} /> New reservation
        </button>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {tabs.map((item) => (
          <button
            key={item.key}
            onClick={() => setTab(item.key)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
              tab === item.key
                ? 'bg-ink text-white'
                : 'bg-white text-stone-600 ring-1 ring-stone-200 hover:bg-stone-50'
            }`}
          >
            {item.label}
            <span className={`ml-1.5 ${tab === item.key ? 'text-stone-300' : 'text-stone-400'}`}>
              {item.key === 'all'
                ? data.counts.all || 0
                : data.counts[item.key] || 0}
            </span>
          </button>
        ))}
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[940px]">
            <thead>
              <tr className="border-b border-stone-100">
                <th className="table-th">Guest</th>
                <th className="table-th">Contact</th>
                <th className="table-th">Date & time</th>
                <th className="table-th">Party</th>
                <th className="table-th">Table</th>
                <th className="table-th">Status</th>
                <th className="table-th text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-50">
              {data.reservations.map((reservation) => (
                <tr key={reservation.id} className="hover:bg-stone-50/60">
                  <td className="table-td">
                    <p className="font-semibold text-ink">{reservation.guest_name}</p>
                    {reservation.special_requests && (
                      <p className="mt-0.5 max-w-[220px] truncate text-xs text-amber-700">
                        📝 {reservation.special_requests}
                      </p>
                    )}
                  </td>
                  <td className="table-td">
                    <p className="text-stone-700">{reservation.phone}</p>
                    {reservation.email && (
                      <p className="text-xs text-stone-400">{reservation.email}</p>
                    )}
                  </td>
                  <td className="table-td">
                    <p className="text-stone-700">{fmtDate(reservation.reservation_date)}</p>
                    <p className="text-xs font-semibold text-emerald-700">
                      {fmtTime(reservation.reservation_time)}
                    </p>
                  </td>
                  <td className="table-td text-stone-700">{reservation.party_size}</td>
                  <td className="table-td">
                    <span className="rounded-lg bg-stone-100 px-2 py-1 font-mono text-xs font-bold text-stone-700">
                      {reservation.table_number || '—'}
                    </span>
                  </td>
                  <td className="table-td">
                    <Badge status={reservation.status} />
                  </td>
                  <td className="table-td">
                    <div className="flex justify-end gap-1.5">
                      {reservation.status === 'confirmed' && (
                        <button
                          className="btn-secondary btn-sm"
                          onClick={() => runAction(reservation, 'seat')}
                        >
                          Seat
                        </button>
                      )}
                      {reservation.status === 'seated' && (
                        <button
                          className="btn-secondary btn-sm"
                          onClick={() => runAction(reservation, 'complete')}
                        >
                          Complete
                        </button>
                      )}
                      {(reservation.status === 'confirmed' || reservation.status === 'seated') && (
                        <>
                          <button
                            className="btn-secondary btn-sm"
                            onClick={() => {
                              setEditing(reservation);
                              setFormOpen(true);
                            }}
                          >
                            Edit
                          </button>
                          <button
                            className="btn-secondary btn-sm"
                            onClick={() => setConfirm({ action: 'cancel', reservation })}
                          >
                            Cancel
                          </button>
                        </>
                      )}
                      {user?.role !== 'waiter' && (
                        <button
                          className="btn-danger btn-sm"
                          onClick={() => setConfirm({ action: 'delete', reservation })}
                        >
                          Delete
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {loading && data.reservations.length === 0 && <Spinner label="Fetching reservations…" />}
        {!loading && data.reservations.length === 0 && (
          <EmptyState
            icon={CalendarCheck}
            title="No reservations for this filter"
            hint="Try another date or clear the search — or create a new booking."
          />
        )}
      </div>

      <ReservationFormModal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        initial={editing}
        defaultDate={date}
        tables={tables}
        onSaved={load}
      />

      <ConfirmDialog
        open={!!confirm}
        onClose={() => setConfirm(null)}
        title={confirm?.action === 'delete' ? 'Delete reservation?' : 'Cancel reservation?'}
        message={
          confirm
            ? `${
                confirm.action === 'delete' ? 'This permanently removes' : 'This will cancel'
              } the booking for ${confirm.reservation.guest_name}${
                confirm.reservation.table_number
                  ? ` (${confirm.reservation.table_number})`
                  : ''
              }. The table will be released automatically.`
            : ''
        }
        confirmLabel={confirm?.action === 'delete' ? 'Delete reservation' : 'Cancel booking'}
        onConfirm={() => runAction(confirm.reservation, confirm.action)}
        loading={busy}
      />
    </div>
  );
}
