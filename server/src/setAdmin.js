// Sets the admin login from ADMIN_EMAIL and ADMIN_PASSWORD in .env.
// Use it to choose your own login, or to reset a forgotten password.
import 'dotenv/config';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import Admin from './models/Admin.js';

async function run() {
  const email = (process.env.ADMIN_EMAIL || '').toLowerCase().trim();
  const password = process.env.ADMIN_PASSWORD || '';
  if (!email || password.length < 12 || password.startsWith('replace-with-')) {
    throw new Error('Set ADMIN_EMAIL and an ADMIN_PASSWORD of at least 12 characters in server/.env');
  }

  await mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/welcome_co');

  const admins = await Admin.find();
  // Prefer the account with this email; if there is only one admin, rename it.
  const admin = admins.find((a) => a.email === email) || (admins.length === 1 ? admins[0] : new Admin({ email }));
  admin.email = email;
  admin.passwordHash = await bcrypt.hash(password, 10);
  await admin.save();

  console.log(`Admin login set for ${email}`);
  await mongoose.disconnect();
}

run().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
