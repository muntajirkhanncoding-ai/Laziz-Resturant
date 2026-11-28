import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  Banknote,
  CreditCard,
  Plus,
  ReceiptText,
  RefreshCw,
  Smartphone,
  Trash2,
  UtensilsCrossed,
} from 'lucide-react';
import api from '../api/client';
import Badge from '../components/ui/Badge';
import EmptyState from '../components/ui/EmptyState';
import Field from '../components/ui/Field';
import Modal from '../components/ui/Modal';
import Spinner from '../components/ui/Spinner';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import MenuPicker from '../components/MenuPicker';
import { currency, todayStr } from '../lib/format';

const filters = [
  { key: 'active', label: 'Active' },
  { key: 'completed', label: 'Completed' },
  { key: 'all', label: 'All' },
];

const paymentMethods = [
  { key: 'cash', label: 'Cash', icon: Banknote },
  { key: 'card', label: 'Card', icon: CreditCard },
  { key: 'upi', label: 'UPI', icon: Smartphone },
];

const cartEntries = (cart) => Object.values(cart);
const cartCount = (cart) => cartEntries(cart).reduce((sum, entry) => sum + entry.qty, 0);
const cartTotal = (cart) =>
  cartEntries(cart).reduce((sum, entry) => sum + entry.qty * entry.item.price, 0);

