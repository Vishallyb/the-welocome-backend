import { Router } from 'express';
import { randomUUID } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import multer from 'multer';
import Product, { PRODUCT_CATEGORIES } from '../models/Product.js';
import Client from '../models/Client.js';
import Enquiry from '../models/Enquiry.js';
import SiteContent, { readSiteContent } from '../models/SiteContent.js';
import { requireAdmin } from '../middleware/auth.js';
import { sanitizeSiteContent } from '../../../shared/siteContent.js';

const router = Router();
router.use(requireAdmin);

const uploadsDirectory = fileURLToPath(new URL('../../uploads/', import.meta.url));
const imageUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, callback) => {
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype)) {
      return callback(new Error('Choose a JPG, PNG, or WebP image'));
    }
    callback(null, true);
  },
});

function receiveImage(req, res, next) {
  imageUpload.single('image')(req, res, (err) => {
    if (!err) return next();
    if (err instanceof multer.MulterError) {
      const status = err.code === 'LIMIT_FILE_SIZE' ? 413 : 400;
      return res.status(status).json({ message: status === 413 ? 'Image must be 5 MB or smaller' : err.message });
    }
    res.status(415).json({ message: err.message });
  });
}

function imageExtension(buffer) {
  if (buffer.length >= 8 && buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) return '.png';
  if (buffer.length >= 3 && buffer[0] === 255 && buffer[1] === 216 && buffer[2] === 255) return '.jpg';
  if (buffer.length >= 12 && buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP') return '.webp';
  return '';
}

// Generic CRUD helper: pick() whitelists the fields an admin may write.
function crud(path, Model, pick) {
  router.get(`/${path}`, async (req, res) => {
    res.json(await Model.find().sort({ sortOrder: 1, createdAt: -1 }));
  });
  router.post(`/${path}`, async (req, res) => {
    try {
      const doc = await Model.create(pick(req.body));
      res.status(201).json(doc);
    } catch (err) {
      res.status(400).json({ message: err.message });
    }
  });
  router.put(`/${path}/:id`, async (req, res) => {
    try {
      const doc = await Model.findByIdAndUpdate(req.params.id, pick(req.body), { new: true, runValidators: true });
      if (!doc) return res.status(404).json({ message: 'Not found' });
      res.json(doc);
    } catch (err) {
      res.status(400).json({ message: err.message });
    }
  });
  router.delete(`/${path}/:id`, async (req, res) => {
    const doc = await Model.findByIdAndDelete(req.params.id);
    if (!doc) return res.status(404).json({ message: 'Not found' });
    res.json({ message: 'Deleted' });
  });
}

crud('products', Product, (b) => ({
  name: b.name,
  category: b.category,
  description: b.description,
  imageUrl: b.imageUrl,
  featured: !!b.featured,
  sortOrder: Number(b.sortOrder) || 0,
  isActive: b.isActive !== false,
}));

crud('clients', Client, (b) => ({
  name: b.name,
  tagline: b.tagline,
  logoUrl: b.logoUrl,
  sortOrder: Number(b.sortOrder) || 0,
  isActive: b.isActive !== false,
}));

router.get('/categories', (req, res) => res.json(PRODUCT_CATEGORIES));

router.get('/enquiries', async (req, res) => {
  const filter = req.query.status ? { status: req.query.status } : {};
  res.json(await Enquiry.find(filter).sort({ createdAt: -1 }));
});

router.patch('/enquiries/:id', async (req, res) => {
  const { status } = req.body || {};
  if (!['new', 'contacted', 'closed'].includes(status)) {
    return res.status(400).json({ message: 'Invalid status' });
  }
  const doc = await Enquiry.findByIdAndUpdate(req.params.id, { status }, { new: true });
  if (!doc) return res.status(404).json({ message: 'Not found' });
  res.json(doc);
});

router.delete('/enquiries/:id', async (req, res) => {
  await Enquiry.findByIdAndDelete(req.params.id);
  res.json({ message: 'Deleted' });
});

router.get('/stats', async (req, res) => {
  const [products, clients, enquiries, newEnquiries] = await Promise.all([
    Product.countDocuments(),
    Client.countDocuments(),
    Enquiry.countDocuments(),
    Enquiry.countDocuments({ status: 'new' }),
  ]);
  res.json({ products, clients, enquiries, newEnquiries });
});

router.get('/site-content', async (req, res, next) => {
  try {
    res.json(await readSiteContent());
  } catch (err) {
    next(err);
  }
});

router.put('/site-content', async (req, res, next) => {
  let content;
  try {
    content = sanitizeSiteContent(req.body);
  } catch (err) {
    return res.status(400).json({ message: err.message });
  }

  try {
    const saved = await SiteContent.findOneAndUpdate(
      { key: 'homepage' },
      { $set: { content } },
      { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
    );
    res.json(saved.content);
  } catch (err) {
    next(err);
  }
});

router.post('/media', receiveImage, async (req, res, next) => {
  if (!req.file) return res.status(400).json({ message: 'Choose an image to upload' });

  const extension = imageExtension(req.file.buffer);
  if (!extension) return res.status(415).json({ message: 'Image file contents must be JPG, PNG, or WebP' });

  const filename = `${randomUUID()}${extension}`;
  try {
    await mkdir(uploadsDirectory, { recursive: true });
    await writeFile(path.join(uploadsDirectory, filename), req.file.buffer, { flag: 'wx' });
    res.status(201).json({ url: `/api/uploads/${filename}` });
  } catch (err) {
    next(err);
  }
});

export default router;
