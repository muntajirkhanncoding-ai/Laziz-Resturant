import { Router } from 'express';
import { db, save, nextId } from '../db.js';
import { requireAuth } from '../auth.js';
import {
  findBestTable,
  hasReservationConflict,
  isValidDate,
  isValidTime,
  logActivity,
  nowStr,
  refreshTableStatus,
  tableNumber,
  todayStr,
  upsertCustomer,
} from '../helpers.js';

const router = Router();

const decorate = (reservation) => ({
  ...reservation,
  table_number: tableNumber(reservation.table_id),
});

function validateBody(body) {
  if (!body.guest_name || !String(body.guest_name).trim()) return 'Guest name is required';
  const digits = String(body.phone || '').replace(/\D/g, '');
  if (digits.length < 10) return 'A valid 10-digit phone number is required';
  if (!isValidDate(body.reservation_date)) return 'A valid reservation date is required';
  if (!isValidTime(body.reservation_time)) return 'A valid reservation time is required (HH:mm)';
  const party = Number(body.party_size);
  if (!party || party < 1 || party > 20) return 'Party size must be between 1 and 20';
  return null;
}

router.get('/', requireAuth(), (req, res) => {
  const data = db();
  const date = req.query.date || todayStr();
  const status = req.query.status || '';
  const search = String(req.query.search || '').toLowerCase().trim();

  let list = data.reservations.filter((r) => r.reservation_date === date);

  const counts = { all: list.length, confirmed: 0, seated: 0, completed: 0, cancelled: 0, no_show: 0 };
  list.forEach((r) => {
    counts[r.status] = (counts[r.status] || 0) + 1;
  });

  if (status) list = list.filter((r) => r.status === status);
  if (search) {
    list = list.filter((r) =>
      [r.guest_name, r.phone, r.email, tableNumber(r.table_id)]
        .join(' ')
        .toLowerCase()
        .includes(search)
    );
  }

  list = list
    .sort((a, b) => a.reservation_time.localeCompare(b.reservation_time))
    .map(decorate);

  res.json({ reservations: list, counts, date });
});

router.post('/', requireAuth(), (req, res) => {
  const body = req.body || {};
  const error = validateBody(body);
  if (error) return res.status(422).json({ error });

  const data = db();
  const partySize = Number(body.party_size);
  let table = null;

  if (body.table_id) {
    table = data.tables.find((t) => t.id === Number(body.table_id));
    if (!table) return res.status(404).json({ error: 'Table not found' });
    if (table.capacity < partySize) {
      return res.status(422).json({
        error: `${table.table_number} only seats ${table.capacity} guests — pick a bigger table or use auto-assign`,
      });
    }
    if (hasReservationConflict(table.id, body.reservation_date, body.reservation_time)) {
      return res.status(409).json({
        error: `${table.table_number} already has a booking within 2 hours of that time`,
      });
    }
  } else {
    table = findBestTable(partySize, body.reservation_date, body.reservation_time);
    if (!table) {
      return res.status(409).json({
        error: 'No table available for that party size and time — try another slot',
      });
    }
  }

  const customer = upsertCustomer({
    name: body.guest_name.trim(),
    phone: String(body.phone).trim(),
    email: body.email,
  });

  const reservation = {
    id: nextId('reservations'),
    customer_id: customer.id,
    guest_name: body.guest_name.trim(),
    phone: String(body.phone).trim(),
    email: body.email || '',
    reservation_date: body.reservation_date,
    reservation_time: body.reservation_time,
    party_size: partySize,
    table_id: table.id,
    status: 'confirmed',
    special_requests: body.special_requests || '',
    created_by: req.user.id,
    created_at: nowStr(),
    updated_at: nowStr(),
  };
  data.reservations.push(reservation);

  if (reservation.reservation_date === todayStr()) {
    table.status = 'reserved';
  }
  save();

  logActivity(
    req.user.id,
    'reservation',
    `Confirmed reservation for ${reservation.guest_name} (${table.table_number}, ${reservation.reservation_time})`
  );

  res.status(201).json({ reservation: decorate(reservation) });
});

