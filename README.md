# 🧵 Bunkar Rugs & Carpets — Website + Admin Panel

Rug/carpet business ke liye complete website: responsive public-facing site + ek admin panel jaha se aap rugs add/edit/delete kar sakte hain. Jo bhi admin panel me daalenge, wo turant website par show hoga.

## Kya kya mila hai isme

- **Public Website** (`/`) — Hero section, rug collection (filter + search), about/process section, contact/enquiry form
- **Admin Panel** (`/admin`) — Login-protected dashboard: rugs add/edit/delete (image upload ke saath), customer inquiries dekhna, password change
- **Backend** — Node.js + Express, JSON file based storage (koi database install karne ki zaroorat nahi)
- Fully responsive — mobile, tablet, desktop sab par sahi dikhega

## Setup Karne Ka Tarika

### 1. Node.js install karein
Agar pehle se nahi hai to [nodejs.org](https://nodejs.org) se Node.js (v16+) install karein.

### 2. Dependencies install karein
Project folder me terminal khol kar ye command chalayein:

```bash
npm install
```

### 3. Environment file banayein
`.env.example` file ko copy karke `.env` naam se save karein:

```bash
cp .env.example .env
```

Chahe to `.env` file me `ADMIN_USERNAME` aur `ADMIN_PASSWORD` change kar sakte hain (pehli baar server start hone par ye credentials use honge).

### 4. Server start karein

```bash
npm start
```

Terminal me ye dikhega:
```
🧵 Rug & Carpet website chal raha hai: http://localhost:3000
🔐 Admin panel yaha hai: http://localhost:3000/admin
```

### 5. Browser me kholein
- **Website:** http://localhost:3000
- **Admin Panel:** http://localhost:3000/admin
  - Default login — Username: `admin` | Password: `admin123`
  - Login karne ke baad **Settings** tab se password turant change kar lein.

## Rug Add Karna

1. Admin panel me login karein
2. "+ Naya Rug Add Karein" button par click karein
3. Naam, category, price, size, material, color, description bharein aur ek image upload karein
4. "Save Karein" par click karein — rug turant website par live dikhega

## Folder Structure

```
rug-carpet-website/
├── server.js              # Main Express server
├── routes/                # API routes (auth, products, inquiries)
├── middleware/             # Admin auth middleware
├── utils/db.js             # JSON file read/write helper
├── data/                   # products.json, inquiries.json, admin.json (auto-created)
├── public/
│   ├── index.html          # Public website
│   ├── admin/               # Admin login + dashboard HTML
│   ├── css/                 # Stylesheets
│   ├── js/                  # Frontend JS (main.js, admin.js)
│   ├── img/                  # Sample rug images (SVG)
│   └── uploads/               # Admin-uploaded rug images save hoti hain yaha
```

## Deployment (Live Karne Ke Liye)

Ye website kisi bhi Node.js hosting par deploy ho sakti hai:
- **Render.com**, **Railway.app**, **Hostinger VPS**, ya koi bhi VPS jaha Node.js chal sake
- Deploy karte waqt `.env` file me `SESSION_SECRET` ko ek strong random string se replace karein
- Domain point karne ke baad `PORT` environment variable host khud set kar dega, code me already handle hai

## Important Notes

- Data `data/` folder ki JSON files me store hota hai — chhote/medium business ke liye kaafi hai. Agar business bahut bada ho jaaye to future me MySQL/MongoDB me migrate kiya ja sakta hai.
- Uploaded images `public/uploads/` folder me save hoti hain — server migrate karte waqt ye folder bhi copy karna na bhoolein.
- Password hashing bcrypt se hoti hai — plain text me kahin store nahi hota.

Koi bhi dikkat aaye to `server.js` aur `routes/` folder check karein — code me Hindi/English comments diye gaye hain.
