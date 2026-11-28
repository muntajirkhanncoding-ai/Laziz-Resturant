import { Router } from 'express';
import { db, save } from '../db.js';
import { requireAuth } from '../auth.js';
import { logActivity, todayStr } from '../helpers.js';

const router = Router();

router.get('/', requireAuth(), (req, res) => {
  const data = db();
  const today = todayStr();

  const tables = data.tables.map((table) => {
    const zone = data.zones.find((z) => z.id === table.zone_id);
    const reservation = data.reservations.find(
      (r) =>
        r.table_id === table.id &&
        r.reservation_date === today &&
        ['confirmed', 'seated'].includes(r.status)
    );
    const order = data.orders.find(
      (o) => o.table_id === table.id && ['open', 'preparing', 'served'].includes(o.status)
    );
    return {
      ...table,
      zone_name: zone ? zone.name : '',
      zone_emoji: zone ? zone.emoji : '🍽️',
      guest_name: reservation ? reservation.guest_name : order ? order.guest_name : null,
      reservation_id: reservation ? reservation.id : null,
      order_id: order ? order.id : null,
    };
  });

  res.json({
    zones: [...data.zones].sort((a, b) => a.sort_order - b.sort_order),
    tables,
  });
});

router.put('/:id/status', requireAuth(), (req, res) => {
  const allowed = ['available', 'occupied', 'reserved', 'cleaning'];
  const { status } = req.body || {};
  if (!allowed.includes(status)) {
    return res.status(422).json({ error: `Status must be one of: ${allowed.join(', ')}` });
  }

  const table = db().tables.find((t) => t.id === Number(req.params.id));
  if (!table) return res.status(404).json({ error: 'Table not found' });

  table.status = status;
  save();
  logActivity(req.user.id, 'table', `Marked ${table.table_number} as ${status}`);

  res.json({ table });
});

export default router;
