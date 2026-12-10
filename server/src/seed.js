import 'dotenv/config';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { copyFile, mkdir } from 'node:fs/promises';
import Admin from './models/Admin.js';
import Product from './models/Product.js';
import Client from './models/Client.js';

const products = [
  { name: 'Shampoo, Conditioner, Body Wash & Body Lotion', category: 'Core Liquid Amenities', description: 'Travel-size 30 ml liquid amenities in signature gold and white bottles.', featured: true, sortOrder: 1 },
  { name: 'Bath Soap', category: 'Bath Soap', description: 'Gentle and refreshing bath soaps, available with custom packaging.', featured: true, sortOrder: 2 },
  { name: 'Dry Guest Amenities', category: 'Dry Guest Amenities', description: 'Essential guest conveniences such as toothbrush, razor, comb and dental kit.', sortOrder: 3 },
  { name: 'Bulk & Refill Solutions', category: 'Bulk & Refill Solutions', description: 'High-volume amenities for seamless operations, including 5 L refill cans.', sortOrder: 4 },
  { name: 'Amenity Kits', category: 'Amenity Kits', description: 'Curated, branded kits for a complete guest experience.', sortOrder: 5 },
  { name: 'Classic Pouch', category: 'Amenity Pouch', description: 'A premium, durable pouch with a timeless look.', sortOrder: 6 },
  { name: 'Transparent Pouch', category: 'Amenity Pouch', description: 'A sleek, modern pouch with clear visibility.', sortOrder: 7 },
];

const clientLogos = {
  'Radisson Hotels & Resorts': 'client-radisson.png',
  'Ramada by Wyndham': 'client-ramada.png',
  'Lemon Tree Hotels': 'client-lemon-tree.png',
  'Sarovar Hotels & Resorts': 'client-sarovar.png',
  'The LaLiT Hotels': 'client-the-lalit.png',
  'Fern Hotels & Resorts': 'client-fern.png',
  'Clarks Inn Hotels': 'client-clarks-inn.png',
  'Royal Orchid Hotels': 'client-royal-orchid.png',
  'Ginger Hotels': 'client-ginger.png',
  'Vivanta by Taj': 'client-vivanta.png',
};
const clients = Object.keys(clientLogos).map((name, i) => ({ name, sortOrder: i + 1 }));

// Copies the bundled logos into uploads/ and attaches them to clients that have none.
async function seedClientLogos() {
  const uploads = new URL('../uploads/', import.meta.url);
  await mkdir(uploads, { recursive: true });
  let added = 0;
  for (const [name, file] of Object.entries(clientLogos)) {
    await copyFile(new URL(`../assets/client-logos/${file}`, import.meta.url), new URL(file, uploads));
    const result = await Client.updateOne({ name, logoUrl: { $in: ['', null] } }, { logoUrl: `/api/uploads/${file}` });
    added += result.modifiedCount;
  }
  console.log(`Added ${added} client logos`);
}

async function run() {
  const email = (process.env.ADMIN_EMAIL || '').toLowerCase().trim();
  const password = process.env.ADMIN_PASSWORD || '';
  if (!email || !password || password.length < 12 || password === 'ChangeMe@123' || password.startsWith('replace-with-')) {
    throw new Error('Set ADMIN_EMAIL and a unique ADMIN_PASSWORD of at least 12 characters before seeding');
  }

  await mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/welcome_co');

  if (!(await Admin.findOne({ email }))) {
    await Admin.create({ email, passwordHash: await bcrypt.hash(password, 10), name: 'Administrator' });
    console.log(`Admin created: ${email}`);
  } else {
    console.log('Admin already exists, skipping');
  }

  if ((await Product.countDocuments()) === 0) {
    await Product.insertMany(products);
    console.log(`Seeded ${products.length} products`);
  }
  if ((await Client.countDocuments()) === 0) {
    await Client.insertMany(clients);
    console.log(`Seeded ${clients.length} clients`);
  }
  await seedClientLogos();

  await mongoose.disconnect();
  console.log('Seed complete');
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
