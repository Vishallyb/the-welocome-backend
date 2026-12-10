import { Router } from 'express';
import Product from '../models/Product.js';
import Client from '../models/Client.js';
import Enquiry from '../models/Enquiry.js';
import { readSiteContent } from '../models/SiteContent.js';

const router = Router();

router.get('/site-content', async (req, res, next) => {
  try {
    res.json(await readSiteContent());
  } catch (err) {
    next(err);
  }
});

router.get('/products', async (req, res) => {
  const filter = { isActive: true };
  if (req.query.category) filter.category = req.query.category;
  const products = await Product.find(filter).sort({ sortOrder: 1, createdAt: 1 });
  res.json(products);
});

router.get('/clients', async (req, res) => {
  const clients = await Client.find({ isActive: true }).sort({ sortOrder: 1, name: 1 });
  res.json(clients);
});

router.post('/enquiries', async (req, res) => {
  const { name, email, phone, business, message } = req.body || {};
  if (!name || !email || !phone || !message) {
    return res.status(400).json({ message: 'Name, email, phone and message are required' });
  }
  const enquiry = await Enquiry.create({ name, email, phone, business, message });
  res.status(201).json({ message: 'Thank you! Our team will connect with you shortly.', id: enquiry._id });
});

export default router;
