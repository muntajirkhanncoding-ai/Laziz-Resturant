import { Router } from 'express';
import { db, save, nextId } from '../db.js';
import { requireAuth, publicUser } from '../auth.js';
import { hashPassword } from '../password.js';
import { logActivity, nowStr } from '../helpers.js';

const router = Router();
const adminOnly = requireAuth(['admin']);

router.get('/', adminOnly, (req, res) => {
  res.json({ staff: db().users.map(publicUser) });
});

router.post('/', adminOnly, (req, res) => {
  const { name, email, password, role, phone } = req.body || {};
  if (!name || !String(name).trim()) {
    return res.status(422).json({ error: 'Name is required' });
  }
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email))) {
    return res.status(422).json({ error: 'A valid email is required' });
  }
  if (!password || String(password).length < 6) {
    return res.status(422).json({ error: 'Password must be at least 6 characters' });
  }
  if (!['admin', 'manager', 'waiter'].includes(role)) {
    return res.status(422).json({ error: 'Role must be admin, manager or waiter' });
  }

  const data = db();
  if (data.users.some((u) => u.email.toLowerCase() === String(email).toLowerCase().trim())) {
    return res.status(409).json({ error: 'An account with this email already exists' });
  }

  const user = {
    id: nextId('users'),
    name: String(name).trim(),
    email: String(email).toLowerCase().trim(),
    password: hashPassword(String(password)),
    role,
    phone: phone || '',
    is_active: true,
    created_at: nowStr(),
  };
  data.users.push(user);
  save();
  logActivity(req.user.id, 'staff', `Added ${role} account for ${user.name}`);
  res.status(201).json({ staff: publicUser(user) });
});

router.put('/:id', adminOnly, (req, res) => {
  const data = db();
  const user = data.users.find((u) => u.id === Number(req.params.id));
  if (!user) return res.status(404).json({ error: 'Staff member not found' });

  const { name, role, phone, is_active, password } = req.body || {};
  if (!name || !String(name).trim()) {
    return res.status(422).json({ error: 'Name is required' });
  }
  if (role && !['admin', 'manager', 'waiter'].includes(role)) {
    return res.status(422).json({ error: 'Role must be admin, manager or waiter' });
  }
  if (password && String(password).length < 6) {
    return res.status(422).json({ error: 'Password must be at least 6 characters' });
  }

  const nextRole = role || user.role;
  const nextActive = is_active !== undefined ? Boolean(is_active) : user.is_active;

  const activeAdmins = data.users.filter((u) => u.role === 'admin' && u.is_active);
  if (
    user.role === 'admin' &&
    user.is_active &&
    (nextRole !== 'admin' || !nextActive) &&
    activeAdmins.length <= 1
  ) {
    return res.status(409).json({ error: 'At least one active admin account is required' });
  }
  if (user.id === req.user.id && !nextActive) {
    return res.status(409).json({ error: 'You cannot deactivate your own account' });
  }

  user.name = String(name).trim();
  user.role = nextRole;
  user.phone = phone || '';
  user.is_active = nextActive;
  if (password) user.password = hashPassword(String(password));

  save();
  logActivity(req.user.id, 'staff', `Updated staff account for ${user.name}`);
  res.json({ staff: publicUser(user) });
});

router.delete('/:id', adminOnly, (req, res) => {
  const data = db();
  const id = Number(req.params.id);
  if (id === req.user.id) {
    return res.status(409).json({ error: 'You cannot delete your own account' });
  }

  const index = data.users.findIndex((u) => u.id === id);
  if (index === -1) return res.status(404).json({ error: 'Staff member not found' });

  const user = data.users[index];
  const activeAdmins = data.users.filter((u) => u.role === 'admin' && u.is_active);
  if (user.role === 'admin' && user.is_active && activeAdmins.length <= 1) {
    return res.status(409).json({ error: 'At least one active admin account is required' });
  }

  data.users.splice(index, 1);
  save();
  logActivity(req.user.id, 'staff', `Removed staff account for ${user.name}`);
  res.json({ ok: true });
});

export default router;
