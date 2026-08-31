// One-time script: copies existing data from the local data/*.json files
// (and any locally uploaded images in public/uploads) into MongoDB.
// Run this once, locally, after setting MONGODB_URI in your .env file:
//   npm run migrate
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const { getCollection, getClientPromise } = require('./utils/db');

const EXT_MIME = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.gif': 'image/gif'
};

function readJson(fileName, fallback) {
  const filePath = path.join(__dirname, 'data', fileName);
  if (!fs.existsSync(filePath)) return fallback;
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf-8'));
  } catch {
    return fallback;
  }
}

function imageToDataUri(imagePath) {
  // imagePath looks like "/uploads/xxxx.png" — only convert local uploads,
  // leave placeholder/external paths untouched.
  if (!imagePath || !imagePath.startsWith('/uploads/')) return imagePath;
  const fullPath = path.join(__dirname, 'public', imagePath);
  if (!fs.existsSync(fullPath)) return imagePath;
  const ext = path.extname(fullPath).toLowerCase();
  const mimeType = EXT_MIME[ext] || 'image/png';
  const buffer = fs.readFileSync(fullPath);
  return `data:${mimeType};base64,${buffer.toString('base64')}`;
}

async function migrate() {
  if (!process.env.MONGODB_URI) {
    console.error('❌ MONGODB_URI aapki .env file me nahi mila. Pehle wo add karein.');
    process.exit(1);
  }

  // Products
  const products = readJson('products.json', []);
  const productsCol = await getCollection('products');
  let productsAdded = 0;
  for (const p of products) {
    const exists = await productsCol.findOne({ id: p.id });
    if (exists) continue;
    const copy = { ...p, image: imageToDataUri(p.image) };
    await productsCol.insertOne(copy);
    productsAdded++;
  }
  console.log(`✅ Products migrated: ${productsAdded} naye add hue (${products.length - productsAdded} pehle se the).`);

  // Admin account
  const admin = readJson('admin.json', null);
  if (admin) {
    const adminCol = await getCollection('admin');
    const exists = await adminCol.findOne({});
    if (!exists) {
      await adminCol.insertOne(admin);
      console.log('✅ Admin account migrate ho gaya.');
    } else {
      console.log('ℹ️  Admin account pehle se database me hai, skip kiya.');
    }
  }

  // Inquiries
  const inquiries = readJson('inquiries.json', []);
  if (inquiries.length) {
    const inquiriesCol = await getCollection('inquiries');
    let inquiriesAdded = 0;
    for (const i of inquiries) {
      const exists = await inquiriesCol.findOne({ id: i.id });
      if (exists) continue;
      await inquiriesCol.insertOne(i);
      inquiriesAdded++;
    }
    console.log(`✅ Inquiries migrated: ${inquiriesAdded} naye add hue.`);
  }

  console.log('\n🎉 Migration complete! Ab aap is script ko dobara chalane ki zaroorat nahi.');
  const client = await getClientPromise();
  await client.close();
  process.exit(0);
}

migrate().catch(err => {
  console.error('Migration me error aaya:', err);
  process.exit(1);
});
