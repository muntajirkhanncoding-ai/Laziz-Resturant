import { Router } from 'express';
import { db } from '../db.js';
import { requireAuth } from '../auth.js';
import { dateOffsetStr, round2, todayStr } from '../helpers.js';

const router = Router();
const allowed = requireAuth(['admin', 'manager']);

function eachDate(from, to) {
  const dates = [];
  const cursor = new Date(`${from}T00:00:00`);
  const end = new Date(`${to}T00:00:00`);
  while (cursor <= end && dates.length < 366) {
    const y = cursor.getFullYear();
    const m = String(cursor.getMonth() + 1).padStart(2, '0');
    const d = String(cursor.getDate()).padStart(2, '0');
    dates.push(`${y}-${m}-${d}`);
    cursor.setDate(cursor.getDate() + 1);
  }
  return dates;
}

function range(req) {
  const from = req.query.from || dateOffsetStr(-29);
  const to = req.query.to || todayStr();
  return { from, to };
}

function completedInRange(from, to) {
  return db().orders.filter(
    (o) =>
      o.status === 'completed' &&
      o.closed_at &&
      o.closed_at.slice(0, 10) >= from &&
      o.closed_at.slice(0, 10) <= to
  );
}

router.get('/sales', allowed, (req, res) => {
  const { from, to } = range(req);
  const completed = completedInRange(from, to);

  const days = eachDate(from, to).map((date) => {
    const dayOrders = completed.filter((o) => o.closed_at.startsWith(date));
    return {
      date,
      orders: dayOrders.length,
      revenue: round2(dayOrders.reduce((sum, o) => sum + o.total, 0)),
    };
  });

  const revenue = round2(completed.reduce((sum, o) => sum + o.total, 0));
  const payments = ['cash', 'card', 'upi'].map((method) => {
    const rows = completed.filter((o) => o.payment_method === method);
    return {
      method,
      count: rows.length,
      total: round2(rows.reduce((sum, o) => sum + o.total, 0)),
    };
  });

  res.json({
    from,
    to,
    days,
    payments,
    totals: {
      revenue,
      orders: completed.length,
      avg_order: completed.length ? round2(revenue / completed.length) : 0,
    },
  });
});

router.get('/popular', allowed, (req, res) => {
  const { from, to } = range(req);
  const completed = completedInRange(from, to);

  const map = new Map();
  for (const order of completed) {
    for (const item of order.items) {
      const entry = map.get(item.item_name) || { item_name: item.item_name, qty: 0, revenue: 0 };
      entry.qty += item.quantity;
      entry.revenue = round2(entry.revenue + item.quantity * item.unit_price);
      map.set(item.item_name, entry);
    }
  }

  const items = [...map.values()].sort((a, b) => b.qty - a.qty).slice(0, 10);
  res.json({ from, to, items });
});

router.get('/reservations', allowed, (req, res) => {
  const { from, to } = range(req);
  const list = db().reservations.filter(
    (r) => r.reservation_date >= from && r.reservation_date <= to
  );

  const byStatus = {};
  list.forEach((r) => {
    byStatus[r.status] = (byStatus[r.status] || 0) + 1;
  });

  const days = eachDate(from, to).map((date) => ({
    date,
    count: list.filter((r) => r.reservation_date === date).length,
  }));

  res.json({
    from,
    to,
    total: list.length,
    by_status: Object.entries(byStatus).map(([status, count]) => ({ status, count })),
    days,
  });
});

export default router;
