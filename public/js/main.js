document.getElementById('year').textContent = new Date().getFullYear();

// Mobile nav toggle
const navToggle = document.getElementById('navToggle');
const navLinks = document.getElementById('navLinks');
navToggle.addEventListener('click', () => navLinks.classList.toggle('mobile-open'));
navLinks.querySelectorAll('a').forEach(a => a.addEventListener('click', () => navLinks.classList.remove('mobile-open')));

let allProducts = [];
let activeCategory = 'All';
let activeSearch = '';

const productGrid = document.getElementById('productGrid');
const filterBar = document.getElementById('filterBar');
const searchInput = document.getElementById('searchInput');
const searchBtn = document.getElementById('searchBtn');

function formatPrice(n) {
  if (n === undefined || n === null || n === '' || Number(n) === 0) return '';
  return Number(n).toLocaleString('en-IN');
}

function renderCategories(categories) {
  // remove old category chips (keep "All" and search box)
  filterBar.querySelectorAll('.chip[data-dynamic]').forEach(el => el.remove());
  const searchBox = filterBar.querySelector('.search-box');
  categories.forEach(cat => {
    const btn = document.createElement('button');
    btn.className = 'chip';
    btn.dataset.cat = cat;
    btn.dataset.dynamic = 'true';
    btn.textContent = cat;
    btn.addEventListener('click', () => {
      activeCategory = cat;
      updateActiveChip();
      renderProducts();
    });
    filterBar.insertBefore(btn, searchBox);
  });
}

function updateActiveChip() {
  filterBar.querySelectorAll('.chip').forEach(chip => {
    chip.classList.toggle('active', chip.dataset.cat === activeCategory);
  });
}

filterBar.querySelector('.chip[data-cat="All"]').addEventListener('click', () => {
  activeCategory = 'All';
  updateActiveChip();
  renderProducts();
});

function renderProducts() {
  let list = allProducts;
  if (activeCategory !== 'All') {
    list = list.filter(p => p.category === activeCategory);
  }
  if (activeSearch.trim()) {
    const q = activeSearch.toLowerCase();
    list = list.filter(p =>
      p.name.toLowerCase().includes(q) ||
      p.category.toLowerCase().includes(q) ||
      (p.description || '').toLowerCase().includes(q)
    );
  }

  if (!list.length) {
    productGrid.innerHTML = '<div class="empty-state">Koi rug nahi mila. Dusri category try karein.</div>';
    return;
  }

  productGrid.innerHTML = list.map(p => `
    <article class="product-card" data-id="${p.id}">
      <div class="product-media">
        ${p.featured ? '<span class="badge">Featured</span>' : ''}
        ${!p.inStock ? '<span class="badge out">Out of Stock</span>' : ''}
        <img src="${p.image}" alt="${escapeHtml(p.name)}" loading="lazy">
      </div>
      <div class="product-info">
        <span class="product-cat">${escapeHtml(p.category)}</span>
        <h3>${escapeHtml(p.name)}</h3>
        <div class="product-meta">${escapeHtml(p.size || '')}${p.size && p.material ? ' · ' : ''}${escapeHtml(p.material || '')}</div>
        <div class="product-footer">
          ${formatPrice(p.price) ? `<span class="price">${formatPrice(p.price)}</span>` : '<span></span>'}
          <button class="view-btn" data-view="${p.id}">Details Dekhein</button>
        </div>
      </div>
      <div class="tassel-row">${'<span></span>'.repeat(12)}</div>
    </article>
  `).join('');

  productGrid.querySelectorAll('[data-view]').forEach(btn => {
    btn.addEventListener('click', () => openModal(btn.dataset.view));
  });
  productGrid.querySelectorAll('.product-media img').forEach(img => {
    img.addEventListener('click', () => {
      const id = img.closest('.product-card').dataset.id;
      openModal(id);
    });
  });
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

async function loadProducts() {
  try {
    const res = await fetch('/api/products');
    allProducts = await res.json();
    document.getElementById('statCount').textContent = allProducts.length + '+';
    const categories = [...new Set(allProducts.map(p => p.category))];
    renderCategories(categories);
    renderProducts();
  } catch (err) {
    productGrid.innerHTML = '<div class="empty-state">Rugs load nahi ho paaye. Page refresh karein.</div>';
  }
}

searchBtn.addEventListener('click', () => {
  activeSearch = searchInput.value;
  renderProducts();
});
searchInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    activeSearch = searchInput.value;
    renderProducts();
  }
});

// ============ Product Modal ============
const modalOverlay = document.getElementById('modalOverlay');
const modalBox = document.getElementById('modalBox');

function openModal(id) {
  const p = allProducts.find(x => x.id === id);
  if (!p) return;

  modalBox.innerHTML = `
    <button class="modal-close" id="modalClose">✕</button>
    <div class="modal-img"><img src="${p.image}" alt="${escapeHtml(p.name)}"></div>
    <div class="modal-body">
      <span class="product-cat">${escapeHtml(p.category)}</span>
      <h2>${escapeHtml(p.name)}</h2>
      <div class="modal-specs">
        <div><span>Size</span><b>${escapeHtml(p.size || '—')}</b></div>
        <div><span>Material</span><b>${escapeHtml(p.material || '—')}</b></div>
        <div><span>Color</span><b>${escapeHtml(p.color || '—')}</b></div>
        <div><span>Availability</span><b>${p.inStock ? 'In Stock' : 'Out of Stock'}</b></div>
      </div>
      ${formatPrice(p.price) ? `<div class="price">${formatPrice(p.price)}</div>` : ''}
      <p class="desc">${escapeHtml(p.description || '')}</p>
      <button class="btn btn-dark" id="enquireBtn">Is Rug Ke Liye Enquiry Karein</button>
    </div>
  `;

  document.getElementById('modalClose').addEventListener('click', closeModal);
  document.getElementById('enquireBtn').addEventListener('click', () => {
    closeModal();
    document.querySelector('#contact').scrollIntoView({ behavior: 'smooth' });
    document.getElementById('cMsg').value = `Mujhe "${p.name}" rug ke baare me jaankari chahiye.`;
    window.__enquiryProduct = p.name;
  });

  modalOverlay.classList.add('open');
  document.body.style.overflow = 'hidden';
}

function closeModal() {
  modalOverlay.classList.remove('open');
  document.body.style.overflow = '';
}
modalOverlay.addEventListener('click', (e) => {
  if (e.target === modalOverlay) closeModal();
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeModal();
});

// ============ Contact Form ============
const contactForm = document.getElementById('contactForm');
const formMsg = document.getElementById('formMsg');

contactForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  formMsg.textContent = '';
  formMsg.className = 'form-msg';

  const payload = {
    name: document.getElementById('cName').value.trim(),
    phone: document.getElementById('cPhone').value.trim(),
    email: document.getElementById('cEmail').value.trim(),
    message: document.getElementById('cMsg').value.trim(),
    productName: window.__enquiryProduct || ''
  };

  if (!payload.name || !payload.phone) {
    formMsg.textContent = 'Naam aur phone number zaroori hain.';
    formMsg.classList.add('error');
    return;
  }

  try {
    const res = await fetch('/api/inquiries', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Kuch galat ho gaya.');

    formMsg.textContent = 'Dhanyawaad! Hum jald hi aapse sampark karenge.';
    formMsg.classList.add('success');
    contactForm.reset();
    window.__enquiryProduct = '';
  } catch (err) {
    formMsg.textContent = err.message;
    formMsg.classList.add('error');
  }
});

loadProducts();
