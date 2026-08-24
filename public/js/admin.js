// ===== Auth guard =====
async function checkAuth() {
  const res = await fetch('/api/auth/check');
  const data = await res.json();
  if (!data.loggedIn) {
    window.location.href = '/admin/login.html';
  }
}
checkAuth();

document.getElementById('logoutBtn').addEventListener('click', async () => {
  await fetch('/api/auth/logout', { method: 'POST' });
  window.location.href = '/admin/login.html';
});

// ===== Toast helper =====
function showToast(msg, isError = false) {
  const toast = document.getElementById('toast');
  toast.textContent = msg;
  toast.className = 'toast show' + (isError ? ' error' : '');
  setTimeout(() => toast.classList.remove('show'), 3200);
}

// ===== Tab switching =====
const tabButtons = document.querySelectorAll('.tab-btn');
const tabs = {
  products: document.getElementById('tab-products'),
  inquiries: document.getElementById('tab-inquiries'),
  settings: document.getElementById('tab-settings')
};
tabButtons.forEach(btn => {
  btn.addEventListener('click', () => {
    tabButtons.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    Object.keys(tabs).forEach(key => {
      tabs[key].style.display = key === btn.dataset.tab ? 'block' : 'none';
    });
    if (btn.dataset.tab === 'inquiries') loadInquiries();
  });
});

// ===== Products =====
let products = [];

function formatPrice(n) {
  if (n === undefined || n === null || n === '' || Number(n) === 0) return '—';
  return '₹' + Number(n).toLocaleString('en-IN');
}

async function loadProducts() {
  const res = await fetch('/api/products');
  products = await res.json();
  renderProductsTable();
  renderStats();
  renderCategoryDatalist();
}

function renderStats() {
  document.getElementById('statTotal').textContent = products.length;
  document.getElementById('statFeatured').textContent = products.filter(p => p.featured).length;
  document.getElementById('statOut').textContent = products.filter(p => !p.inStock).length;
}

function renderCategoryDatalist() {
  const list = document.getElementById('categoryList');
  const categories = [...new Set(products.map(p => p.category))];
  list.innerHTML = categories.map(c => `<option value="${c}">`).join('');
}

function renderProductsTable() {
  const tbody = document.getElementById('productsTableBody');
  if (!products.length) {
    tbody.innerHTML = `<tr class="empty-row"><td colspan="5">Abhi tak koi rug add nahi hua. "+ Naya Rug Add Karein" par click karein.</td></tr>`;
    return;
  }
  tbody.innerHTML = products.map(p => `
    <tr>
      <td>
        <div class="prod-name-cell">
          <img src="${p.image}" class="prod-thumb" alt="">
          <div>
            <div style="font-weight:600;">${escapeHtml(p.name)}</div>
            <div style="font-size:12px; color:rgba(43,38,32,0.5);">${escapeHtml(p.size || '')}</div>
          </div>
        </div>
      </td>
      <td>${escapeHtml(p.category)}</td>
      <td>${formatPrice(p.price)}</td>
      <td>
        <span class="pill ${p.inStock ? 'in' : 'out'}">${p.inStock ? 'In Stock' : 'Out of Stock'}</span>
        ${p.featured ? '<span class="pill featured">Featured</span>' : ''}
      </td>
      <td>
        <div class="row-actions">
          <button class="icon-btn" data-edit="${p.id}" title="Edit">✏️</button>
          <button class="icon-btn danger" data-delete="${p.id}" title="Delete">🗑️</button>
        </div>
      </td>
    </tr>
  `).join('');

  tbody.querySelectorAll('[data-edit]').forEach(btn => {
    btn.addEventListener('click', () => openDrawer(btn.dataset.edit));
  });
  tbody.querySelectorAll('[data-delete]').forEach(btn => {
    btn.addEventListener('click', () => deleteProduct(btn.dataset.delete));
  });
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str || '';
  return div.innerHTML;
}

async function deleteProduct(id) {
  const p = products.find(x => x.id === id);
  if (!confirm(`Kya aap "${p.name}" ko delete karna chahte hain?`)) return;
  try {
    const res = await fetch(`/api/products/${id}`, { method: 'DELETE' });
    if (!res.ok) throw new Error('Delete fail ho gaya.');
    showToast('Rug delete ho gaya.');
    loadProducts();
  } catch (err) {
    showToast(err.message, true);
  }
}

// ===== Drawer (add/edit form) =====
const drawerOverlay = document.getElementById('drawerOverlay');
const productForm = document.getElementById('productForm');
const drawerTitle = document.getElementById('drawerTitle');
const imgPreview = document.getElementById('imgPreview');

document.getElementById('addProductBtn').addEventListener('click', () => openDrawer());
document.getElementById('cancelDrawerBtn').addEventListener('click', closeDrawer);
drawerOverlay.addEventListener('click', (e) => { if (e.target === drawerOverlay) closeDrawer(); });

