import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Banknote, CalendarCheck, ReceiptText, TrendingUp } from 'lucide-react';
import api from '../api/client';
import Badge from '../components/ui/Badge';
import StatCard from '../components/ui/StatCard';
import Spinner from '../components/ui/Spinner';
import { currency, dateOffsetStr, fmtDate, fmtTime, todayStr } from '../lib/format';

const methodLabels = { cash: 'Cash', card: 'Card', upi: 'UPI' };

export default function Reports() {
  const [from, setFrom] = useState(dateOffsetStr(-29));
  const [to, setTo] = useState(todayStr());
  const [sales, setSales] = useState(null);
  const [popular, setPopular] = useState([]);
  const [reservationStats, setReservationStats] = useState(null);
  const [activity, setActivity] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([
      api.get('/reports/sales', { params: { from, to } }),
      api.get('/reports/popular', { params: { from, to } }),
      api.get('/reports/reservations', { params: { from, to } }),
      api.get('/dashboard/activity', { params: { limit: 10 } }),
    ])
      .then(([salesRes, popularRes, reservationRes, activityRes]) => {
        if (!active) return;
        setSales(salesRes);
        setPopular(popularRes.items);
        setReservationStats(reservationRes);
        setActivity(activityRes.activity);
      })
      .catch((error) => toast.error(error.message))
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [from, to]);

  if (loading && !sales) return <Spinner label="Crunching the numbers…" />;
  if (!sales || !reservationStats) return null;

  const maxQty = Math.max(...popular.map((item) => item.qty), 1);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end gap-3">
        <div>
          <label className="label">From</label>
          <input
            type="date"
            className="input w-auto"
            value={from}
            max={to}
            onChange={(event) => setFrom(event.target.value)}
          />
        </div>
        <div>
          <label className="label">To</label>
          <input
            type="date"
            className="input w-auto"
            value={to}
            min={from}
            onChange={(event) => setTo(event.target.value)}
          />
        </div>
        <p className="pb-3 text-xs text-stone-400">
          Showing {fmtDate(from)} → {fmtDate(to)}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          icon={Banknote}
          label="Revenue"
          value={currency(sales.totals.revenue)}
          sub={`${sales.totals.orders} completed orders`}
        />
        <StatCard
          icon={ReceiptText}
          label="Orders"
          value={sales.totals.orders}
          sub="paid & closed"
          tone="amber"
        />
        <StatCard
          icon={TrendingUp}
          label="Average order"
          value={currency(sales.totals.avg_order)}
          sub="per completed order"
          tone="violet"
        />
        <StatCard
          icon={CalendarCheck}
          label="Reservations"
          value={reservationStats.total}
          sub="in selected range"
          tone="sky"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="card p-5 lg:col-span-2">
          <h2 className="font-display text-lg font-semibold text-ink">Revenue by day</h2>
          <p className="text-xs text-stone-400">Completed orders in the selected range</p>
          <div className="mt-4">
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={sales.days} margin={{ top: 10, right: 8, left: -14, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e4" vertical={false} />
                <XAxis
                  dataKey="date"
                  tickFormatter={(value) =>
                    new Date(`${value}T00:00:00`).toLocaleDateString('en-IN', {
                      day: 'numeric',
                      month: 'short',
                    })
                  }
                  tick={{ fontSize: 10, fill: '#a8a29e' }}
                  axisLine={false}
                  tickLine={false}
                  interval="preserveStartEnd"
                />
                <YAxis tick={{ fontSize: 10, fill: '#a8a29e' }} axisLine={false} tickLine={false} />
                <Tooltip
                  formatter={(value) => currency(value)}
                  labelFormatter={(value) =>
                    new Date(`${value}T00:00:00`).toLocaleDateString('en-IN', {
                      day: 'numeric',
                      month: 'short',
                    })
                  }
                />
                <Bar dataKey="revenue" fill="#047857" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="space-y-4">
          <div className="card p-5">
            <h2 className="font-display text-lg font-semibold text-ink">Payment mix</h2>
            <div className="mt-3 space-y-2.5">
              {sales.payments.map((payment) => (
                <div key={payment.method} className="flex items-center justify-between text-sm">
                  <span className="text-stone-600">{methodLabels[payment.method]}</span>
                  <div className="text-right">
                    <p className="font-semibold text-ink">{currency(payment.total)}</p>
                    <p className="text-[11px] text-stone-400">{payment.count} orders</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="card p-5">
            <h2 className="font-display text-lg font-semibold text-ink">Reservations</h2>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {reservationStats.by_status.length === 0 && (
                <p className="text-xs text-stone-400">No reservations in this range.</p>
              )}
              {reservationStats.by_status.map((row) => (
                <span key={row.status} className="flex items-center gap-1.5">
                  <Badge status={row.status} />
                  <span className="text-xs font-bold text-stone-600">{row.count}</span>
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="card p-5">
          <h2 className="font-display text-lg font-semibold text-ink">Most ordered dishes</h2>
          <p className="text-xs text-stone-400">Top 10 by quantity sold</p>
          <div className="mt-4 space-y-3">
            {popular.map((item, index) => (
              <div key={item.item_name}>
                <div className="flex items-center justify-between text-sm">
                  <span className="truncate text-stone-600">
                    <span className="mr-1.5 text-xs font-bold text-stone-400">{index + 1}.</span>
                    {item.item_name}
                  </span>
                  <span className="ml-3 shrink-0 text-xs font-semibold text-stone-500">
                    {item.qty} sold · {currency(item.revenue)}
                  </span>
                </div>
                <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-stone-100">
                  <div
                    className="h-full rounded-full bg-emerald-600"
                    style={{ width: `${(item.qty / maxQty) * 100}%` }}
                  />
                </div>
              </div>
            ))}
            {popular.length === 0 && (
              <p className="py-6 text-center text-xs text-stone-400">
                No completed orders in this range.
              </p>
            )}
          </div>
        </div>

        <div className="card p-5">
          <h2 className="font-display text-lg font-semibold text-ink">Recent activity</h2>
          <p className="text-xs text-stone-400">Latest actions across the restaurant</p>
          <div className="mt-3 divide-y divide-stone-100">
            {activity.map((entry) => (
              <div key={entry.id} className="flex items-start gap-3 py-2.5">
                <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm text-stone-700">{entry.details}</p>
                  <p className="text-[11px] text-stone-400">
                    {entry.user_name} · {fmtDate(entry.created_at.slice(0, 10))} at{' '}
                    {fmtTime(entry.created_at.slice(11, 16))}
                  </p>
                </div>
              </div>
            ))}
            {activity.length === 0 && (
              <p className="py-6 text-center text-xs text-stone-400">No activity yet.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
