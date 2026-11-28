import { db, save, nextId } from './db.js';

export const round2 = (n) => Math.round((Number(n) + Number.EPSILON) * 100) / 100;

const pad = (n) => String(n).padStart(2, '0');

/** Local datetime string: YYYY-MM-DD HH:mm:ss */
export function nowStr() {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(
    d.getMinutes()
  )}:${pad(d.getSeconds())}`;
}

export function todayStr() {
  return nowStr().slice(0, 10);
}

export function dateOffsetStr(offset) {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function tableNumber(id) {
  const table = db().tables.find((t) => t.id === id);
  return table ? table.table_number : null;
}

export function logActivity(userId, action, details) {
  const data = db();
  const user = data.users.find((u) => u.id === userId);
  data.activity.unshift({
    id: nextId('activity'),
    user_id: userId || null,
    user_name: user ? user.name : 'System',
    action,
    details,
    created_at: nowStr(),
  });
  if (data.activity.length > 300) data.activity.length = 300;
  save();
}

/** Recompute a table's status from live orders + reservations. */
export function refreshTableStatus(tableId) {
  if (!tableId) return;
  const data = db();
  const table = data.tables.find((t) => t.id === tableId);
  if (!table) return;

  const hasActiveOrder = data.orders.some(
    (o) => o.table_id === tableId && ['open', 'preparing', 'served'].includes(o.status)
  );
  if (hasActiveOrder) {
    table.status = 'occupied';
    save();
    return;
  }

  const hasSeatedGuest = data.reservations.some(
    (r) => r.table_id === tableId && r.status === 'seated'
  );
  if (hasSeatedGuest) {
    table.status = 'occupied';
    save();
    return;
  }

  const reservedToday = data.reservations.some(
    (r) =>
      r.table_id === tableId &&
      r.reservation_date === todayStr() &&
      r.status === 'confirmed'
  );
  table.status = reservedToday ? 'reserved' : 'available';
  save();
}

const toMinutes = (time) => {
  const [h, m] = String(time || '00:00').split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
};

/** Two reservations conflict when on the same table, same day, within 2 hours. */
export function hasReservationConflict(tableId, date, time, excludeId = null) {
  return db().reservations.some(
    (r) =>
      r.table_id === tableId &&
      r.reservation_date === date &&
      ['confirmed', 'seated'].includes(r.status) &&
      r.id !== excludeId &&
      Math.abs(toMinutes(r.reservation_time) - toMinutes(time)) < 120
  );
}

/** Pick the smallest table that fits the party and is free for the slot. */
export function findBestTable(partySize, date, time, excludeId = null) {
  return (
    db()
      .tables.filter(
        (t) => t.capacity >= partySize && !hasReservationConflict(t.id, date, time, excludeId)
      )
      .sort((a, b) => a.capacity - b.capacity || a.id - b.id)[0] || null
  );
}

/** Find a customer by phone or create one. */
export function upsertCustomer({ name, phone, email }) {
  const data = db();
  let customer = data.customers.find((c) => c.phone === phone);
  if (customer) {
    if (name) customer.name = name;
    if (email) customer.email = email;
  } else {
    customer = {
      id: nextId('customers'),
      name,
      phone,
      email: email || '',
      loyalty_points: 0,
      total_visits: 0,
      total_spent: 0,
      notes: '',
      created_at: nowStr(),
    };
    data.customers.push(customer);
  }
  save();
  return customer;
}

/** Recalculate order money fields from its items. */
export function recalcOrder(order) {
  const settings = db().settings;
  const taxRate = Number(settings.tax_rate || 5);
  const subtotal = order.items.reduce((sum, item) => sum + item.quantity * item.unit_price, 0);

  order.subtotal = round2(subtotal);
  order.tax_rate = taxRate;
  order.tax_amount = round2((subtotal * taxRate) / 100);
  order.discount = round2(order.discount || 0);
  order.total = round2(order.subtotal + order.tax_amount - order.discount);
  return order;
}

export function nextOrderNumber() {
  let max = 1000;
  for (const order of db().orders) {
    const numeric = parseInt(String(order.order_number || '').replace(/\D/g, ''), 10);
    if (!Number.isNaN(numeric) && numeric > max) max = numeric;
  }
  return `LZ-${max + 1}`;
}

export function decorateOrder(order) {
  const data = db();
  const waiter = data.users.find((u) => u.id === order.waiter_id);
  return {
    ...order,
    table_number: tableNumber(order.table_id),
    waiter_name: waiter ? waiter.name : null,
  };
}

export function isValidDate(date) {
  return /^\d{4}-\d{2}-\d{2}$/.test(String(date || ''));
}

export function isValidTime(time) {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(String(time || ''));
}