function openDrawer(id) {
  productForm.reset();
  imgPreview.style.display = 'none';
  document.getElementById('productId').value = '';

  if (id) {
    const p = products.find(x => x.id === id);
    drawerTitle.textContent = 'Rug Edit Karein';
    document.getElementById('productId').value = p.id;
    document.getElementById('fName').value = p.name;
    document.getElementById('fCategory').value = p.category;
    document.getElementById('fPrice').value = p.price;
    document.getElementById('fSize').value = p.size || '';
    document.getElementById('fColor').value = p.color || '';
    document.getElementById('fMaterial').value = p.material || '';
    document.getElementById('fDescription').value = p.description || '';
    document.getElementById('fFeatured').checked = !!p.featured;
    document.getElementById('fInStock').checked = !!p.inStock;
    imgPreview.src = p.image;
    imgPreview.style.display = 'block';
  } else {
    drawerTitle.textContent = 'Naya Rug Add Karein';
    document.getElementById('fInStock').checked = true;
  }

  drawerOverlay.classList.add('open');
}

function closeDrawer() {
  drawerOverlay.classList.remove('open');
}

document.getElementById('fImage').addEventListener('change', (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (ev) => {
    imgPreview.src = ev.target.result;
    imgPreview.style.display = 'block';
  };
  reader.readAsDataURL(file);
});

productForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const id = document.getElementById('productId').value;
  const saveBtn = document.getElementById('saveBtn');
  saveBtn.disabled = true;
  saveBtn.textContent = 'Saving...';

  const formData = new FormData();
  formData.append('name', document.getElementById('fName').value.trim());
  formData.append('category', document.getElementById('fCategory').value.trim());
  formData.append('price', document.getElementById('fPrice').value);
  formData.append('size', document.getElementById('fSize').value.trim());
  formData.append('color', document.getElementById('fColor').value.trim());
  formData.append('material', document.getElementById('fMaterial').value.trim());
  formData.append('description', document.getElementById('fDescription').value.trim());
  formData.append('featured', document.getElementById('fFeatured').checked);
  formData.append('inStock', document.getElementById('fInStock').checked);
  const imageFile = document.getElementById('fImage').files[0];
  if (imageFile) formData.append('image', imageFile);

  try {
    const url = id ? `/api/products/${id}` : '/api/products';
    const method = id ? 'PUT' : 'POST';
    const res = await fetch(url, { method, body: formData });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Save fail ho gaya.');

    showToast(id ? 'Rug update ho gaya!' : 'Naya rug add ho gaya!');
    closeDrawer();
    loadProducts();
  } catch (err) {
    showToast(err.message, true);
  } finally {
    saveBtn.disabled = false;
    saveBtn.textContent = 'Save Karein';
  }
});

// ===== Inquiries =====
async function loadInquiries() {
  const tbody = document.getElementById('inquiriesTableBody');
  try {
    const res = await fetch('/api/inquiries');
    const inquiries = await res.json();

    document.getElementById('statInquiries').textContent = inquiries.filter(i => !i.read).length;

    if (!inquiries.length) {
      tbody.innerHTML = `<tr class="empty-row"><td colspan="5">Abhi tak koi inquiry nahi aayi.</td></tr>`;
      return;
    }

    tbody.innerHTML = inquiries.map(i => `
      <tr>
        <td style="font-weight:600;">${escapeHtml(i.name)} ${!i.read ? '<span class="pill featured">Naya</span>' : ''}</td>
        <td>${escapeHtml(i.phone)}${i.email ? '<br><span style="font-size:12px;color:rgba(43,38,32,0.5);">' + escapeHtml(i.email) + '</span>' : ''}</td>
        <td style="max-width:260px;">${escapeHtml(i.message || '—')}${i.productName ? '<br><span style="font-size:12px;color:var(--red);">Re: ' + escapeHtml(i.productName) + '</span>' : ''}</td>
        <td style="font-size:12.5px; color:rgba(43,38,32,0.55);">${new Date(i.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</td>
        <td>
          <div class="row-actions">
            ${!i.read ? `<button class="icon-btn" data-read="${i.id}" title="Mark as read">✔️</button>` : ''}
            <button class="icon-btn danger" data-del-inquiry="${i.id}" title="Delete">🗑️</button>
          </div>
        </td>
      </tr>
    `).join('');

    tbody.querySelectorAll('[data-read]').forEach(btn => {
      btn.addEventListener('click', async () => {
        await fetch(`/api/inquiries/${btn.dataset.read}/read`, { method: 'PATCH' });
        loadInquiries();
      });
    });
    tbody.querySelectorAll('[data-del-inquiry]').forEach(btn => {
      btn.addEventListener('click', async () => {
        if (!confirm('Is inquiry ko delete karein?')) return;
        await fetch(`/api/inquiries/${btn.dataset.delInquiry}`, { method: 'DELETE' });
        loadInquiries();
      });
    });
  } catch (err) {
    tbody.innerHTML = `<tr class="empty-row"><td colspan="5">Inquiries load nahi ho paayi.</td></tr>`;
  }
}

// ===== Settings: change password =====
document.getElementById('passwordForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const alertBox = document.getElementById('settingsAlert');
  alertBox.innerHTML = '';
  const currentPassword = document.getElementById('currentPassword').value;
  const newPassword = document.getElementById('newPassword').value;

  try {
    const res = await fetch('/api/auth/change-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ currentPassword, newPassword })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Update fail ho gaya.');
    alertBox.innerHTML = '<div class="alert success">Password successfully update ho gaya!</div>';
    e.target.reset();
  } catch (err) {
    alertBox.innerHTML = `<div class="alert error">${err.message}</div>`;
  }
});

// ===== Init =====
loadProducts();
loadInquiries();
