const express = require('express');
const multer = require('multer');
const { v4: uuidv4 } = require('uuid');
const { getCollection } = require('../utils/db');
const requireAuth = require('../middleware/requireAuth');

const router = express.Router();

// Images are stored directly in the database as base64 data URIs, so we
// keep the uploaded file in memory instead of writing it to disk (Vercel's
// filesystem is read-only, so disk writes would fail there).
const storage = multer.memoryStorage();

const fileFilter = (req, file, cb) => {
  const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
  if (allowed.includes(file.mimetype)) return cb(null, true);
  cb(new Error('Sirf image files allowed hain (jpg, png, webp, gif).'));
};

const upload = multer({ storage, fileFilter, limits: { fileSize: 5 * 1024 * 1024 } });

function fileToDataUri(file) {
  return `data:${file.mimetype};base64,${file.buffer.toString('base64')}`;
}

// GET /api/products - public list with optional filters
router.get('/', async (req, res) => {
  try {
    const col = await getCollection('products');
    let products = await col.find({}).toArray();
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
    products = products.map(({ _id, ...rest }) => rest);
    res.json(products);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error, dobara try karein.' });
  }
});

// GET /api/products/categories - distinct category list
router.get('/categories', async (req, res) => {
  try {
    const col = await getCollection('products');
    const products = await col.find({}).toArray();
    const categories = [...new Set(products.map(p => p.category))];
    res.json(categories);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error, dobara try karein.' });
  }
});

// GET /api/products/:id
router.get('/:id', async (req, res) => {
  try {
    const col = await getCollection('products');
    const product = await col.findOne({ id: req.params.id });
    if (!product) return res.status(404).json({ error: 'Product nahi mila.' });
    const { _id, ...rest } = product;
    res.json(rest);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error, dobara try karein.' });
  }
});

// POST /api/products - admin only
router.post('/', requireAuth, upload.single('image'), async (req, res) => {
  try {
    const { name, category, material, size, color, price, description, featured, inStock } = req.body;

    if (!name || !category) {
      return res.status(400).json({ error: 'Name aur category zaroori hain.' });
    }

    const col = await getCollection('products');
    const newProduct = {
      id: uuidv4(),
      name,
      category,
      material: material || '',
      size: size || '',
      color: color || '',
      price: price !== undefined && price !== '' ? Number(price) : null,
      description: description || '',
      image: req.file ? fileToDataUri(req.file) : '/img/placeholder-rug.svg',
      featured: featured === 'true' || featured === true,
      inStock: inStock === 'false' || inStock === false ? false : true,
      createdAt: new Date().toISOString()
    };

    await col.insertOne(newProduct);
    const { _id, ...rest } = newProduct;
    res.status(201).json(rest);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Product save nahi ho paaya. Dobara try karein.' });
  }
});

// PUT /api/products/:id - admin only
router.put('/:id', requireAuth, upload.single('image'), async (req, res) => {
  try {
    const col = await getCollection('products');
    const existing = await col.findOne({ id: req.params.id });
    if (!existing) return res.status(404).json({ error: 'Product nahi mila.' });

    const { name, category, material, size, color, price, description, featured, inStock } = req.body;

    const updated = {
      name: name ?? existing.name,
      category: category ?? existing.category,
      material: material ?? existing.material,
      size: size ?? existing.size,
      color: color ?? existing.color,
      price: price !== undefined ? (price !== '' ? Number(price) : null) : existing.price,
      description: description ?? existing.description,
      featured: featured !== undefined ? (featured === 'true' || featured === true) : existing.featured,
      inStock: inStock !== undefined ? (inStock === 'true' || inStock === true) : existing.inStock,
      image: existing.image
    };

    if (req.file) {
      updated.image = fileToDataUri(req.file);
    }

    await col.updateOne({ id: req.params.id }, { $set: updated });
    res.json({ id: req.params.id, ...updated });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Product update nahi ho paaya. Dobara try karein.' });
  }
});

// DELETE /api/products/:id - admin only
router.delete('/:id', requireAuth, async (req, res) => {
  try {
    const col = await getCollection('products');
    const result = await col.deleteOne({ id: req.params.id });
    if (result.deletedCount === 0) return res.status(404).json({ error: 'Product nahi mila.' });
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Product delete nahi ho paaya. Dobara try karein.' });
  }
});

module.exports = router;