router.put('/:id', requireAuth(), (req, res) => {
  const data = db();
  const reservation = data.reservations.find((r) => r.id === Number(req.params.id));
  if (!reservation) return res.status(404).json({ error: 'Reservation not found' });
  if (['completed', 'cancelled'].includes(reservation.status)) {
    return res.status(409).json({ error: 'Completed or cancelled reservations cannot be edited' });
  }

  const merged = { ...reservation, ...req.body };
  const error = validateBody(merged);
  if (error) return res.status(422).json({ error });

  const partySize = Number(merged.party_size);
  let table;

  if (merged.table_id) {
    table = data.tables.find((t) => t.id === Number(merged.table_id));
    if (!table) return res.status(404).json({ error: 'Table not found' });
    if (table.capacity < partySize) {
      return res.status(422).json({
        error: `${table.table_number} only seats ${table.capacity} guests — pick a bigger table or use auto-assign`,
      });
    }
    if (
      hasReservationConflict(
        table.id,
        merged.reservation_date,
        merged.reservation_time,
        reservation.id
      )
    ) {
      return res.status(409).json({
        error: `${table.table_number} already has a booking within 2 hours of that time`,
      });
    }
  } else {
    table = findBestTable(
      partySize,
      merged.reservation_date,
      merged.reservation_time,
      reservation.id
    );
    if (!table) {
      return res.status(409).json({
        error: 'No table available for that party size and time — try another slot',
      });
    }
  }

  const oldTableId = reservation.table_id;

  reservation.guest_name = String(merged.guest_name).trim();
  reservation.phone = String(merged.phone).trim();
  reservation.email = merged.email || '';
  reservation.reservation_date = merged.reservation_date;
  reservation.reservation_time = merged.reservation_time;
  reservation.party_size = partySize;
  reservation.table_id = table.id;
  reservation.special_requests = merged.special_requests || '';
  reservation.updated_at = nowStr();

  const customer = upsertCustomer({
    name: reservation.guest_name,
    phone: reservation.phone,
    email: reservation.email,
  });
  reservation.customer_id = customer.id;

  save();
  refreshTableStatus(oldTableId);
  refreshTableStatus(reservation.table_id);

  logActivity(
    req.user.id,
    'reservation',
    `Updated reservation for ${reservation.guest_name} (${table.table_number}, ${reservation.reservation_time})`
  );

  res.json({ reservation: decorate(reservation) });
});

router.post('/:id/seat', requireAuth(), (req, res) => {
  const data = db();
  const reservation = data.reservations.find((r) => r.id === Number(req.params.id));
  if (!reservation) return res.status(404).json({ error: 'Reservation not found' });
  if (reservation.status !== 'confirmed') {
    return res.status(409).json({ error: 'Only confirmed reservations can be seated' });
  }

  reservation.status = 'seated';
  reservation.updated_at = nowStr();
  save();
  refreshTableStatus(reservation.table_id);

  logActivity(
    req.user.id,
    'reservation',
    `Seated ${reservation.guest_name} at ${tableNumber(reservation.table_id) || 'their table'}`
  );

  res.json({ reservation: decorate(reservation) });
});

router.post('/:id/complete', requireAuth(), (req, res) => {
  const data = db();
  const reservation = data.reservations.find((r) => r.id === Number(req.params.id));
  if (!reservation) return res.status(404).json({ error: 'Reservation not found' });
  if (!['confirmed', 'seated'].includes(reservation.status)) {
    return res.status(409).json({ error: 'Only active reservations can be completed' });
  }

  reservation.status = 'completed';
  reservation.updated_at = nowStr();

  if (reservation.customer_id) {
    const customer = data.customers.find((c) => c.id === reservation.customer_id);
    if (customer) customer.total_visits += 1;
  }

  save();
  refreshTableStatus(reservation.table_id);

  logActivity(req.user.id, 'reservation', `Completed reservation for ${reservation.guest_name}`);

  res.json({ reservation: decorate(reservation) });
});

router.post('/:id/cancel', requireAuth(), (req, res) => {
  const data = db();
  const reservation = data.reservations.find((r) => r.id === Number(req.params.id));
  if (!reservation) return res.status(404).json({ error: 'Reservation not found' });
  if (!['confirmed', 'seated'].includes(reservation.status)) {
    return res.status(409).json({ error: 'Only active reservations can be cancelled' });
  }

  reservation.status = 'cancelled';
  reservation.updated_at = nowStr();
  save();
  refreshTableStatus(reservation.table_id);

  logActivity(req.user.id, 'reservation', `Cancelled reservation for ${reservation.guest_name}`);

  res.json({ reservation: decorate(reservation) });
});

router.delete('/:id', requireAuth(['admin', 'manager']), (req, res) => {
  const data = db();
  const index = data.reservations.findIndex((r) => r.id === Number(req.params.id));
  if (index === -1) return res.status(404).json({ error: 'Reservation not found' });

  const [removed] = data.reservations.splice(index, 1);
  save();
  refreshTableStatus(removed.table_id);

  logActivity(req.user.id, 'reservation', `Deleted reservation for ${removed.guest_name}`);

  res.json({ ok: true });
});

export default router;
