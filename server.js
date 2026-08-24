require('dotenv').config();
const express = require('express');
const session = require('express-session');
const path = require('path');

const productsRouter = require('./routes/products');
const inquiriesRouter = require('./routes/inquiries');
const authRouter = require('./routes/auth');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(session({
  secret: process.env.SESSION_SECRET || 'rug-carpet-secret-key-please-change',
  resave: false,
  saveUninitialized: false,
  cookie: {
    maxAge: 1000 * 60 * 60 * 8, // 8 hours
    httpOnly: true
  }
}));

// Static files (public website + admin panel + uploaded images)
app.use(express.static(path.join(__dirname, 'public')));

// API routes
app.use('/api/auth', authRouter);
app.use('/api/products', productsRouter);
app.use('/api/inquiries', inquiriesRouter);

// Fallback: serve index.html for the root site, admin/dashboard.html for /admin
app.get('/admin', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'admin', 'login.html'));
});

app.use((req, res) => {
  res.status(404).sendFile(path.join(__dirname, 'public', '404.html'));
});

app.listen(PORT, () => {
  console.log(`\n🧵 Rug & Carpet website chal raha hai: http://localhost:${PORT}`);
  console.log(`🔐 Admin panel yaha hai: http://localhost:${PORT}/admin\n`);
});
