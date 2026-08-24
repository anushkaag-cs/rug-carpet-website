const fs = require('fs');
const path = require('path');

const DATA_DIR = path.join(__dirname, '..', 'data');

function ensureFile(fileName, defaultContent) {
  const filePath = path.join(DATA_DIR, fileName);
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(filePath)) {
    fs.writeFileSync(filePath, JSON.stringify(defaultContent, null, 2));
  }
  return filePath;
}

function readData(fileName, defaultContent = []) {
  const filePath = ensureFile(fileName, defaultContent);
  try {
    const raw = fs.readFileSync(filePath, 'utf-8');
    return JSON.parse(raw || JSON.stringify(defaultContent));
  } catch (err) {
    console.error(`Error reading ${fileName}:`, err.message);
    return defaultContent;
  }
}

function writeData(fileName, data) {
  const filePath = ensureFile(fileName, []);
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
  return data;
}

module.exports = { readData, writeData, ensureFile, DATA_DIR };
