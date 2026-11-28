import { Router } from 'express';
import { db, save } from '../db.js';
import { requireAuth } from '../auth.js';
import { logActivity } from '../helpers.js';

const router = Router();

const ALLOWED_KEYS = [
  'restaurant_name',
  'tagline',
  'address',
  'phone',
  'email',
  'tax_rate',
  'currency',
  'opening_hours',
  'instagram',
];

router.get('/', requireAuth(), (req, res) => {
  res.json({ settings: db().settings });
});

router.put('/', requireAuth(['admin', 'manager']), (req, res) => {
  const body = req.body || {};
  const data = db();

  if (body.tax_rate !== undefined) {
    const tax = Number(body.tax_rate);
    if (Number.isNaN(tax) || tax < 0 || tax > 50) {
      return res.status(422).json({ error: 'Tax rate must be a number between 0 and 50' });
    }
  }

  for (const key of ALLOWED_KEYS) {
    if (body[key] !== undefined) {
      data.settings[key] = String(body[key]);
    }
  }

  save();
  logActivity(req.user.id, 'settings', 'Updated restaurant settings');
  res.json({ settings: data.settings });
});

export default router;
