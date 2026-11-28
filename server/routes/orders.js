import { Router } from 'express';
import { db, save, nextId } from '../db.js';
import { requireAuth } from '../auth.js';
import {
  decorateOrder,
  logActivity,
  nextOrderNumber,
  nowStr,
  recalcOrder,
  refreshTableStatus,
  round2,
  tableNumber,
} from '../helpers.js';

const router = Router();

const findOrder = (id) => db().orders.find((o) => o.id === Number(id));

function buildItems(rawItems, startId = 1) {
  const data = db();
  const items = [];
  let itemId = startId;

  for (const raw of rawItems || []) {
    const menuItem = data.menu_items.find((m) => m.id === Number(raw.menu_item_id));
    if (!menuItem) return { error: 'One of the selected dishes no longer exists' };
    if (!menuItem.is_available) return { error: `${menuItem.name} is currently unavailable` };

    const quantity = Math.max(1, Math.min(50, Number(raw.quantity) || 1));
    items.push({
      id: itemId++,
      menu_item_id: menuItem.id,
      item_name: menuItem.name,
      quantity,
      unit_price: menuItem.price,
      status: 'pending',
    });
  }

  return { items };
}

router.get('/', requireAuth(), (req, res) => {
  const data = db();
  const status = req.query.status || 'all';
  const date = req.query.date || '';

  let list = [...data.orders];
  if (status === 'active') {
    list = list.filter((o) => ['open', 'preparing', 'served'].includes(o.status));
  } else if (status && status !== 'all') {
    list = list.filter((o) => o.status === status);
  }
  if (date) list = list.filter((o) => (o.created_at || '').startsWith(date));

  list.sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''));

  res.json({ orders: list.map(decorateOrder) });
});

router.get('/:id', requireAuth(), (req, res) => {
  const order = findOrder(req.params.id);
  if (!order) return res.status(404).json({ error: 'Order not found' });
  res.json({ order: decorateOrder(order) });
});

router.post('/', requireAuth(), (req, res) => {
  const { table_id, customer_id, guest_name, notes, items } = req.body || {};
  if (!Array.isArray(items) || items.length === 0) {
    return res.status(422).json({ error: 'Add at least one dish to the order' });
  }

  const built = buildItems(items);
  if (built.error) return res.status(422).json({ error: built.error });

  const data = db();
  if (table_id && !data.tables.some((t) => t.id === Number(table_id))) {
    return res.status(404).json({ error: 'Table not found' });
  }

  const order = {
    id: nextId('orders'),
    order_number: nextOrderNumber(),
    table_id: table_id ? Number(table_id) : null,
    customer_id: customer_id ? Number(customer_id) : null,
    guest_name: (guest_name || '').trim() || 'Walk-in Guests',
    waiter_id: req.user.id,
    status: 'open',
    items: built.items,
    payment_method: null,
    notes: notes || '',
    created_at: nowStr(),
    closed_at: null,
  };
  recalcOrder(order);
  data.orders.push(order);

  if (order.table_id) {
    const table = data.tables.find((t) => t.id === order.table_id);
    if (table) table.status = 'occupied';
  }
  save();

  logActivity(
    req.user.id,
    'order',
    `Created order ${order.order_number}${
      order.table_id ? ` for ${tableNumber(order.table_id)}` : ''
    }`
  );

  res.status(201).json({ order: decorateOrder(order) });
});

router.post('/:id/items', requireAuth(), (req, res) => {
  const order = findOrder(req.params.id);
  if (!order) return res.status(404).json({ error: 'Order not found' });
  if (!['open', 'preparing'].includes(order.status)) {
    return res.status(409).json({ error: 'Items can only be added while the order is open or preparing' });
  }

  const nextItemId = order.items.reduce((max, item) => Math.max(max, item.id), 0) + 1;
  const built = buildItems(req.body?.items, nextItemId);
  if (built.error) return res.status(422).json({ error: built.error });
  if (built.items.length === 0) {
    return res.status(422).json({ error: 'Choose at least one dish' });
  }

  order.items.push(...built.items);
  recalcOrder(order);
  save();

  logActivity(req.user.id, 'order', `Added dishes to order ${order.order_number}`);
  res.json({ order: decorateOrder(order) });
});

router.delete('/:id/items/:itemId', requireAuth(), (req, res) => {
  const order = findOrder(req.params.id);
  if (!order) return res.status(404).json({ error: 'Order not found' });
  if (!['open', 'preparing'].includes(order.status)) {
    return res.status(409).json({ error: 'Items can only be removed while the order is open or preparing' });
  }

  const index = order.items.findIndex((item) => item.id === Number(req.params.itemId));
  if (index === -1) return res.status(404).json({ error: 'Dish not found in this order' });
  if (order.items.length === 1) {
    return res.status(422).json({ error: 'An order needs at least one dish — cancel the order instead' });
  }

  order.items.splice(index, 1);
  recalcOrder(order);
  save();

  res.json({ order: decorateOrder(order) });
});

router.put('/:id/status', requireAuth(), (req, res) => {
  const order = findOrder(req.params.id);
  if (!order) return res.status(404).json({ error: 'Order not found' });

  const { status } = req.body || {};
  const transitions = {
    open: ['preparing', 'cancelled'],
    preparing: ['served', 'cancelled'],
    served: ['cancelled'],
    completed: [],
    cancelled: [],
  };

  if (!transitions[order.status]?.includes(status)) {
    return res.status(409).json({
      error: `Cannot move this order from ${order.status} to ${status}`,
    });
  }

  order.status = status;
  if (status === 'cancelled') {
    refreshTableStatus(order.table_id);
  }
  save();

  logActivity(req.user.id, 'order', `Order ${order.order_number} marked ${status}`);
  res.json({ order: decorateOrder(order) });
});

router.post('/:id/checkout', requireAuth(), (req, res) => {
  const order = findOrder(req.params.id);
  if (!order) return res.status(404).json({ error: 'Order not found' });
  if (!['open', 'preparing', 'served'].includes(order.status)) {
    return res.status(409).json({ error: 'This order has already been closed' });
  }

  const { payment_method, discount } = req.body || {};
  if (!['cash', 'card', 'upi'].includes(payment_method)) {
    return res.status(422).json({ error: 'Choose a payment method: cash, card or upi' });
  }

  const discountValue = Number(discount) || 0;
  if (discountValue < 0) return res.status(422).json({ error: 'Discount cannot be negative' });
  if (discountValue > order.subtotal) {
    return res.status(422).json({ error: 'Discount cannot be more than the subtotal' });
  }

  order.discount = round2(discountValue);
  recalcOrder(order);
  order.status = 'completed';
  order.payment_method = payment_method;
  order.closed_at = nowStr();

  if (order.customer_id) {
    const customer = db().customers.find((c) => c.id === order.customer_id);
    if (customer) {
      customer.total_visits += 1;
      customer.total_spent = round2(customer.total_spent + order.total);
      customer.loyalty_points += Math.floor(order.total / 100) * 5;
    }
  }

  refreshTableStatus(order.table_id);
  save();

  logActivity(
    req.user.id,
    'order',
    `Order ${order.order_number} completed · ₹${order.total.toFixed(0)} (${payment_method})`
  );

  res.json({ order: decorateOrder(order) });
});

export default router;
