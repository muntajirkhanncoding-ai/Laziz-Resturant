import { Router } from 'express';
import { db, save, nextId } from '../db.js';
import { requireAuth } from '../auth.js';
import { logActivity } from '../helpers.js';

const router = Router();
const manage = requireAuth(['admin', 'manager']);

router.get('/', requireAuth(), (req, res) => {
  const data = db();
  const categories = [...data.menu_categories]
    .sort((a, b) => a.sort_order - b.sort_order)
    .map((category) => ({
      ...category,
      items: data.menu_items
        .filter((item) => item.category_id === category.id)
        .sort((a, b) => a.name.localeCompare(b.name)),
    }));
  res.json({ categories });
});

router.post('/categories', manage, (req, res) => {
  const { name, description } = req.body || {};
  if (!name || !String(name).trim()) {
    return res.status(422).json({ error: 'Category name is required' });
  }

  const data = db();
  const category = {
    id: nextId('menu_categories'),
    name: String(name).trim(),
    description: description || '',
    sort_order: data.menu_categories.length + 1,
  };
  data.menu_categories.push(category);
  save();
  logActivity(req.user.id, 'menu', `Added menu category '${category.name}'`);
  res.status(201).json({ category });
});

router.put('/categories/:id', manage, (req, res) => {
  const category = db().menu_categories.find((c) => c.id === Number(req.params.id));
  if (!category) return res.status(404).json({ error: 'Category not found' });

  const { name, description } = req.body || {};
  if (!name || !String(name).trim()) {
    return res.status(422).json({ error: 'Category name is required' });
  }
  category.name = String(name).trim();
  category.description = description || '';
  save();
  logActivity(req.user.id, 'menu', `Updated menu category '${category.name}'`);
  res.json({ category });
});

router.delete('/categories/:id', manage, (req, res) => {
  const data = db();
  const id = Number(req.params.id);
  const index = data.menu_categories.findIndex((c) => c.id === id);
  if (index === -1) return res.status(404).json({ error: 'Category not found' });

  const hasItems = data.menu_items.some((item) => item.category_id === id);
  if (hasItems) {
    return res.status(409).json({
      error: 'This category still has dishes. Move or delete them first.',
    });
  }

  const [removed] = data.menu_categories.splice(index, 1);
  save();
  logActivity(req.user.id, 'menu', `Deleted menu category '${removed.name}'`);
  res.json({ ok: true });
});

function validateItem(body, data) {
  if (!body.name || !String(body.name).trim()) return 'Dish name is required';
  const price = Number(body.price);
  if (!price || price <= 0) return 'Price must be greater than zero';
  if (!data.menu_categories.some((c) => c.id === Number(body.category_id))) {
    return 'Choose a valid category';
  }
  return null;
}

router.post('/items', manage, (req, res) => {
  const body = req.body || {};
  const data = db();
  const error = validateItem(body, data);
  if (error) return res.status(422).json({ error });

  const item = {
    id: nextId('menu_items'),
    category_id: Number(body.category_id),
    name: String(body.name).trim(),
    description: body.description || '',
    price: Number(body.price),
    is_veg: Boolean(body.is_veg),
    is_spicy: Boolean(body.is_spicy),
    is_available: body.is_available !== false,
    prep_time: Number(body.prep_time) || 15,
    emoji: body.emoji || '🍽️',
    created_at: new Date().toISOString(),
  };
  data.menu_items.push(item);
  save();
  logActivity(req.user.id, 'menu', `Added dish '${item.name}'`);
  res.status(201).json({ item });
});

router.put('/items/:id', manage, (req, res) => {
  const body = req.body || {};
  const data = db();
  const item = data.menu_items.find((i) => i.id === Number(req.params.id));
  if (!item) return res.status(404).json({ error: 'Dish not found' });

  const merged = { ...item, ...body };
  const error = validateItem(merged, data);
  if (error) return res.status(422).json({ error });

  item.category_id = Number(merged.category_id);
  item.name = String(merged.name).trim();
  item.description = merged.description || '';
  item.price = Number(merged.price);
  item.is_veg = Boolean(merged.is_veg);
  item.is_spicy = Boolean(merged.is_spicy);
  item.is_available = Boolean(merged.is_available);
  item.prep_time = Number(merged.prep_time) || 15;
  item.emoji = merged.emoji || '🍽️';

  save();
  logActivity(req.user.id, 'menu', `Updated dish '${item.name}'`);
  res.json({ item });
});

router.delete('/items/:id', manage, (req, res) => {
  const data = db();
  const id = Number(req.params.id);
  const index = data.menu_items.findIndex((i) => i.id === id);
  if (index === -1) return res.status(404).json({ error: 'Dish not found' });

  const usedInOrders = data.orders.some((order) =>
    order.items.some((item) => item.menu_item_id === id)
  );
  if (usedInOrders) {
    return res.status(409).json({
      error: 'This dish appears in past orders — mark it unavailable instead of deleting.',
    });
  }

  const [removed] = data.menu_items.splice(index, 1);
  save();
  logActivity(req.user.id, 'menu', `Deleted dish '${removed.name}'`);
  res.json({ ok: true });
});

export default router;
