import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Banknote, CalendarCheck, ReceiptText, Table2 } from 'lucide-react';
import api from '../api/client';
import StatCard from '../components/ui/StatCard';
import Badge from '../components/ui/Badge';
import Spinner from '../components/ui/Spinner';
import EmptyState from '../components/ui/EmptyState';
import { currency, fmtTime } from '../lib/format';

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = () => {
    api
      .get('/dashboard/summary')
      .then(setData)
      .catch((error) => toast.error(error.message))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  if (loading) return <Spinner label="Loading today's service…" />;
  if (!data) return null;

  const pieData = [
    { name: 'Available', value: data.tables.available, color: '#10b981' },
    { name: 'Occupied', value: data.tables.occupied, color: '#f43f5e' },
    { name: 'Reserved', value: data.tables.reserved, color: '#f59e0b' },
    { name: 'Cleaning', value: data.tables.cleaning, color: '#0ea5e9' },
  ].filter((entry) => entry.value > 0);

  const seatGuest = async (id) => {
    try {
      await api.post(`/reservations/${id}/seat`);
      toast.success('Guest seated');
      load();
    } catch (error) {
      toast.error(error.message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          icon={Banknote}
          label="Today's Revenue"
          value={currency(data.today.revenue)}
          sub={`${data.today.orders} completed orders`}
          tone="emerald"
        />
        <StatCard
          icon={ReceiptText}
          label="Active Orders"
          value={data.today.active_orders}
          sub="open · preparing · served"
          tone="amber"
        />
        <StatCard
          icon={CalendarCheck}
          label="Reservations Today"
          value={data.today.reservations}
          sub={`${data.today.covers} guests expected`}
          tone="violet"
        />
        <StatCard
          icon={Table2}
          label="Tables Available"
          value={`${data.tables.available}/${data.tables.total}`}
          sub="ready to seat right now"
          tone="sky"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="card p-5 lg:col-span-2">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-lg font-semibold text-ink">Revenue · last 7 days</h2>
              <p className="text-xs text-stone-400">Completed orders, tax included</p>
            </div>
            <Link to="/reports" className="text-xs font-semibold text-emerald-700 hover:underline">
              Full reports →
            </Link>
          </div>
          <div className="mt-4">
            <ResponsiveContainer width="100%" height={250}>
              <AreaChart data={data.sales} margin={{ top: 10, right: 8, left: -18, bottom: 0 }}>
                <defs>
                  <linearGradient id="revenueFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#047857" stopOpacity={0.25} />
                    <stop offset="100%" stopColor="#047857" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e4" vertical={false} />
                <XAxis
                  dataKey="date"
                  tickFormatter={(value) =>
                    new Date(`${value}T00:00:00`).toLocaleDateString('en-IN', { weekday: 'short' })
                  }
                  tick={{ fontSize: 11, fill: '#a8a29e' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: '#a8a29e' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  formatter={(value) => currency(value)}
                  labelFormatter={(value) =>
                    new Date(`${value}T00:00:00`).toLocaleDateString('en-IN', {
                      day: 'numeric',
                      month: 'short',
                    })
                  }
                />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  stroke="#047857"
                  strokeWidth={2.5}
                  fill="url(#revenueFill)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card p-5">
          <h2 className="font-display text-lg font-semibold text-ink">Table occupancy</h2>
          <p className="text-xs text-stone-400">Live status across all zones</p>
          <div className="relative mt-2 h-52">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieData}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={58}
                  outerRadius={80}
                  paddingAngle={3}
                  strokeWidth={0}
                >
                  {pieData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip formatter={(value) => `${value} tables`} />
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <p className="font-display text-3xl font-semibold text-ink">{data.tables.available}</p>
              <p className="text-[11px] font-medium uppercase tracking-wide text-stone-400">
                free now
              </p>
            </div>
          </div>
          <div className="mt-2 grid grid-cols-2 gap-2">
            {pieData.map((entry) => (
              <div key={entry.name} className="flex items-center gap-2 text-xs text-stone-500">
                <span className="h-2 w-2 rounded-full" style={{ background: entry.color }} />
                {entry.name}
                <span className="ml-auto font-semibold text-stone-700">{entry.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="card p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold text-ink">Upcoming reservations</h2>
            <Link
              to="/reservations"
              className="text-xs font-semibold text-emerald-700 hover:underline"
            >
              View all →
            </Link>
          </div>
          <div className="mt-2 divide-y divide-stone-100">
            {data.upcoming.map((reservation) => (
              <div key={reservation.id} className="flex items-center gap-3 py-3">
                <div className="w-16 shrink-0">
                  <p className="text-xs font-bold text-emerald-700">
                    {fmtTime(reservation.reservation_time)}
                  </p>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-ink">
                    {reservation.guest_name}
                  </p>
                  <p className="text-xs text-stone-400">
                    {reservation.party_size} guests · {reservation.table_number || 'TBD'}
                  </p>
                </div>
                <button
                  onClick={() => seatGuest(reservation.id)}
                  className="btn-secondary btn-sm"
                >
                  Seat
                </button>
              </div>
            ))}
            {data.upcoming.length === 0 && (
              <EmptyState
                icon={CalendarCheck}
                title="No more confirmed bookings today"
                hint="New reservations will appear here automatically."
              />
            )}
          </div>
        </div>

        <div className="card p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold text-ink">Recent orders</h2>
            <Link to="/orders" className="text-xs font-semibold text-emerald-700 hover:underline">
              Open POS →
            </Link>
          </div>
          <div className="mt-2 divide-y divide-stone-100">
            {data.recent_orders.map((order) => (
              <div key={order.id} className="flex items-center gap-3 py-3">
                <div className="min-w-0 flex-1">
                  <p className="font-mono text-xs font-bold text-ink">{order.order_number}</p>
                  <p className="text-xs text-stone-400">
                    {order.table_number || 'Takeaway'} · {order.guest_name}
                  </p>
                </div>
                <Badge status={order.status} />
                <span className="w-20 text-right text-sm font-semibold text-ink">
                  {currency(order.total)}
                </span>
              </div>
            ))}
            {data.recent_orders.length === 0 && (
              <EmptyState
                icon={ReceiptText}
                title="No orders yet"
                hint="Create the first order from the POS screen."
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