export default function Orders() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [orders, setOrders] = useState([]);
  const [menu, setMenu] = useState([]);
  const [tables, setTables] = useState([]);
  const [filter, setFilter] = useState('active');
  const [date, setDate] = useState(todayStr());
  const [loading, setLoading] = useState(true);

  const [newOpen, setNewOpen] = useState(false);
  const [cart, setCart] = useState({});
  const [meta, setMeta] = useState({ table_id: '', guest_name: '', notes: '' });
  const [creating, setCreating] = useState(false);

  const [detail, setDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const [addOpen, setAddOpen] = useState(false);
  const [addCart, setAddCart] = useState({});

  const [checkout, setCheckout] = useState(null);
  const [checkoutForm, setCheckoutForm] = useState({ payment_method: 'cash', discount: 0 });
  const [paying, setPaying] = useState(false);

  const [confirmCancel, setConfirmCancel] = useState(null);
  const [cancelling, setCancelling] = useState(false);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    try {
      const params = { status: filter };
      if (date) params.date = date;
      const response = await api.get('/orders', { params });
      setOrders(response.orders);
    } catch (error) {
      toast.error(error.message);
    } finally {
      setLoading(false);
    }
  }, [filter, date]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  useEffect(() => {
    api.get('/menu').then((response) => setMenu(response.categories)).catch(() => {});
    api.get('/tables').then((response) => setTables(response.tables)).catch(() => {});
  }, []);

  const openDetail = useCallback(async (id) => {
    setDetailLoading(true);
    try {
      const response = await api.get(`/orders/${id}`);
      setDetail(response.order);
    } catch (error) {
      toast.error(error.message);
    } finally {
      setDetailLoading(false);
    }
  }, []);

  useEffect(() => {
    const openId = searchParams.get('open');
    if (!openId) return;
    openDetail(openId);
    const next = new URLSearchParams(searchParams);
    next.delete('open');
    setSearchParams(next, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const createOrder = async (event) => {
    event.preventDefault();
    if (cartEntries(cart).length === 0) return toast.error('Add at least one dish first');
    setCreating(true);
    try {
      await api.post('/orders', {
        table_id: meta.table_id ? Number(meta.table_id) : null,
        guest_name: meta.guest_name,
        notes: meta.notes,
        items: cartEntries(cart).map((entry) => ({
          menu_item_id: entry.item.id,
          quantity: entry.qty,
        })),
      });
      toast.success('Order created');
      setNewOpen(false);
      setCart({});
      setMeta({ table_id: '', guest_name: '', notes: '' });
      loadOrders();
      api.get('/tables').then((response) => setTables(response.tables)).catch(() => {});
    } catch (error) {
      toast.error(error.message);
    } finally {
      setCreating(false);
    }
  };

  const updateStatus = async (order, status) => {
    try {
      const response = await api.put(`/orders/${order.id}/status`, { status });
      setDetail(response.order);
      toast.success(`Order marked ${status}`);
      loadOrders();
    } catch (error) {
      toast.error(error.message);
    }
  };

  const removeItem = async (itemId) => {
    try {
      const response = await api.delete(`/orders/${detail.id}/items/${itemId}`);
      setDetail(response.order);
      loadOrders();
    } catch (error) {
      toast.error(error.message);
    }
  };

  const addItems = async () => {
    const items = cartEntries(addCart).map((entry) => ({
      menu_item_id: entry.item.id,
      quantity: entry.qty,
    }));
    if (items.length === 0) return toast.error('Choose at least one dish');
    try {
      const response = await api.post(`/orders/${detail.id}/items`, { items });
      setDetail(response.order);
      setAddOpen(false);
      setAddCart({});
      toast.success('Dishes added');
      loadOrders();
    } catch (error) {
      toast.error(error.message);
    }
  };

  const pay = async () => {
    setPaying(true);
    try {
      const response = await api.post(`/orders/${checkout.id}/checkout`, checkoutForm);
      toast.success(`Payment collected — ${currency(response.order.total)}`);
      setCheckout(null);
      setDetail(null);
      loadOrders();
    } catch (error) {
      toast.error(error.message);
    } finally {
      setPaying(false);
    }
  };

  const cancelOrder = async () => {
    setCancelling(true);
    try {
      await api.put(`/orders/${confirmCancel.id}/status`, { status: 'cancelled' });
      toast.success('Order cancelled');
      setConfirmCancel(null);
      setDetail(null);
      loadOrders();
    } catch (error) {
      toast.error(error.message);
    } finally {
      setCancelling(false);
    }
  };

  const checkoutTotal = checkout
    ? Math.max(
        0,
        checkout.subtotal +
          checkout.tax_amount -
          (Number(checkoutForm.discount) || 0)
      )
    : 0;

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          {filters.map((item) => (
            <button
              key={item.key}
              onClick={() => setFilter(item.key)}
              className={`rounded-full px-4 py-2 text-xs font-semibold transition ${
                filter === item.key
                  ? 'bg-ink text-white'
                  : 'bg-white text-stone-600 ring-1 ring-stone-200 hover:bg-stone-50'
              }`}
            >
              {item.label}
            </button>
          ))}
          <input
            type="date"
            className="input w-auto"
            value={date}
            onChange={(event) => setDate(event.target.value)}
          />
          <button onClick={loadOrders} className="btn-ghost btn-sm" title="Refresh">
            <RefreshCw size={14} />
          </button>
        </div>
        <button className="btn-primary" onClick={() => setNewOpen(true)}>
          <Plus size={16} /> New order
        </button>
      </div>

      {loading && orders.length === 0 ? (
        <Spinner label="Loading orders…" />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {orders.map((order) => (
            <button
              key={order.id}
              onClick={() => openDetail(order.id)}
              className="card p-5 text-left transition hover:-translate-y-0.5 hover:shadow-soft"
            >
              <div className="flex items-start justify-between">
                <div>
                  <p className="font-mono text-sm font-bold text-ink">{order.order_number}</p>
                  <p className="mt-1 text-xs text-stone-400">
                    {order.table_number || 'Takeaway'} · {order.guest_name}
                  </p>
                </div>
                <Badge status={order.status} />
              </div>
              <ul className="mt-3 space-y-1 text-xs text-stone-500">
                {order.items.slice(0, 3).map((item) => (
                  <li key={item.id} className="flex justify-between gap-2">
                    <span className="truncate">
                      {item.quantity} × {item.item_name}
                    </span>
                    <span className="shrink-0">{currency(item.quantity * item.unit_price)}</span>
                  </li>
                ))}
                {order.items.length > 3 && (
                  <li className="text-stone-400">+ {order.items.length - 3} more dishes</li>
                )}
              </ul>
              <div className="mt-4 flex items-center justify-between border-t border-stone-100 pt-3">
                <span className="text-xs text-stone-400">
                  {order.created_at.slice(11, 16)} · {order.waiter_name}
                </span>
                <span className="font-display text-lg font-semibold text-ink">
                  {currency(order.total)}
                </span>
              </div>
            </button>
          ))}
        </div>
      )}

      {!loading && orders.length === 0 && (
        <div className="card">
          <EmptyState
            icon={ReceiptText}
            title="No orders in this view"
            hint="Switch the filter or create a new order from the POS."
          />
        </div>
      )}

      {/* New order */}
      <Modal open={newOpen} onClose={() => setNewOpen(false)} title="New order" wide>
        <form onSubmit={createOrder} className="grid gap-6 lg:grid-cols-5">
          <div className="lg:col-span-3">
            <MenuPicker categories={menu} cart={cart} setCart={setCart} />
          </div>
          <div className="lg:col-span-2">
            <div className="space-y-3">
              <Field label="Table">
                <select
                  className="input"
                  value={meta.table_id}
                  onChange={(event) => setMeta((prev) => ({ ...prev, table_id: event.target.value }))}
                >
                  <option value="">Takeaway / no table</option>
                  {tables.map((table) => (
                    <option key={table.id} value={table.id}>
                      {table.table_number} · {table.zone_name} · {table.capacity} seats
                      {table.status === 'occupied' ? ' (occupied)' : ''}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Guest name">
                <input
                  className="input"
                  placeholder="Walk-in Guests"
                  value={meta.guest_name}
                  onChange={(event) => setMeta((prev) => ({ ...prev, guest_name: event.target.value }))}
                />
              </Field>
              <Field label="Kitchen notes">
                <textarea
                  className="input"
                  rows="2"
                  placeholder="Allergies, no onion, less spicy…"
                  value={meta.notes}
                  onChange={(event) => setMeta((prev) => ({ ...prev, notes: event.target.value }))}
                />
              </Field>

              <div className="rounded-xl bg-stone-50 p-3">
                <p className="text-xs font-semibold uppercase tracking-wide text-stone-400">
                  Order summary
                </p>
                {cartEntries(cart).length === 0 ? (
                  <p className="mt-2 text-xs text-stone-400">No dishes selected yet.</p>
                ) : (
                  <ul className="mt-2 max-h-40 space-y-1.5 overflow-y-auto text-xs text-stone-600">
                    {cartEntries(cart).map(({ item, qty }) => (
                      <li key={item.id} className="flex justify-between gap-2">
                        <span className="truncate">
                          {qty} × {item.name}
                        </span>
                        <span>{currency(qty * item.price)}</span>
                      </li>
                    ))}
                  </ul>
                )}
                <div className="mt-3 flex justify-between border-t border-stone-200 pt-2 text-sm">
                  <span className="font-semibold text-stone-600">{cartCount(cart)} items</span>
                  <span className="font-display font-semibold text-ink">
                    {currency(cartTotal(cart))}
                  </span>
                </div>
              </div>

              <button className="btn-primary w-full" disabled={creating}>
                {creating ? 'Creating…' : 'Create order'}
              </button>
            </div>
          </div>
        </form>
      </Modal>

      {/* Order detail */}
      <Modal
        open={!!detail}
        onClose={() => setDetail(null)}
        title={detail ? `Order ${detail.order_number}` : 'Order'}
        wide
      >
        {detailLoading && !detail && <Spinner />}
        {detail && (
          <div>
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-stone-50 px-4 py-3">
              <div className="text-sm text-stone-600">
                <p className="font-semibold text-ink">
                  {detail.table_number || 'Takeaway'} · {detail.guest_name}
                </p>
                <p className="mt-0.5 text-xs text-stone-400">
                  {detail.waiter_name} · {detail.created_at.slice(11, 16)}
                  {detail.payment_method ? ` · paid via ${detail.payment_method}` : ''}
                </p>
              </div>
              <Badge status={detail.status} />
            </div>

            {detail.notes && (
              <p className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2 text-xs text-amber-800">
                📝 {detail.notes}
              </p>
            )}

            <div className="mt-4 overflow-hidden rounded-xl border border-stone-200">
              <table className="w-full">
                <thead className="bg-stone-50">
                  <tr>
                    <th className="table-th">Dish</th>
                    <th className="table-th text-center">Qty</th>
                    <th className="table-th text-right">Rate</th>
                    <th className="table-th text-right">Amount</th>
                    {['open', 'preparing'].includes(detail.status) && (
                      <th className="table-th text-right" />
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {detail.items.map((item) => (
                    <tr key={item.id}>
                      <td className="table-td font-medium text-ink">{item.item_name}</td>
                      <td className="table-td text-center">{item.quantity}</td>
                      <td className="table-td text-right">{currency(item.unit_price)}</td>
                      <td className="table-td text-right font-semibold">
                        {currency(item.quantity * item.unit_price)}
                      </td>
                      {['open', 'preparing'].includes(detail.status) && (
                        <td className="table-td text-right">
                          <button
                            onClick={() => removeItem(item.id)}
                            className="rounded-lg p-1.5 text-stone-400 transition hover:bg-rose-50 hover:text-rose-600"
                            title="Remove dish"
                          >
                            <Trash2 size={14} />
                          </button>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="mt-4 ml-auto max-w-xs space-y-1.5 text-sm">
              <div className="flex justify-between text-stone-500">
                <span>Subtotal</span>
                <span>{currency(detail.subtotal)}</span>
              </div>
              <div className="flex justify-between text-stone-500">
                <span>Tax ({detail.tax_rate}%)</span>
                <span>{currency(detail.tax_amount)}</span>
              </div>
              {detail.discount > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Discount</span>
                  <span>−{currency(detail.discount)}</span>
                </div>
              )}
              <div className="flex justify-between border-t border-stone-200 pt-2 font-display text-lg font-semibold text-ink">
                <span>Total</span>
                <span>{currency(detail.total)}</span>
              </div>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-end gap-2">
              {detail.status === 'open' && (
                <button className="btn-primary" onClick={() => updateStatus(detail, 'preparing')}>
                  Start preparing
                </button>
              )}
              {detail.status === 'preparing' && (
                <button className="btn-primary" onClick={() => updateStatus(detail, 'served')}>
                  Mark served
                </button>
              )}
              {['open', 'preparing'].includes(detail.status) && (
                <button
                  className="btn-secondary"
                  onClick={() => {
                    setAddCart({});
                    setAddOpen(true);
                  }}
                >
                  <Plus size={15} /> Add dishes
                </button>
              )}
              {['open', 'preparing', 'served'].includes(detail.status) && (
                <>
                  <button
                    className="btn-gold"
                    onClick={() => {
                      setCheckoutForm({ payment_method: 'cash', discount: 0 });
                      setCheckout(detail);
                    }}
                  >
                    Checkout
                  </button>
                  <button className="btn-ghost" onClick={() => setConfirmCancel(detail)}>
                    Cancel order
                  </button>
                </>
              )}
            </div>
          </div>
        )}
      </Modal>

      {/* Add dishes */}
      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Add dishes" wide>
        <MenuPicker categories={menu} cart={addCart} setCart={setAddCart} />
        <div className="mt-5 flex items-center justify-between">
          <p className="text-sm text-stone-500">
            {cartCount(addCart)} items · {currency(cartTotal(addCart))}
          </p>
          <div className="flex gap-2">
            <button className="btn-secondary" onClick={() => setAddOpen(false)}>
              Close
            </button>
            <button className="btn-primary" onClick={addItems}>
              <UtensilsCrossed size={15} /> Add to order
            </button>
          </div>
        </div>
      </Modal>

      {/* Checkout */}
      <Modal open={!!checkout} onClose={() => setCheckout(null)} title="Checkout">
        {checkout && (
          <div className="space-y-4">
            <div className="rounded-xl bg-stone-50 px-4 py-3 text-sm">
              <p className="font-semibold text-ink">{checkout.order_number}</p>
              <p className="text-xs text-stone-400">
                {checkout.table_number || 'Takeaway'} · {checkout.guest_name}
              </p>
            </div>

            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between text-stone-500">
                <span>Subtotal</span>
                <span>{currency(checkout.subtotal)}</span>
              </div>
              <div className="flex justify-between text-stone-500">
                <span>Tax ({checkout.tax_rate}%)</span>
                <span>{currency(checkout.tax_amount)}</span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-stone-500">Discount</span>
                <input
                  type="number"
                  min="0"
                  className="input w-28 text-right"
                  value={checkoutForm.discount}
                  onChange={(event) =>
                    setCheckoutForm((prev) => ({ ...prev, discount: event.target.value }))
                  }
                />
              </div>
              <div className="flex justify-between border-t border-stone-200 pt-2 font-display text-lg font-semibold text-ink">
                <span>Total due</span>
                <span>{currency(checkoutTotal)}</span>
              </div>
            </div>

            <div>
              <p className="label">Payment method</p>
              <div className="grid grid-cols-3 gap-2">
                {paymentMethods.map(({ key, label, icon: Icon }) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setCheckoutForm((prev) => ({ ...prev, payment_method: key }))}
                    className={`flex flex-col items-center gap-1.5 rounded-xl border px-3 py-3 text-xs font-semibold transition ${
                      checkoutForm.payment_method === key
                        ? 'border-emerald-600 bg-emerald-50 text-emerald-800 ring-1 ring-emerald-600'
                        : 'border-stone-200 bg-white text-stone-600 hover:bg-stone-50'
                    }`}
                  >
                    <Icon size={18} />
                    {label}
                  </button>
                ))}
              </div>
              <p className="mt-2 text-[11px] text-stone-400">
                Payments are recorded for accounting only — no gateway is connected yet.
              </p>
            </div>

            <div className="flex justify-end gap-2">
              <button className="btn-secondary" onClick={() => setCheckout(null)}>
                Back
              </button>
              <button className="btn-primary" onClick={pay} disabled={paying}>
                {paying ? 'Collecting…' : `Collect ${currency(checkoutTotal)}`}
              </button>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={!!confirmCancel}
        onClose={() => setConfirmCancel(null)}
        title="Cancel order?"
        message={
          confirmCancel
            ? `Order ${confirmCancel.order_number} will be marked cancelled and its table released. This cannot be undone.`
            : ''
        }
        confirmLabel="Cancel order"
        onConfirm={cancelOrder}
        loading={cancelling}
      />
    </div>
  );
}
