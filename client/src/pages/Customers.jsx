import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Eye, Plus, Search, Users } from 'lucide-react';
import api from '../api/client';
import Badge from '../components/ui/Badge';
import EmptyState from '../components/ui/EmptyState';
import Field from '../components/ui/Field';
import Modal from '../components/ui/Modal';
import Spinner from '../components/ui/Spinner';
import { currency, fmtDate, fmtTime } from '../lib/format';

export default function Customers() {
  const [customers, setCustomers] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const [addOpen, setAddOpen] = useState(false);
  const [addForm, setAddForm] = useState({ name: '', phone: '', email: '', notes: '' });
  const [adding, setAdding] = useState(false);

  const [detail, setDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [editForm, setEditForm] = useState({ name: '', email: '', notes: '' });
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const response = await api.get('/customers', {
        params: search.trim() ? { search: search.trim() } : {},
      });
      setCustomers(response.customers);
    } catch (error) {
      toast.error(error.message);
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    const timer = setTimeout(load, 250);
    return () => clearTimeout(timer);
  }, [load]);

  const openDetail = async (id) => {
    setDetailLoading(true);
    setEditMode(false);
    try {
      const response = await api.get(`/customers/${id}`);
      setDetail(response);
      setEditForm({
        name: response.customer.name,
        email: response.customer.email || '',
        notes: response.customer.notes || '',
      });
    } catch (error) {
      toast.error(error.message);
    } finally {
      setDetailLoading(false);
    }
  };

  const addCustomer = async (event) => {
    event.preventDefault();
    setAdding(true);
    try {
      await api.post('/customers', addForm);
      toast.success('Customer added');
      setAddOpen(false);
      setAddForm({ name: '', phone: '', email: '', notes: '' });
      load();
    } catch (error) {
      toast.error(error.message);
    } finally {
      setAdding(false);
    }
  };

  const saveCustomer = async () => {
    setSaving(true);
    try {
      await api.put(`/customers/${detail.customer.id}`, editForm);
      toast.success('Customer updated');
      setEditMode(false);
      await openDetail(detail.customer.id);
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
        <div className="relative">
          <Search
            size={15}
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400"
          />
          <input
            className="input w-full pl-9 sm:w-80"
            placeholder="Search by name, phone or email…"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>
        <button className="btn-primary" onClick={() => setAddOpen(true)}>
          <Plus size={16} /> Add customer
        </button>
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[860px]">
            <thead>
              <tr className="border-b border-stone-100">
                <th className="table-th">Customer</th>
                <th className="table-th">Phone</th>
                <th className="table-th text-center">Visits</th>
                <th className="table-th text-center">Loyalty points</th>
                <th className="table-th text-right">Total spent</th>
                <th className="table-th text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-50">
              {customers.map((customer) => (
                <tr key={customer.id} className="hover:bg-stone-50/60">
                  <td className="table-td">
                    <p className="font-semibold text-ink">{customer.name}</p>
                    <p className="text-xs text-stone-400">{customer.email || 'No email'}</p>
                  </td>
                  <td className="table-td text-stone-700">{customer.phone}</td>
                  <td className="table-td text-center">
                    <span className="rounded-lg bg-stone-100 px-2 py-1 text-xs font-bold text-stone-700">
                      {customer.total_visits}
                    </span>
                  </td>
                  <td className="table-td text-center">
                    <span className="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-700">
                      ★ {customer.loyalty_points}
                    </span>
                  </td>
                  <td className="table-td text-right font-semibold text-ink">
                    {currency(customer.total_spent)}
                  </td>
                  <td className="table-td text-right">
                    <button
                      className="btn-secondary btn-sm"
                      onClick={() => openDetail(customer.id)}
                    >
                      <Eye size={13} /> View
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {loading && customers.length === 0 && <Spinner label="Loading customers…" />}
        {!loading && customers.length === 0 && (
          <EmptyState
            icon={Users}
            title="No customers found"
            hint="Guests are added automatically when they book, or add one manually."
          />
        )}
      </div>

      {/* Add customer */}
      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Add customer">
        <form onSubmit={addCustomer} className="space-y-4">
          <Field label="Full name">
            <input
              className="input"
              required
              value={addForm.name}
              onChange={(event) => setAddForm((prev) => ({ ...prev, name: event.target.value }))}
            />
          </Field>
          <Field label="Phone">
            <input
              className="input"
              required
              placeholder="10-digit mobile"
              value={addForm.phone}
              onChange={(event) => setAddForm((prev) => ({ ...prev, phone: event.target.value }))}
            />
          </Field>
          <Field label="Email (optional)">
            <input
              type="email"
              className="input"
              value={addForm.email}
              onChange={(event) => setAddForm((prev) => ({ ...prev, email: event.target.value }))}
            />
          </Field>
          <Field label="Notes">
            <textarea
              className="input"
              rows="2"
              placeholder="Preferences, allergies…"
              value={addForm.notes}
              onChange={(event) => setAddForm((prev) => ({ ...prev, notes: event.target.value }))}
            />
          </Field>
          <div className="flex justify-end gap-2">
            <button type="button" className="btn-secondary" onClick={() => setAddOpen(false)}>
              Cancel
            </button>
            <button className="btn-primary" disabled={adding}>
              {adding ? 'Saving…' : 'Add customer'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Customer detail */}
      <Modal
        open={!!detail || detailLoading}
        onClose={() => setDetail(null)}
        title={detail ? detail.customer.name : 'Customer'}
        wide
      >
        {detailLoading && !detail && <Spinner />}
        {detail && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                { label: 'Visits', value: detail.customer.total_visits },
                { label: 'Points', value: `★ ${detail.customer.loyalty_points}` },
                { label: 'Spent', value: currency(detail.customer.total_spent) },
                { label: 'Phone', value: detail.customer.phone },
              ].map((stat) => (
                <div key={stat.label} className="rounded-xl bg-stone-50 px-3 py-2.5">
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-stone-400">
                    {stat.label}
                  </p>
                  <p className="mt-0.5 truncate text-sm font-bold text-ink">{stat.value}</p>
                </div>
              ))}
            </div>

            <div className="rounded-xl border border-stone-200 p-4">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-wide text-stone-400">
                  Profile
                </p>
                {!editMode ? (
                  <button className="btn-secondary btn-sm" onClick={() => setEditMode(true)}>
                    Edit
                  </button>
                ) : (
                  <div className="flex gap-1.5">
                    <button
                      className="btn-secondary btn-sm"
                      onClick={() => setEditMode(false)}
                    >
                      Cancel
                    </button>
                    <button className="btn-primary btn-sm" onClick={saveCustomer} disabled={saving}>
                      {saving ? 'Saving…' : 'Save'}
                    </button>
                  </div>
                )}
              </div>
              {!editMode ? (
                <div className="mt-3 space-y-1 text-sm text-stone-600">
                  <p>
                    <span className="text-stone-400">Email:</span> {detail.customer.email || '—'}
                  </p>
                  <p>
                    <span className="text-stone-400">Notes:</span> {detail.customer.notes || '—'}
                  </p>
                  <p>
                    <span className="text-stone-400">Since:</span>{' '}
                    {fmtDate(detail.customer.created_at.slice(0, 10))}
                  </p>
                </div>
              ) : (
                <div className="mt-3 space-y-3">
                  <Field label="Name">
                    <input
                      className="input"
                      value={editForm.name}
                      onChange={(event) =>
                        setEditForm((prev) => ({ ...prev, name: event.target.value }))
                      }
                    />
                  </Field>
                  <Field label="Email">
                    <input
                      className="input"
                      value={editForm.email}
                      onChange={(event) =>
                        setEditForm((prev) => ({ ...prev, email: event.target.value }))
                      }
                    />
                  </Field>
                  <Field label="Notes">
                    <textarea
                      className="input"
                      rows="2"
                      value={editForm.notes}
                      onChange={(event) =>
                        setEditForm((prev) => ({ ...prev, notes: event.target.value }))
                      }
                    />
                  </Field>
                </div>
              )}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-stone-400">
                  Reservations
                </p>
                <div className="max-h-52 space-y-2 overflow-y-auto">
                  {detail.reservations.map((reservation) => (
                    <div
                      key={reservation.id}
                      className="rounded-xl border border-stone-100 px-3 py-2 text-xs"
                    >
                      <div className="flex items-center justify-between">
                        <p className="font-semibold text-stone-700">
                          {fmtDate(reservation.reservation_date)} ·{' '}
                          {fmtTime(reservation.reservation_time)}
                        </p>
                        <Badge status={reservation.status} />
                      </div>
                      <p className="mt-0.5 text-stone-400">
                        {reservation.party_size} guests · {reservation.table_number || 'TBD'}
                      </p>
                    </div>
                  ))}
                  {detail.reservations.length === 0 && (
                    <p className="text-xs text-stone-400">No reservations yet.</p>
                  )}
                </div>
              </div>

              <div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-stone-400">
                  Orders
                </p>
                <div className="max-h-52 space-y-2 overflow-y-auto">
                  {detail.orders.map((order) => (
                    <div
                      key={order.id}
                      className="flex items-center justify-between rounded-xl border border-stone-100 px-3 py-2 text-xs"
                    >
                      <div>
                        <p className="font-mono font-semibold text-stone-700">
                          {order.order_number}
                        </p>
                        <p className="text-stone-400">{fmtDate(order.created_at.slice(0, 10))}</p>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold text-ink">{currency(order.total)}</p>
                        <Badge status={order.status} />
                      </div>
                    </div>
                  ))}
                  {detail.orders.length === 0 && (
                    <p className="text-xs text-stone-400">No orders yet.</p>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
