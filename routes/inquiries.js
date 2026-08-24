const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { readData, writeData } = require('../utils/db');
const requireAuth = require('../middleware/requireAuth');

const router = express.Router();

// POST /api/inquiries - public contact form
router.post('/', (req, res) => {
  const { name, phone, email, message, productName } = req.body;
  if (!name || !phone) {
    return res.status(400).json({ error: 'Naam aur phone number zaroori hain.' });
  }

  const inquiries = readData('inquiries.json', []);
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
  inquiries.push(newInquiry);
  writeData('inquiries.json', inquiries);
  res.status(201).json({ success: true });
});

// GET /api/inquiries - admin only
router.get('/', requireAuth, (req, res) => {
  const inquiries = readData('inquiries.json', []);
  inquiries.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  res.json(inquiries);
});

// PATCH /api/inquiries/:id/read - admin only
router.patch('/:id/read', requireAuth, (req, res) => {
  const inquiries = readData('inquiries.json', []);
  const idx = inquiries.findIndex(i => i.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Inquiry nahi mili.' });
  inquiries[idx].read = true;
  writeData('inquiries.json', inquiries);
  res.json(inquiries[idx]);
});

// DELETE /api/inquiries/:id - admin only
router.delete('/:id', requireAuth, (req, res) => {
  const inquiries = readData('inquiries.json', []);
  const idx = inquiries.findIndex(i => i.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Inquiry nahi mili.' });
  inquiries.splice(idx, 1);
  writeData('inquiries.json', inquiries);
  res.json({ success: true });
});

module.exports = router;
