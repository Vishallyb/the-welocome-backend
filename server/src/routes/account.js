import { Router } from 'express';
import bcrypt from 'bcryptjs';
import Admin from '../models/Admin.js';
import { requireAdmin } from '../middleware/auth.js';

const router = Router();
router.use(requireAdmin);

router.get('/', async (req, res, next) => {
  try {
    const admin = await Admin.findById(req.admin.id);
    if (!admin) return res.status(404).json({ message: 'Admin account not found' });
    res.json({ email: admin.email });
  } catch (err) {
    next(err);
  }
});

// Change the login email and/or password. The current password is always required.
router.put('/', async (req, res, next) => {
  const email = String(req.body?.email || '').toLowerCase().trim();
  const currentPassword = String(req.body?.currentPassword || '');
  const newPassword = String(req.body?.newPassword || '');

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ message: 'Enter a valid email address' });
  }
  if (newPassword && newPassword.length < 12) {
    return res.status(400).json({ message: 'New password must be at least 12 characters' });
  }

  try {
    const admin = await Admin.findById(req.admin.id);
    if (!admin) return res.status(404).json({ message: 'Admin account not found' });
    // 400, not 401: a typo here should not log the admin out.
    if (!(await bcrypt.compare(currentPassword, admin.passwordHash))) {
      return res.status(400).json({ message: 'Current password is incorrect' });
    }

    admin.email = email;
    if (newPassword) admin.passwordHash = await bcrypt.hash(newPassword, 10);
    await admin.save();
    res.json({ email: admin.email });
  } catch (err) {
    if (err.code === 11000) return res.status(400).json({ message: 'Another admin already uses this email' });
    next(err);
  }
});

export default router;
