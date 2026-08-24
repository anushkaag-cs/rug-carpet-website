const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { v4: uuidv4 } = require('uuid');
const { readData, writeData } = require('../utils/db');
const requireAuth = require('../middleware/requireAuth');

const router = express.Router();

const UPLOAD_DIR = path.join(__dirname, '..', 'public', 'uploads');
if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_DIR),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `${uuidv4()}${ext}`);
  }
});

const fileFilter = (req, file, cb) => {
  const allowed = ['.jpg', '.jpeg', '.png', '.webp', '.gif'];
  const ext = path.extname(file.originalname).toLowerCase();
  if (allowed.includes(ext)) return cb(null, true);
  cb(new Error('Sirf image files allowed hain (jpg, png, webp, gif).'));
};

const upload = multer({ storage, fileFilter, limits: { fileSize: 5 * 1024 * 1024 } });

// GET /api/products - public list with optional filters
router.get('/', (req, res) => {
  let products = readData('products.json', []);
  const { category, search, featured } = req.query;

  if (category && category !== 'All') {
    products = products.filter(p => p.category === category);
  }
  if (featured === 'true') {
    products = products.filter(p => p.featured);
  }
  if (search) {
    const q = search.toLowerCase();
    products = products.filter(p =>
      p.name.toLowerCase().includes(q) ||
      p.category.toLowerCase().includes(q) ||
      (p.description || '').toLowerCase().includes(q)
    );
  }

  products.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  res.json(products);
});

// GET /api/products/categories - distinct category list
router.get('/categories', (req, res) => {
  const products = readData('products.json', []);
  const categories = [...new Set(products.map(p => p.category))];
  res.json(categories);
});

// GET /api/products/:id
router.get('/:id', (req, res) => {
  const products = readData('products.json', []);
  const product = products.find(p => p.id === req.params.id);
  if (!product) return res.status(404).json({ error: 'Product nahi mila.' });
  res.json(product);
});

// POST /api/products - admin only
router.post('/', requireAuth, upload.single('image'), (req, res) => {
  const { name, category, material, size, color, price, description, featured, inStock } = req.body;

  if (!name || !category) {
    return res.status(400).json({ error: 'Name aur category zaroori hain.' });
  }

  const products = readData('products.json', []);
  const newProduct = {
    id: uuidv4(),
    name,
    category,
    material: material || '',
    size: size || '',
    color: color || '',
    price: price !== undefined && price !== '' ? Number(price) : null,
    description: description || '',
    image: req.file ? `/uploads/${req.file.filename}` : '/img/placeholder-rug.svg',
    featured: featured === 'true' || featured === true,
    inStock: inStock === 'false' || inStock === false ? false : true,
    createdAt: new Date().toISOString()
  };

  products.push(newProduct);
  writeData('products.json', products);
  res.status(201).json(newProduct);
});

// PUT /api/products/:id - admin only
router.put('/:id', requireAuth, upload.single('image'), (req, res) => {
  const products = readData('products.json', []);
  const idx = products.findIndex(p => p.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Product nahi mila.' });

  const existing = products[idx];
  const { name, category, material, size, color, price, description, featured, inStock } = req.body;

  const updated = {
    ...existing,
    name: name ?? existing.name,
    category: category ?? existing.category,
    material: material ?? existing.material,
    size: size ?? existing.size,
    color: color ?? existing.color,
    price: price !== undefined ? (price !== '' ? Number(price) : null) : existing.price,
    description: description ?? existing.description,
    featured: featured !== undefined ? (featured === 'true' || featured === true) : existing.featured,
    inStock: inStock !== undefined ? (inStock === 'true' || inStock === true) : existing.inStock
  };

  if (req.file) {
    // remove old uploaded image if it was a local upload
    if (existing.image && existing.image.startsWith('/uploads/')) {
      const oldPath = path.join(__dirname, '..', 'public', existing.image);
      fs.unlink(oldPath, () => {});
    }
    updated.image = `/uploads/${req.file.filename}`;
  }

  products[idx] = updated;
  writeData('products.json', products);
  res.json(updated);
});

// DELETE /api/products/:id - admin only
router.delete('/:id', requireAuth, (req, res) => {
  const products = readData('products.json', []);
  const idx = products.findIndex(p => p.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Product nahi mila.' });

  const [removed] = products.splice(idx, 1);
  if (removed.image && removed.image.startsWith('/uploads/')) {
    const oldPath = path.join(__dirname, '..', 'public', removed.image);
    fs.unlink(oldPath, () => {});
  }
  writeData('products.json', products);
  res.json({ success: true });
});

module.exports = router;
