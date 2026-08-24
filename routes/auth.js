const express = require('express');
const bcrypt = require('bcryptjs');
const { readData, writeData } = require('../utils/db');

const router = express.Router();

function ensureAdminAccount() {
  const admins = readData('admin.json', null);
  if (admins) return admins;

  const username = process.env.ADMIN_USERNAME || 'admin';
  const password = process.env.ADMIN_PASSWORD || 'admin123';
  const passwordHash = bcrypt.hashSync(password, 10);
  const record = { username, passwordHash };
  writeData('admin.json', record);
  console.log(`\nAdmin account created -> username: "${username}" | password: "${password}"`);
  console.log('Please change this after first login (see README).\n');
  return record;
}

// Create admin account on module load if it doesn't exist
ensureAdminAccount();

router.post('/login', (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ error: 'Username aur password dono zaroori hain.' });
  }

  const admin = readData('admin.json', null) || ensureAdminAccount();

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

router.post('/change-password', (req, res) => {
  if (!req.session || !req.session.isAdmin) {
    return res.status(401).json({ error: 'Login required.' });
  }
  const { currentPassword, newPassword } = req.body;
  const admin = readData('admin.json', null);

  if (!bcrypt.compareSync(currentPassword || '', admin.passwordHash)) {
    return res.status(401).json({ error: 'Current password galat hai.' });
  }
  if (!newPassword || newPassword.length < 6) {
    return res.status(400).json({ error: 'Naya password kam se kam 6 characters ka hona chahiye.' });
  }

  admin.passwordHash = bcrypt.hashSync(newPassword, 10);
  writeData('admin.json', admin);
  res.json({ success: true });
});

module.exports = router;
