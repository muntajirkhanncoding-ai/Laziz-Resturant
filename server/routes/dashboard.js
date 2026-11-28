import { Router } from 'express';
import { db } from '../db.js';
import { requireAuth } from '../auth.js';
import { dateOffsetStr, round2, tableNumber, todayStr } from '../helpers.js';

const router = Router();

router.get('/summary', requireAuth(), (req, res) => {
  const data = db();
  const today = todayStr();

  const tables = { total: data.tables.length, available: 0, occupied: 0, reserved: 0, cleaning: 0 };
  data.tables.forEach((t) => {
    tables[t.status] = (tables[t.status] || 0) + 1;
  });

  const todaysCompleted = data.orders.filter(
    (o) => o.status === 'completed' && (o.closed_at || '').startsWith(today)
  );
  const revenue = round2(todaysCompleted.reduce((sum, o) => sum + o.total, 0));
  const activeOrders = data.orders.filter((o) =>
    ['open', 'preparing', 'served'].includes(o.status)
  ).length;

  const todaysReservations = data.reservations.filter(
    (r) => r.reservation_date === today && ['confirmed', 'seated'].includes(r.status)
  );
  const covers = todaysReservations.reduce((sum, r) => sum + r.party_size, 0);

  const sales = [];
  for (let i = 6; i >= 0; i--) {
    const day = dateOffsetStr(-i);
    const dayOrders = data.orders.filter(
      (o) => o.status === 'completed' && (o.closed_at || '').startsWith(day)
    );
    sales.push({
      date: day,
      revenue: round2(dayOrders.reduce((sum, o) => sum + o.total, 0)),
      orders: dayOrders.length,
    });
  }

  const upcoming = data.reservations
    .filter((r) => r.reservation_date === today && r.status === 'confirmed')
    .sort((a, b) => a.reservation_time.localeCompare(b.reservation_time))
    .slice(0, 6)
    .map((r) => ({ ...r, table_number: tableNumber(r.table_id) }));

  const recentOrders = [...data.orders]
    .sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''))
    .slice(0, 6)
    .map((o) => ({
      id: o.id,
      order_number: o.order_number,
      table_number: tableNumber(o.table_id),
      guest_name: o.guest_name,
      status: o.status,
      total: o.total,
      created_at: o.created_at,
    }));

  res.json({
    tables,
    today: {
      revenue,
      orders: todaysCompleted.length,
      active_orders: activeOrders,
      reservations: todaysReservations.length,
      covers,
    },
    sales,
    upcoming,
    recent_orders: recentOrders,
    activity: data.activity.slice(0, 6),
  });
});

router.get('/activity', requireAuth(), (req, res) => {
  const limit = Math.min(Number(req.query.limit) || 12, 50);
  res.json({ activity: db().activity.slice(0, limit) });
});

export default router;
