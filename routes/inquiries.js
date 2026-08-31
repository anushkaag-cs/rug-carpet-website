const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { getCollection } = require('../utils/db');
const requireAuth = require('../middleware/requireAuth');

const router = express.Router();

// POST /api/inquiries - public contact form
router.post('/', async (req, res) => {
  try {
    const { name, phone, email, message, productName } = req.body;
    if (!name || !phone) {
      return res.status(400).json({ error: 'Naam aur phone number zaroori hain.' });
    }

    const col = await getCollection('inquiries');
    const newInquiry = {
      id: uuidv4(),
      name,
      phone,
      email: email || '',
      message: message || '',
      productName: productName || '',
      read: false,
      createdAt: new Date().toISOString()
    };
    await col.insertOne(newInquiry);
    res.status(201).json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error, dobara try karein.' });
  }
});

// GET /api/inquiries - admin only
router.get('/', requireAuth, async (req, res) => {
  try {
    const col = await getCollection('inquiries');
    const inquiries = await col.find({}).toArray();
    inquiries.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    res.json(inquiries.map(({ _id, ...rest }) => rest));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error, dobara try karein.' });
  }
});

// PATCH /api/inquiries/:id/read - admin only
router.patch('/:id/read', requireAuth, async (req, res) => {
  try {
    const col = await getCollection('inquiries');
    const result = await col.findOneAndUpdate(
      { id: req.params.id },
      { $set: { read: true } },
      { returnDocument: 'after' }
    );
    if (!result) return res.status(404).json({ error: 'Inquiry nahi mili.' });
    const { _id, ...rest } = result;
    res.json(rest);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error, dobara try karein.' });
  }
});

// DELETE /api/inquiries/:id - admin only
router.delete('/:id', requireAuth, async (req, res) => {
  try {
    const col = await getCollection('inquiries');
    const result = await col.deleteOne({ id: req.params.id });
    if (result.deletedCount === 0) return res.status(404).json({ error: 'Inquiry nahi mili.' });
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error, dobara try karein.' });
  }
});

module.exports = router;
