const express = require('express');
const bcrypt = require('bcryptjs');
const { getCollection } = require('../utils/db');

const router = express.Router();

async function ensureAdminAccount() {
  const col = await getCollection('admin');
  let admin = await col.findOne({});
  if (admin) return admin;

  const username = process.env.ADMIN_USERNAME || 'admin';
  const password = process.env.ADMIN_PASSWORD || 'admin123';
  const passwordHash = bcrypt.hashSync(password, 10);
  const record = { username, passwordHash };
  await col.insertOne(record);
  console.log(`\nAdmin account created -> username: "${username}" | password: "${password}"`);
  console.log('Please change this after first login (see README).\n');
  return record;
}

router.post('/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    if (!username || !password) {
      return res.status(400).json({ error: 'Username aur password dono zaroori hain.' });
    }

    const admin = await ensureAdminAccount();

    if (username !== admin.username) {
      return res.status(401).json({ error: 'Galat username ya password.' });
    }

    const match = bcrypt.compareSync(password, admin.passwordHash);
    if (!match) {
      return res.status(401).json({ error: 'Galat username ya password.' });
    }

    req.session.isAdmin = true;
    req.session.username = username;
    res.json({ success: true, username });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error, dobara try karein.' });
  }
});

router.post('/logout', (req, res) => {
  req.session.destroy(() => {
    res.json({ success: true });
  });
});

router.get('/check', (req, res) => {
  if (req.session && req.session.isAdmin) {
    return res.json({ loggedIn: true, username: req.session.username });
  }
  res.json({ loggedIn: false });
});

router.post('/change-password', async (req, res) => {
  try {
    if (!req.session || !req.session.isAdmin) {
      return res.status(401).json({ error: 'Login required.' });
    }
    const { currentPassword, newPassword } = req.body;
    const col = await getCollection('admin');
    const admin = await col.findOne({});

    if (!admin || !bcrypt.compareSync(currentPassword || '', admin.passwordHash)) {
      return res.status(401).json({ error: 'Current password galat hai.' });
    }
    if (!newPassword || newPassword.length < 6) {
      return res.status(400).json({ error: 'Naya password kam se kam 6 characters ka hona chahiye.' });
    }

    const newHash = bcrypt.hashSync(newPassword, 10);
    await col.updateOne({ username: admin.username }, { $set: { passwordHash: newHash } });
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error, dobara try karein.' });
  }
});

module.exports = router;
