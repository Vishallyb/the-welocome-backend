import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import Admin from '../models/Admin.js';

const router = Router();

router.post('/login', async (req, res) => {
  const { email = '', password = '' } = req.body || {};
  const admin = await Admin.findOne({ email: String(email).toLowerCase().trim() });
  if (!admin || !(await bcrypt.compare(String(password), admin.passwordHash))) {
    return res.status(401).json({ message: 'Invalid email or password' });
  }
  const token = jwt.sign({ id: admin._id, email: admin.email }, process.env.JWT_SECRET, { expiresIn: '12h' });
  res.json({ token, admin: { email: admin.email, name: admin.name } });
});

export default router;
