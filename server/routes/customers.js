import { Router } from 'express';
import { db, save, nextId } from '../db.js';
import { requireAuth } from '../auth.js';
import { logActivity, nowStr, tableNumber } from '../helpers.js';

const router = Router();

router.get('/', requireAuth(), (req, res) => {
  const data = db();
  const search = String(req.query.search || '').toLowerCase().trim();

  let list = data.customers;
  if (search) {
    list = list.filter((c) =>
      `${c.name} ${c.phone} ${c.email}`.toLowerCase().includes(search)
    );
  }

  const decorated = list
    .map((customer) => ({
      ...customer,
      reservations_count: data.reservations.filter((r) => r.customer_id === customer.id).length,
      orders_count: data.orders.filter((o) => o.customer_id === customer.id).length,
    }))
    .sort((a, b) => b.total_spent - a.total_spent);

  res.json({ customers: decorated });
});

router.get('/:id', requireAuth(), (req, res) => {
  const data = db();
  const customer = data.customers.find((c) => c.id === Number(req.params.id));
  if (!customer) return res.status(404).json({ error: 'Customer not found' });

  const reservations = data.reservations
    .filter((r) => r.customer_id === customer.id)
    .sort((a, b) =>
      `${b.reservation_date} ${b.reservation_time}`.localeCompare(
        `${a.reservation_date} ${a.reservation_time}`
      )
    )
    .map((r) => ({ ...r, table_number: tableNumber(r.table_id) }));

  const orders = data.orders
    .filter((o) => o.customer_id === customer.id)
    .sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''))
    .map((o) => ({
      id: o.id,
      order_number: o.order_number,
      total: o.total,
      status: o.status,
      created_at: o.created_at,
    }));

  res.json({ customer, reservations, orders });
});

router.post('/', requireAuth(), (req, res) => {
  const { name, phone, email, notes } = req.body || {};
  if (!name || !String(name).trim()) {
    return res.status(422).json({ error: 'Customer name is required' });
  }
  const digits = String(phone || '').replace(/\D/g, '');
  if (digits.length < 10) {
    return res.status(422).json({ error: 'A valid 10-digit phone number is required' });
  }

  const data = db();
  if (data.customers.some((c) => c.phone === String(phone).trim())) {
    return res.status(409).json({ error: 'A customer with this phone number already exists' });
  }

  const customer = {
    id: nextId('customers'),
    name: String(name).trim(),
    phone: String(phone).trim(),
    email: email || '',
    loyalty_points: 0,
    total_visits: 0,
    total_spent: 0,
    notes: notes || '',
    created_at: nowStr(),
  };
  data.customers.push(customer);
  save();
  logActivity(req.user.id, 'customer', `Added customer '${customer.name}'`);
  res.status(201).json({ customer });
});

router.put('/:id', requireAuth(), (req, res) => {
  const customer = db().customers.find((c) => c.id === Number(req.params.id));
  if (!customer) return res.status(404).json({ error: 'Customer not found' });

  const { name, email, notes } = req.body || {};
  if (!name || !String(name).trim()) {
    return res.status(422).json({ error: 'Customer name is required' });
  }

  customer.name = String(name).trim();
  customer.email = email || '';
  customer.notes = notes || '';
  save();
  logActivity(req.user.id, 'customer', `Updated customer '${customer.name}'`);
  res.json({ customer });
});

export default router;
