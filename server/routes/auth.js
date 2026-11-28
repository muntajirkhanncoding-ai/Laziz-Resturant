import { Router } from 'express';
import { db } from '../db.js';
import { requireAuth, signToken, publicUser } from '../auth.js';
import { verifyPassword } from '../password.js';
import { logActivity } from '../helpers.js';

const router = Router();

router.post('/login', (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) {
    return res.status(422).json({ error: 'Email and password are required' });
  }

  const user = db().users.find(
    (u) => u.email.toLowerCase() === String(email).toLowerCase().trim()
  );
  if (!user || !verifyPassword(String(password), user.password)) {
    return res.status(401).json({ error: 'Invalid email or password' });
  }
  if (!user.is_active) {
    return res.status(403).json({ error: 'This account has been deactivated' });
  }

  logActivity(user.id, 'login', `${user.name} signed in`);

  res.json({ token: signToken(user), user: publicUser(user) });
});

router.get('/me', requireAuth(), (req, res) => {
  res.json({ user: publicUser(req.user) });
});

export default router;
