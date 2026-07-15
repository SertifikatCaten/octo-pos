let token = localStorage.getItem('token');
let user = null;
try { user = JSON.parse(localStorage.getItem('user') || '{}'); } catch(e){}

let cart = [];
let produkList = [];
let orderCounter = 1;
let customerData = { nama: '', meja: '', itemTambahan: '', biayaTambahan: 0 };
let isDraftMode = false;
let selectedPaymentMethod = null;
let currentDiscount = { type: 'persen', value: 0 };
let kodePromoAktif = null;

const TAX_RATE = 0.1;
const SERVICE_RATE = 0.05;
let pendingModifierProduct = null;
let editingCartIndex = null;
let lastTransaction = null;

// ========== DATA PROMO CONTOH ==========
const promoList = [
    { kode: 'DISC10', diskon: 10, tipe: 'persen' },
    { kode: 'HEMAT5', diskon: 5000, tipe: 'rupiah' }
];

// ========== GAMBAR PLACEHOLDER ==========
function createPlaceholderImage(text, bgColor = '#1769C6', width = 160, height = 100) {
  const canvas = document.createElement('canvas');
  canvas.width = width; canvas.height = height;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = bgColor; ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = '#FFFFFF'; ctx.font = 'bold 14px Montserrat, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const words = text.split(' ');
  let lines = []; let currentLine = words[0];
  for (let i = 1; i < words.length; i++) {
    const testLine = currentLine + ' ' + words[i];
    if (ctx.measureText(testLine).width < width - 16) { currentLine = testLine; }
    else { lines.push(currentLine); currentLine = words[i]; }
  }
  lines.push(currentLine);
  const lineHeight = 18; const startY = height/2 - ((lines.length-1)*lineHeight)/2;
  lines.forEach((line, idx) => { ctx.fillText(line, width/2, startY + idx*lineHeight); });
  return canvas.toDataURL('image/png');
}

const categoryColors = { 'makanan':'#D97706', 'minuman':'#0891B2', 'snack':'#7C3AED', 'rokok':'#4B5563', 'default':'#1769C6' };
function getProductImageHTML(p) {
  if (p.gambar) return `<img src="${p.gambar}" alt="${p.nama}" style="width:100%; height:100%; object-fit:cover; border-radius:12px;">`;
  const bgColor = categoryColors[p.kategori] || categoryColors['default'];
  const imgSrc = createPlaceholderImage(p.nama, bgColor);
  return `<img src="${imgSrc}" alt="${p.nama}" style="width:100%; height:100%; object-fit:cover; border-radius:12px;">`;
}

// ========== TOGGLE SIDEBAR ==========
document.getElementById('toggleSidebarBtn').addEventListener('click', function() {
    const sidebar = document.getElementById('sidebar');
    sidebar.classList.toggle('collapsed');
    updateGridColumns();
});

// ========== LOGOUT ==========
document.getElementById('logoutSidebar').addEventListener('click', (e) => {
    e.preventDefault();
    localStorage.clear();
    window.location.href = '/login.html';
});

document.getElementById('refreshBtn').addEventListener('click', loadProduk);

// ========== TOAST MODERN ==========
function showToast(pesan, type = 'sukses') {
    document.querySelectorAll('.toast-container-top, .toast-container').forEach(el => el.remove());
    const container = document.createElement('div');
    container.className = 'toast-container-top';
    container.style.position = 'fixed';
    container.style.top = '24px';
    container.style.left = '50%';
    container.style.transform = 'translateX(-50%)';
    container.style.zIndex = '99999';
    container.style.display = 'flex';
    container.style.flexDirection = 'column';
    container.style.alignItems = 'center';
    container.style.gap = '8px';
    const toast = document.createElement('div');
    toast.className = 'toast-modern';
    const icon = type === 'error' ? 'fa-circle-exclamation' : 'fa-circle-check';
    const bgColor = type === 'error' ? '#DC2626' : '#10B981';
    toast.style.background = bgColor;
    toast.style.color = '#FFFFFF';
    toast.style.padding = '12px 24px';
    toast.style.borderRadius = '12px';
    toast.style.display = 'flex';
    toast.style.alignItems = 'center';
    toast.style.gap = '10px';
    toast.style.fontSize = '14px';
    toast.style.fontWeight = '600';
    toast.style.boxShadow = '0 10px 25px rgba(0,0,0,0.2)';
    toast.style.backdropFilter = 'blur(8px)';
    toast.style.animation = 'slideDown 0.3s ease-out';
    toast.style.maxWidth = '90vw';
    toast.innerHTML = `<i class="fas ${icon}" style="font-size:18px;"></i> ${pesan}`;
    container.appendChild(toast);
    document.body.appendChild(container);
    setTimeout(() => {
        toast.style.animation = 'slideUp 0.3s ease-in forwards';
        setTimeout(() => container.remove(), 300);
    }, 3000);
}

// ========== LOAD PRODUK ==========
async function loadProduk() {
    const grid = document.getElementById('produkGrid');
    grid.innerHTML = '<div style="text-align:center;padding:40px;">Memuat...</div>';
    if (!token) { grid.innerHTML = '<p style="text-align:center;color:red;">Silakan login</p>'; return; }
    try {
        const res = await fetch('/api/products', { headers: { 'Authorization': `Bearer ${token}` } });
        if (!res.ok) throw new Error('Unauthorized');
        const data = await res.json(); produkList = data.products || [];
    } catch(e) { produkList = []; }
    document.getElementById('produkCount').textContent = `(${produkList.length} Items)`;
    renderProdukGrid('semua'); updateGridColumns();
}

// ========== RENDER GRID ==========
function renderProdukGrid(kategori) {
    const grid = document.getElementById('produkGrid');
    const filtered = kategori === 'semua' ? produkList : produkList.filter(p => p.kategori === kategori);
    if (!filtered.length) { grid.innerHTML = '<p style="text-align:center;color:#1F2937;">Tidak ada produk</p>'; return; }
    let html = '';
    filtered.forEach(p => {
        html += `<div class="product-card" data-id="${p.id}" data-nama="${p.nama.replace(/'/g, "\\'")}" data-harga="${p.harga}" data-stok="${p.stok}">
            <div class="product-img">${getProductImageHTML(p)}</div>
            <div class="product-name">${p.nama}</div>
            <div class="product-desc">${p.stok > 0 ? 'Tersedia' : 'Habis'}</div>
            <div class="product-price">Rp ${Number(p.harga).toLocaleString('id-ID')}</div>
            <div class="product-footer"><span><i class="fas fa-star"></i> ${p.stok > 0 ? 'Ready' : 'Habis'}</span><span>Stok: ${p.stok}</span></div>
        </div>`;
    });
    grid.innerHTML = html; updateGridColumns();
}

// ========== EVENT PRODUK & NOTIFIKASI STOK ==========
document.getElementById('produkGrid').addEventListener('click', (e) => {
    const card = e.target.closest('.product-card');
    if (card) {
        const {id} = card.dataset;
        const product = produkList.find(p => p.id === id);
        if (product) {
            if (product.stok > 0 && product.stok <= 5) {
                showToast(`Stok ${product.nama} tinggal ${product.stok}`, 'error');
            }
            tambahKeCartDenganModifier(product);
        }
    }
});

// ========== SEARCH ==========
document.getElementById('searchInput').addEventListener('input', (e) => {
    const kw = e.target.value.toLowerCase();
    const filtered = produkList.filter(p => p.nama.toLowerCase().includes(kw));
    const grid = document.getElementById('produkGrid');
    if (!filtered.length) { grid.innerHTML = '<p style="text-align:center;color:#1F2937;">Tidak ditemukan</p>'; return; }
    let html = '';
    filtered.forEach(p => {
        html += `<div class="product-card" data-id="${p.id}" data-nama="${p.nama.replace(/'/g, "\\'")}" data-harga="${p.harga}" data-stok="${p.stok}">
            <div class="product-img">${getProductImageHTML(p)}</div>
            <div class="product-name">${p.nama}</div>
            <div class="product-desc">${p.stok > 0 ? 'Tersedia' : 'Habis'}</div>
            <div class="product-price">Rp ${Number(p.harga).toLocaleString('id-ID')}</div>
            <div class="product-footer"><span><i class="fas fa-star"></i> ${p.stok > 0 ? 'Ready' : 'Habis'}</span><span>Stok: ${p.stok}</span></div>
        </div>`;
    });
    grid.innerHTML = html; updateGridColumns();
});

// ========== KATEGORI ==========
document.getElementById('kategoriContainer').addEventListener('click', (e) => {
    const btn = e.target.closest('.cat-card');
    if (btn) {
        document.querySelectorAll('#kategoriContainer .cat-card').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        const teks = btn.textContent.trim().toLowerCase();
        const map = { 'semua':'semua', 'kopi':'kopi', 'susu':'susu', 'makanan':'makanan', 'lainnya':'lainnya' };
        renderProdukGrid(map[teks.split(' ')[0]] || 'semua');
    }
});

// ========== MODIFIER (POPUP LEBAR) ==========
function tambahKeCartDenganModifier(product) {
    if (product.stok <= 0) { showToast('Stok habis!', 'error'); return; }

    const lsKey = `produk_${product.id}_modifier`;
    let raw = localStorage.getItem(lsKey);
    let itemTambahanArray = [];

    if (raw) {
        try {
            const parsed = JSON.parse(raw);
            if (Array.isArray(parsed) && parsed.length > 0) {
                if (typeof parsed[0] === 'object' && parsed[0].nama !== undefined) {
                    itemTambahanArray = parsed;
                } else {
                    itemTambahanArray = parsed.map(nama => ({ nama: nama, harga: 0 }));
                }
            }
        } catch (e) {
            itemTambahanArray = raw.split(',').map(s => s.trim()).filter(s => s).map(nama => ({ nama, harga: 0 }));
        }
    } else if (product.item_tambahan) {
        itemTambahanArray = product.item_tambahan.split(',').map(s => s.trim()).filter(s => s).map(nama => ({ nama, harga: 0 }));
    }

    itemTambahanArray = itemTambahanArray.filter(item => item.nama && item.nama.trim() !== '');

    if (itemTambahanArray.length === 0) {
        tambahKeCartBiasa(product);
        return;
    }

    pendingModifierProduct = product;

    let optionsHTML = '<option value="">Tidak ada tambahan</option>';
    itemTambahanArray.forEach(item => {
        const hargaText = item.harga > 0 ? ` (+Rp ${item.harga.toLocaleString('id-ID')})` : '';
        if (item.nama.toLowerCase().includes('pedas')) {
            optionsHTML += `<option value="Level Pedas|Sedang">Level Pedas (Sedang)</option>`;
            optionsHTML += `<option value="Level Pedas|Pedas">Level Pedas (Pedas)</option>`;
            optionsHTML += `<option value="Level Pedas|Sangat Pedas">Level Pedas (Sangat Pedas)</option>`;
        } else {
            optionsHTML += `<option value="${item.nama}" data-harga="${item.harga}">${item.nama}${hargaText}</option>`;
        }
    });

    const productImageHTML = getProductImageHTML(product);

    let modifierHTML = `
        <div class="modifier-header">
            <div class="modifier-img">${productImageHTML}</div>
            <div class="modifier-title">
                <h3>${product.nama}</h3>
                <div class="modifier-price">Rp ${product.harga.toLocaleString('id-ID')}</div>
                <div class="modifier-stock">Stok: ${product.stok}</div>
            </div>
        </div>

        <div class="modifier-grid">
            <div class="form-group">
                <label>Pilih Varian / Tambahan</label>
                <select id="modVarian" class="modifier-select">${optionsHTML}</select>
            </div>
            <div class="form-group">
                <label>Jumlah</label>
                <div class="qty-control">
                    <button type="button" id="modQtyMinus">−</button>
                    <span id="modQtyDisplay">1</span>
                    <button type="button" id="modQtyPlus">+</button>
                </div>
            </div>
            <div class="form-group">
                <label>Diskon Per Item (Rp)</label>
                <input type="number" id="modItemDiscount" value="0" min="0">
            </div>
            <div class="form-group">
                <label>Catatan</label>
                <input type="text" id="modCatatan" placeholder="Contoh: kurang gula, tanpa es">
            </div>
        </div>

        <div class="modifier-summary">
            <div class="summary-row"><span>Harga Dasar</span><span id="modPriceBase">Rp ${product.harga.toLocaleString('id-ID')}</span></div>
            <div class="summary-row"><span>Tambahan Varian</span><span id="modPriceVarian">Rp 0</span></div>
            <div class="summary-row"><span>Diskon Item</span><span id="modDiscountDisplay">- Rp 0</span></div>
            <div class="summary-row total"><span>Subtotal</span><span id="modSubtotal">Rp ${product.harga.toLocaleString('id-ID')}</span></div>
        </div>
        <button class="btn-simpan" id="btnAddWithModifier" style="margin-top:16px;">Tambahkan</button>
    `;

    const modalBox = document.querySelector('#modalModifier .modal-box');
    if (modalBox) {
        modalBox.classList.add('modifier-box');
        modalBox.style.width = '800px';
        modalBox.style.maxHeight = 'none';
        modalBox.style.overflowY = 'visible';
    }

    document.getElementById('modifierOptions').innerHTML = modifierHTML;
    document.getElementById('modalModifier').classList.add('active');

    let currentQty = 1;
    const qtyDisplay = document.getElementById('modQtyDisplay');
    const updateQtyDisplay = () => { qtyDisplay.textContent = currentQty; updateSummary(); window._modifierQty = currentQty; };

    document.getElementById('modQtyPlus').addEventListener('click', () => {
        if (currentQty < (product.stok || 999)) { currentQty++; updateQtyDisplay(); }
        else showToast('Stok tidak mencukupi!', 'error');
    });
    document.getElementById('modQtyMinus').addEventListener('click', () => {
        if (currentQty > 1) { currentQty--; updateQtyDisplay(); }
    });

    const varianSelect = document.getElementById('modVarian');
    const discountInput = document.getElementById('modItemDiscount');

    function updateSummary() {
        const basePrice = product.harga;
        let varianPrice = 0;
        const selectedValue = varianSelect.value;
        if (selectedValue && selectedValue !== '') {
            if (!selectedValue.startsWith('Level Pedas|')) {
                const selectedOption = varianSelect.options[varianSelect.selectedIndex];
                varianPrice = parseInt(selectedOption.dataset.harga) || 0;
            }
        }
        const discount = parseInt(discountInput.value) || 0;
        const totalPerItem = basePrice + varianPrice - discount;
        const subtotal = totalPerItem * currentQty;

        document.getElementById('modPriceBase').textContent = `Rp ${basePrice.toLocaleString('id-ID')}`;
        document.getElementById('modPriceVarian').textContent = `Rp ${varianPrice.toLocaleString('id-ID')}`;
        document.getElementById('modDiscountDisplay').textContent = `- Rp ${discount.toLocaleString('id-ID')}`;
        document.getElementById('modSubtotal').textContent = `Rp ${subtotal.toLocaleString('id-ID')}`;
    }

    varianSelect.addEventListener('change', updateSummary);
    discountInput.addEventListener('input', updateSummary);

    window._modifierQty = currentQty;
}

function tambahKeCartBiasa(product) {
    const existing = cart.find(item => item.id === product.id && !item.modifier);
    if (existing) {
        if (existing.qty < product.stok) existing.qty++;
        else showToast('Stok tidak mencukupi!', 'error');
    } else {
        cart.push({
            id: product.id,
            nama: product.nama,
            harga: product.harga,
            gambar: product.gambar,
            qty: 1,
            modifier: null,
            modifierExtra: 0,
            itemDiscount: 0,
            stok: product.stok
        });
    }
    renderCart();
}

// Event delegation untuk tombol Tambahkan (modal modifier)
document.getElementById('modalModifier').addEventListener('click', (e) => {
    if (e.target.id === 'btnAddWithModifier') {
        const product = pendingModifierProduct;
        if (!product) return;

        const varianSelect = document.getElementById('modVarian');
        const discountInput = document.getElementById('modItemDiscount');
        const catatanInput = document.getElementById('modCatatan');

        const selectedValue = varianSelect.value;
        const qty = window._modifierQty || 1;
        const itemDiscount = parseInt(discountInput.value) || 0;
        const catatan = catatanInput ? catatanInput.value.trim() : '';

        const modifier = {};
        let varianPrice = 0;

        if (selectedValue && selectedValue !== '') {
            if (selectedValue.startsWith('Level Pedas|')) {
                const level = selectedValue.split('|')[1];
                modifier['Level Pedas'] = level;
            } else {
                const selectedOption = varianSelect.options[varianSelect.selectedIndex];
                varianPrice = parseInt(selectedOption.dataset.harga) || 0;
                modifier[selectedValue] = true;
            }
        }

        if (catatan) {
            modifier['Catatan'] = catatan;
        }

        const existingIndex = cart.findIndex(item => item.id === product.id && JSON.stringify(item.modifier) === JSON.stringify(modifier));
        if (existingIndex > -1) {
            if (cart[existingIndex].qty + qty <= product.stok) {
                cart[existingIndex].qty += qty;
                cart[existingIndex].itemDiscount = itemDiscount;
                cart[existingIndex].modifierExtra = varianPrice;
            } else {
                showToast('Stok tidak mencukupi!', 'error');
                return;
            }
        } else {
            cart.push({
                id: product.id,
                nama: product.nama,
                harga: product.harga,
                gambar: product.gambar,
                qty: qty,
                modifier: modifier,
                modifierExtra: varianPrice,
                itemDiscount: itemDiscount,
                stok: product.stok
            });
        }

        pendingModifierProduct = null;
        document.getElementById('modalModifier').classList.remove('active');
        renderCart();
    }
});

document.getElementById('modalModifier').addEventListener('click', (e) => {
    if (e.target === document.getElementById('modalModifier')) {
        document.getElementById('modalModifier').classList.remove('active');
        pendingModifierProduct = null;
    }
});

// ========== CART ==========
function renderCart() {
    const container = document.getElementById('cartContainer');
    if (!cart.length) {
        container.innerHTML = '<div class="empty-cart">Keranjang Kosong</div>';
        document.getElementById('subtotal').textContent = '0';
        document.getElementById('diskonDisplay').textContent = '0';
        document.getElementById('tax').textContent = '0';
        document.getElementById('service').textContent = '0';
        document.getElementById('itemTambahanDisplay').textContent = '-';
        document.getElementById('biayaTambahanDisplay').textContent = '0';
        document.getElementById('total').textContent = 'Rp 0';
        return;
    }
    let html = '';
    cart.forEach((item, index) => {
        let imageHTML = '';
        if (item.gambar) imageHTML = `<img src="${item.gambar}" alt="${item.nama}" style="width:100%; height:100%; object-fit:cover; border-radius:12px;">`;
        else imageHTML = `<i class="fas fa-box fa-lg" style="color:#fff;"></i>`;

        let modifierDesc = '';
        if (item.modifier) {
            const keys = Object.keys(item.modifier);
            modifierDesc = keys.map(k => {
                if (k === 'Catatan') return `Catatan: ${item.modifier[k]}`;
                if (typeof item.modifier[k] === 'boolean') return k;
                else return `${k}: ${item.modifier[k]}`;
            }).join(', ');
            if (item.modifierExtra > 0) modifierDesc += ` (+Rp ${item.modifierExtra.toLocaleString('id-ID')})`;
        }
        if (item.itemDiscount > 0) modifierDesc += ` (Diskon -Rp ${item.itemDiscount.toLocaleString('id-ID')})`;

        html += `<div class="order-item" data-index="${index}">
            <div class="oi-img">${imageHTML}</div>
            <div class="oi-info">
                <h5>${item.nama}</h5>
                <small>${modifierDesc ? modifierDesc + ' | ' : ''}Rp ${((item.harga + (item.modifierExtra || 0) - (item.itemDiscount || 0)) * item.qty).toLocaleString('id-ID')}</small>
            </div>
            <div class="oi-qty">
                <button class="minus-btn" data-index="${index}">−</button>
                <span>${item.qty}</span>
                <button class="plus-btn" data-index="${index}">+</button>
            </div>
            <button class="void-item-btn" data-index="${index}" title="Void"><i class="fas fa-trash"></i></button>
        </div>`;
    });
    container.innerHTML = html;

    // Event tombol +/-
    container.querySelectorAll('.plus-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const idx = parseInt(e.target.dataset.index);
            if (cart[idx].qty < (cart[idx].stok || 999)) cart[idx].qty++;
            else showToast('Stok tidak mencukupi!', 'error');
            renderCart();
        });
    });
    container.querySelectorAll('.minus-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const idx = parseInt(e.target.dataset.index);
            if (cart[idx].qty > 1) cart[idx].qty--;
            else cart.splice(idx, 1);
            renderCart();
        });
    });
    container.querySelectorAll('.void-item-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const idx = parseInt(e.target.dataset.index);
            voidItem(idx);
        });
    });

    // Event klik pada item untuk edit
    container.querySelectorAll('.order-item').forEach(itemEl => {
        itemEl.addEventListener('click', (e) => {
            if (e.target.closest('button')) return;
            const index = parseInt(itemEl.dataset.index);
            editCartItem(index);
        });
    });

    updateTotals();
}

// ========== EDIT ITEM CART ==========
function editCartItem(index) {
    const item = cart[index];
    if (!item) return;
    const product = produkList.find(p => p.id === item.id);
    if (!product) {
        showToast('Produk tidak ditemukan', 'error');
        return;
    }

    editingCartIndex = index;

    const lsKey = `produk_${product.id}_modifier`;
    let raw = localStorage.getItem(lsKey);
    let itemTambahanArray = [];
    if (raw) {
        try {
            const parsed = JSON.parse(raw);
            if (Array.isArray(parsed) && parsed.length > 0) {
                itemTambahanArray = parsed.map(i => typeof i === 'object' ? i : { nama: i, harga: 0 });
            }
        } catch(e) {}
    }
    itemTambahanArray = itemTambahanArray.filter(i => i.nama && i.nama.trim() !== '');

    let optionsHTML = '<option value="">Tidak ada tambahan</option>';
    itemTambahanArray.forEach(opt => {
        const hargaText = opt.harga > 0 ? ` (+Rp ${opt.harga.toLocaleString('id-ID')})` : '';
        if (opt.nama.toLowerCase().includes('pedas')) {
            optionsHTML += `<option value="Level Pedas|Sedang">Level Pedas (Sedang)</option>`;
            optionsHTML += `<option value="Level Pedas|Pedas">Level Pedas (Pedas)</option>`;
            optionsHTML += `<option value="Level Pedas|Sangat Pedas">Level Pedas (Sangat Pedas)</option>`;
        } else {
            optionsHTML += `<option value="${opt.nama}" data-harga="${opt.harga}">${opt.nama}${hargaText}</option>`;
        }
    });

    let selectedValue = '';
    if (item.modifier) {
        const keys = Object.keys(item.modifier);
        for (const k of keys) {
            if (k === 'Catatan') continue;
            if (k.startsWith('Level Pedas')) {
                selectedValue = `Level Pedas|${item.modifier[k]}`;
            } else {
                selectedValue = k;
            }
            break;
        }
    }

    const tempDiv = document.createElement('div');
    tempDiv.innerHTML = `<select>${optionsHTML}</select>`;
    const selectEl = tempDiv.querySelector('select');
    if (selectedValue) {
        for (let i = 0; i < selectEl.options.length; i++) {
            if (selectEl.options[i].value === selectedValue) {
                selectEl.options[i].selected = true;
                break;
            }
        }
    }

    const productImageHTML = getProductImageHTML(product);
    const catatanValue = (item.modifier && item.modifier['Catatan']) ? item.modifier['Catatan'] : '';

    const contentHTML = `
        <div class="modifier-header">
            <div class="modifier-img">${productImageHTML}</div>
            <div class="modifier-title">
                <h3>${product.nama}</h3>
                <div class="modifier-price">Rp ${product.harga.toLocaleString('id-ID')}</div>
                <div class="modifier-stock">Stok: ${product.stok}</div>
            </div>
        </div>

        <div class="modifier-grid">
            <div class="form-group">
                <label>Pilih Varian / Tambahan</label>
                <select id="editModVarian" class="modifier-select">${selectEl.innerHTML}</select>
            </div>
            <div class="form-group">
                <label>Jumlah</label>
                <div class="qty-control">
                    <button type="button" id="editModQtyMinus">−</button>
                    <span id="editModQtyDisplay">${item.qty}</span>
                    <button type="button" id="editModQtyPlus">+</button>
                </div>
            </div>
            <div class="form-group">
                <label>Diskon Per Item (Rp)</label>
                <input type="number" id="editModItemDiscount" value="${item.itemDiscount || 0}" min="0">
            </div>
            <div class="form-group">
                <label>Catatan</label>
                <input type="text" id="editModCatatan" placeholder="Contoh: kurang gula, tanpa es" value="${catatanValue}">
            </div>
        </div>

        <div class="modifier-summary">
            <div class="summary-row"><span>Harga Dasar</span><span id="editModPriceBase">Rp ${product.harga.toLocaleString('id-ID')}</span></div>
            <div class="summary-row"><span>Tambahan Varian</span><span id="editModPriceVarian">Rp 0</span></div>
            <div class="summary-row"><span>Diskon Item</span><span id="editModDiscountDisplay">- Rp ${(item.itemDiscount || 0).toLocaleString('id-ID')}</span></div>
            <div class="summary-row total"><span>Subtotal</span><span id="editModSubtotal">Rp 0</span></div>
        </div>
        <div style="display:flex; gap:10px; margin-top:16px;">
            <button class="btn-simpan" id="btnUpdateCartItem" style="flex:1;">Simpan Perubahan</button>
            <button class="btn-delete" id="btnDeleteCartItem" style="flex:1;">Hapus Item</button>
        </div>
    `;

    document.getElementById('editCartItemContent').innerHTML = contentHTML;
    const modalEdit = document.getElementById('modalEditCartItem');
    modalEdit.classList.add('active');

    let currentQty = item.qty;
    const qtyDisplay = document.getElementById('editModQtyDisplay');
    const updateQty = () => { qtyDisplay.textContent = currentQty; updateEditSummary(); };

    document.getElementById('editModQtyPlus').addEventListener('click', () => {
        if (currentQty < (product.stok || 999)) { currentQty++; updateQty(); }
        else showToast('Stok tidak mencukupi!', 'error');
    });
    document.getElementById('editModQtyMinus').addEventListener('click', () => {
        if (currentQty > 1) { currentQty--; updateQty(); }
    });

    const varianSelectEdit = document.getElementById('editModVarian');
    const discountInputEdit = document.getElementById('editModItemDiscount');
    const catatanInputEdit = document.getElementById('editModCatatan');

    function updateEditSummary() {
        const basePrice = product.harga;
        let varianPrice = 0;
        const selectedValue = varianSelectEdit.value;
        if (selectedValue && selectedValue !== '') {
            if (!selectedValue.startsWith('Level Pedas|')) {
                const selectedOption = varianSelectEdit.options[varianSelectEdit.selectedIndex];
                varianPrice = parseInt(selectedOption.dataset.harga) || 0;
            }
        }
        const discount = parseInt(discountInputEdit.value) || 0;
        const totalPerItem = basePrice + varianPrice - discount;
        const subtotal = totalPerItem * currentQty;

        document.getElementById('editModPriceBase').textContent = `Rp ${basePrice.toLocaleString('id-ID')}`;
        document.getElementById('editModPriceVarian').textContent = `Rp ${varianPrice.toLocaleString('id-ID')}`;
        document.getElementById('editModDiscountDisplay').textContent = `- Rp ${discount.toLocaleString('id-ID')}`;
        document.getElementById('editModSubtotal').textContent = `Rp ${subtotal.toLocaleString('id-ID')}`;
    }

    varianSelectEdit.addEventListener('change', updateEditSummary);
    discountInputEdit.addEventListener('input', updateEditSummary);
    updateEditSummary();

    document.getElementById('btnUpdateCartItem').addEventListener('click', () => {
        const selectedValue = varianSelectEdit.value;
        const qty = currentQty;
        const itemDiscount = parseInt(discountInputEdit.value) || 0;
        const catatan = catatanInputEdit.value.trim();

        const modifier = {};
        let varianPrice = 0;
        if (selectedValue && selectedValue !== '') {
            if (selectedValue.startsWith('Level Pedas|')) {
                const level = selectedValue.split('|')[1];
                modifier['Level Pedas'] = level;
            } else {
                const selectedOption = varianSelectEdit.options[varianSelectEdit.selectedIndex];
                varianPrice = parseInt(selectedOption.dataset.harga) || 0;
                modifier[selectedValue] = true;
            }
        }
        if (catatan) modifier['Catatan'] = catatan;

        cart[editingCartIndex].qty = qty;
        cart[editingCartIndex].modifier = Object.keys(modifier).length > 0 ? modifier : null;
        cart[editingCartIndex].modifierExtra = varianPrice;
        cart[editingCartIndex].itemDiscount = itemDiscount;

        modalEdit.classList.remove('active');
        renderCart();
        showToast('Item berhasil diperbarui', 'success');
    });

    document.getElementById('btnDeleteCartItem').addEventListener('click', () => {
        cart.splice(editingCartIndex, 1);
        modalEdit.classList.remove('active');
        renderCart();
        showToast('Item dihapus', 'error');
    });
}

document.getElementById('modalEditCartItem').addEventListener('click', (e) => {
    if (e.target === document.getElementById('modalEditCartItem')) {
        document.getElementById('modalEditCartItem').classList.remove('active');
        editingCartIndex = null;
    }
});

// ========== VOID ITEM ==========
function voidItem(index) {
    if (user.role === 'owner') {
        cart.splice(index, 1);
        renderCart();
        showToast('Item dibatalkan');
    } else {
        document.getElementById('modalVoid').classList.add('active');
        window.pendingVoidIndex = index;
    }
}

document.getElementById('btnCancelVoid').addEventListener('click', () => {
    document.getElementById('modalVoid').classList.remove('active');
    document.getElementById('voidPin').value = '';
});
document.getElementById('btnConfirmVoid').addEventListener('click', () => {
    const pin = document.getElementById('voidPin').value;
    if (pin === '1234') {
        const index = window.pendingVoidIndex;
        if (index !== undefined && cart[index]) {
            cart.splice(index, 1);
            renderCart();
            showToast('Item dibatalkan');
        }
        document.getElementById('modalVoid').classList.remove('active');
        document.getElementById('voidPin').value = '';
    } else {
        showToast('PIN salah', 'error');
    }
});

// ========== UPDATE TOTALS ==========
function updateTotals() {
    const subtotal = cart.reduce((sum, item) => sum + ((item.harga + (item.modifierExtra || 0) - (item.itemDiscount || 0)) * item.qty), 0);
    const biaya = customerData.biayaTambahan || 0;
    let discountAmount = 0;
    if (kodePromoAktif) {
        if (kodePromoAktif.tipe === 'persen') {
            discountAmount = (subtotal + biaya) * (kodePromoAktif.diskon / 100);
        } else {
            discountAmount = kodePromoAktif.diskon;
        }
    } else if (currentDiscount.type === 'persen') {
        discountAmount = (subtotal + biaya) * (currentDiscount.value / 100);
    } else {
        discountAmount = currentDiscount.value;
    }
    discountAmount = Math.min(discountAmount, subtotal + biaya);
    const taxableAmount = subtotal + biaya - discountAmount;
    const tax = taxableAmount * TAX_RATE;
    const service = taxableAmount * SERVICE_RATE;
    const grandTotal = taxableAmount + tax + service;

    document.getElementById('subtotal').textContent = subtotal.toLocaleString('id-ID');
    document.getElementById('diskonDisplay').textContent = discountAmount.toLocaleString('id-ID');
    document.getElementById('tax').textContent = tax.toLocaleString('id-ID');
    document.getElementById('service').textContent = service.toLocaleString('id-ID');
    document.getElementById('itemTambahanDisplay').textContent = customerData.itemTambahan || '-';
    document.getElementById('biayaTambahanDisplay').textContent = biaya.toLocaleString('id-ID');
    document.getElementById('total').textContent = `Rp ${grandTotal.toLocaleString('id-ID')}`;
}

// ========== ORDER TABS ==========
document.getElementById('orderTabs').addEventListener('click', (e) => {
    const tab = e.target.closest('.order-tab');
    if (tab) {
        document.querySelectorAll('.order-tab').forEach(t => t.classList.remove('active'));
        tab.classList.add('active');
    }
});

// ========== MODAL CUSTOMER & DRAFT (DENGAN TOMBOL BACK JIKA DARI PEMBAYARAN) ==========
const modalCustomer = document.getElementById('modalCustomer');
const btnCustomer = document.getElementById('btnCustomer');
const btnSimpanCustomer = document.getElementById('btnSimpanCustomer');
const inputBiayaTambahan = document.getElementById('biayaTambahan');
inputBiayaTambahan.addEventListener('input', () => { formatRupiahInput(inputBiayaTambahan); });

// Fungsi untuk mendapatkan daftar meja (dipanggil setiap kali modal customer dibuka)
function getDaftarMejaTersedia() {
  let mejaList = JSON.parse(localStorage.getItem('mejaList') || '[]');
  if (mejaList.length === 0) {
    mejaList = [
      { id: 1, nomor: '1', status: 'kosong', pelanggan: '' },
      { id: 2, nomor: '2', status: 'kosong', pelanggan: '' },
      { id: 3, nomor: '3', status: 'kosong', pelanggan: '' },
      { id: 4, nomor: '4', status: 'kosong', pelanggan: '' },
      { id: 5, nomor: '5', status: 'kosong', pelanggan: '' }
    ];
    localStorage.setItem('mejaList', JSON.stringify(mejaList));
  }
  return mejaList;
}

// Tombol Data dari panel order (mode normal)
btnCustomer.addEventListener('click', () => {
    openCustomerModalNormal();
});

// Fungsi buka modal customer dari panel order (tanpa tombol back)
function openCustomerModalNormal() {
    const ch = document.getElementById('customCustomerHeader');
    if (ch) ch.style.display = 'none';
    const origHeader = modalCustomer.querySelector('.modal-box h2');
    if (origHeader) origHeader.style.display = '';

    document.getElementById('namaPelanggan').value = customerData.nama;
    // -----------------------------------------------
    // GANTI: dulu input.value, sekarang bangun dropdown
    // -----------------------------------------------
    const mejaSelect = document.getElementById('nomorMeja');
    const mejaList = getDaftarMejaTersedia();
    const selectedMeja = customerData.meja;
    mejaSelect.innerHTML = '<option value="">-- Pilih Meja --</option>';
    mejaList.forEach(m => {
      const option = document.createElement('option');
      option.value = m.nomor;
      option.textContent = `Meja ${m.nomor} (${m.status === 'kosong' ? 'Tersedia' : 'Terisi'})`;
      if (m.status !== 'kosong' && m.nomor !== selectedMeja) {
        option.disabled = true;
      }
      if (m.nomor === selectedMeja) {
        option.selected = true;
      }
      mejaSelect.appendChild(option);
    });

    document.getElementById('namaItemTambahan').value = customerData.itemTambahan || '';
    inputBiayaTambahan.value = customerData.biayaTambahan ? customerData.biayaTambahan.toLocaleString('id-ID') : '0';
    inputBiayaTambahan.dataset.numericValue = customerData.biayaTambahan || 0;
    isDraftMode = false;
    removeBackButton();
    modalCustomer.classList.add('active');
    // Kembalikan handler simpan ke default (dari panel)
    btnSimpanCustomer.onclick = handleSimpanCustomerNormal;
}

// Handler simpan normal (dari panel order / draft)
function handleSimpanCustomerNormal() {
    customerData.nama = document.getElementById('namaPelanggan').value.trim();
    // -----------------------------------------------
    // GANTI: update status meja
    // -----------------------------------------------
    const mejaBaru = document.getElementById('nomorMeja').value;
    const mejaList = getDaftarMejaTersedia();
    const oldMeja = customerData.meja;
    if (oldMeja) {
      const old = mejaList.find(m => m.nomor === oldMeja);
      if (old) { old.status = 'kosong'; old.pelanggan = ''; }
    }
    if (mejaBaru) {
      const newMeja = mejaList.find(m => m.nomor === mejaBaru);
      if (newMeja) {
        newMeja.status = 'terisi';
        newMeja.pelanggan = customerData.nama || 'Pelanggan';
      }
    }
    localStorage.setItem('mejaList', JSON.stringify(mejaList));
    customerData.meja = mejaBaru;

    customerData.itemTambahan = document.getElementById('namaItemTambahan').value.trim();
    customerData.biayaTambahan = parseInt(inputBiayaTambahan.dataset.numericValue) || 0;
    modalCustomer.classList.remove('active');
    updateTotals();
    if (isDraftMode) {
        const draft = { items: JSON.parse(JSON.stringify(cart)), customerData: {...customerData}, discount: {...currentDiscount}, waktu: new Date().toISOString() };
        let drafts = []; try { drafts = JSON.parse(localStorage.getItem('draft_transaksi') || '[]'); } catch(e){}
        drafts.unshift(draft); if (drafts.length > 20) drafts.pop();
        localStorage.setItem('draft_transaksi', JSON.stringify(drafts));
        showToast('Draft & data pelanggan disimpan!', 'success');
        isDraftMode = false;
    } else {
        showToast('Data pelanggan disimpan', 'success');
    }
    removeBackButton();
}

// Tombol draft dari panel order
document.getElementById('saveDraftBtn').addEventListener('click', () => {
    if (cart.length === 0) { showToast('Keranjang kosong, tidak bisa menyimpan draft', 'error'); return; }
    document.getElementById('namaPelanggan').value = customerData.nama;
    document.getElementById('nomorMeja').value = customerData.meja;
    document.getElementById('namaItemTambahan').value = customerData.itemTambahan || '';
    inputBiayaTambahan.value = customerData.biayaTambahan ? customerData.biayaTambahan.toLocaleString('id-ID') : '0';
    inputBiayaTambahan.dataset.numericValue = customerData.biayaTambahan || 0;
    isDraftMode = true;
    removeBackButton();
    modalCustomer.classList.add('active');
    btnSimpanCustomer.onclick = handleSimpanCustomerNormal;
});

// Fungsi buka modal customer dari payment popup (dengan tombol back)
function openCustomerModalFromPayment() {
    document.getElementById('namaPelanggan').value = customerData.nama;
    // -----------------------------------------------
    // GANTI: dulu input.value, sekarang bangun dropdown
    // -----------------------------------------------
    const mejaSelect = document.getElementById('nomorMeja');
    const mejaList = getDaftarMejaTersedia();
    const selectedMeja = customerData.meja;
    mejaSelect.innerHTML = '<option value="">-- Pilih Meja --</option>';
    mejaList.forEach(m => {
      const option = document.createElement('option');
      option.value = m.nomor;
      option.textContent = `Meja ${m.nomor} (${m.status === 'kosong' ? 'Tersedia' : 'Terisi'})`;
      if (m.status !== 'kosong' && m.nomor !== selectedMeja) {
        option.disabled = true;
      }
      if (m.nomor === selectedMeja) {
        option.selected = true;
      }
      mejaSelect.appendChild(option);
    });

    document.getElementById('namaItemTambahan').value = customerData.itemTambahan || '';
    inputBiayaTambahan.value = customerData.biayaTambahan ? customerData.biayaTambahan.toLocaleString('id-ID') : '0';
    inputBiayaTambahan.dataset.numericValue = customerData.biayaTambahan || 0;
    isDraftMode = false;

    const modalBox = modalCustomer.querySelector('.modal-box');
    const existingHeader = modalBox.querySelector('h2');
    if (existingHeader) {
        existingHeader.style.display = 'none';
    }
    let customHeader = document.getElementById('customCustomerHeader');
    if (!customHeader) {
        customHeader = document.createElement('div');
        customHeader.id = 'customCustomerHeader';
        customHeader.style.cssText = 'display:flex; align-items:center; gap:12px; margin-bottom:20px;';
        customHeader.innerHTML = `
          <button id="btnBackFromCustomer" style="background:transparent; border:none; font-size:20px; color:#475569; cursor:pointer; padding:0; line-height:1;">
            <i class="fas fa-arrow-left"></i>
          </button>
          <h2 style="margin:0; font-size:18px; font-weight:700; color:#1E293B;">Data Pelanggan</h2>
        `;
        const firstForm = modalBox.querySelector('.form-group');
        if (firstForm) {
          modalBox.insertBefore(customHeader, firstForm);
        } else {
          modalBox.insertBefore(customHeader, modalBox.firstChild);
        }
        customHeader.querySelector('#btnBackFromCustomer').addEventListener('click', () => {
          modalCustomer.classList.remove('active');
          customHeader.style.display = 'none';
          if (existingHeader) existingHeader.style.display = '';
          const modalPayment = document.getElementById('modalPayment');
          if (modalPayment) modalPayment.classList.add('active');
        });
    } else {
        customHeader.style.display = 'flex';
        if (existingHeader) existingHeader.style.display = 'none';
    }
    modalCustomer.classList.add('active');

    // Override handler simpan
    btnSimpanCustomer.onclick = function() {
        customerData.nama = document.getElementById('namaPelanggan').value.trim();
        // -----------------------------------------------
        // GANTI: update status meja
        // -----------------------------------------------
        const mejaBaru = document.getElementById('nomorMeja').value;
        const mejaList = getDaftarMejaTersedia();
        const oldMeja = customerData.meja;
        if (oldMeja) {
          const old = mejaList.find(m => m.nomor === oldMeja);
          if (old) { old.status = 'kosong'; old.pelanggan = ''; }
        }
        if (mejaBaru) {
          const newMeja = mejaList.find(m => m.nomor === mejaBaru);
          if (newMeja) {
            newMeja.status = 'terisi';
            newMeja.pelanggan = customerData.nama || 'Pelanggan';
          }
        }
        localStorage.setItem('mejaList', JSON.stringify(mejaList));
        customerData.meja = mejaBaru;

        customerData.itemTambahan = document.getElementById('namaItemTambahan').value.trim();
        customerData.biayaTambahan = parseInt(inputBiayaTambahan.dataset.numericValue) || 0;
        updateTotals();
        modalCustomer.classList.remove('active');

        const ch = document.getElementById('customCustomerHeader');
        if (ch) ch.style.display = 'none';
        const origHeader = modalCustomer.querySelector('.modal-box h2');
        if (origHeader) origHeader.style.display = '';
        removeBackButton();

        const modalPayment = document.getElementById('modalPayment');
        if (modalPayment) {
            modalPayment.classList.add('active');
            const infoDisplay = document.getElementById('customerInfoDisplay');
            if (infoDisplay) infoDisplay.innerHTML = getCustomerInfoHTML();
        }
    };
}

function removeBackButton() {
    const backBtn = document.getElementById('btnBackFromCustomer');
    if (backBtn) backBtn.style.display = 'none';
}

// Penutupan modal customer (jika klik overlay)
modalCustomer.addEventListener('click', (e) => {
    if (e.target === modalCustomer) {
        modalCustomer.classList.remove('active');
        isDraftMode = false;
        removeBackButton();
    }
});

// ========== LOAD DRAFT ==========
document.getElementById('loadDraftBtn').addEventListener('click', () => {
    const drafts = JSON.parse(localStorage.getItem('draft_transaksi') || '[]');
    if (drafts.length === 0) { showToast('Tidak ada draft tersimpan', 'error'); return; }
    const draftList = drafts.map((d, i) => `
        <div style="padding:10px;margin-bottom:8px;background:#F8FAFC;border-radius:8px;cursor:pointer;border:1px solid #E5E7EB;"
             id="draftItem${i}">
            <strong>${new Date(d.waktu).toLocaleString('id-ID')}</strong><br>
            ${d.items.length} item — Rp ${d.items.reduce((s,item) => s + ((item.harga + (item.modifierExtra||0) - (item.itemDiscount||0)) * item.qty), 0).toLocaleString('id-ID')}
        </div>
    `).join('');
    const draftModal = document.createElement('div');
    draftModal.className = 'modal-overlay active';
    draftModal.innerHTML = `
        <div class="modal-box" style="width:400px;">
            <h2>Muat Draft</h2>
            ${draftList}
            <button class="btn-cancel" id="btnCloseDraft" style="margin-top:12px;width:100%;">Tutup</button>
        </div>
    `;
    document.body.appendChild(draftModal);
    document.getElementById('btnCloseDraft').addEventListener('click', () => draftModal.remove());
    drafts.forEach((d, i) => {
        document.getElementById(`draftItem${i}`).addEventListener('click', () => {
            cart = d.items;
            customerData = d.customerData;
            currentDiscount = d.discount;
            renderCart();
            draftModal.remove();
            showToast('Draft dimuat', 'success');
        });
    });
});

// ========== DROPDOWN PAYMENT ==========
const dropdownPayment = document.getElementById('dropdownPayment');
const btnPaymentToggle = document.getElementById('btnPaymentToggle');
const paymentDropdownMenu = document.getElementById('paymentDropdownMenu');
const selectedPaymentText = document.getElementById('selectedPaymentText');
btnPaymentToggle.addEventListener('click', (e) => { e.stopPropagation(); paymentDropdownMenu.classList.toggle('show'); });
document.addEventListener('click', () => { paymentDropdownMenu.classList.remove('show'); });
paymentDropdownMenu.addEventListener('click', (e) => {
    const item = e.target.closest('.dropdown-item');
    if (item) {
        selectedPaymentMethod = item.dataset.method;
        const methodNames = { tunai: 'Tunai', kartu: 'Kartu', qris: 'QRIS', transfer: 'Transfer', split: 'Split Bill' };
        selectedPaymentText.textContent = methodNames[selectedPaymentMethod] || 'Metode';
        paymentDropdownMenu.classList.remove('show');
        showToast(`Metode ${methodNames[selectedPaymentMethod]} dipilih`, 'success');
    }
});

// ========== CONFIRM ORDER ==========
document.getElementById('confirmOrderBtn').addEventListener('click', () => {
    if (!cart.length) { showToast('Keranjang kosong!', 'error'); return; }
    if (!selectedPaymentMethod) { showToast('Pilih metode pembayaran terlebih dahulu!', 'error'); return; }
    showPaymentPopup(selectedPaymentMethod);
});

// ========== DATA BANK ==========
const bankData = {
    bca: { nama: 'BCA', rek: '1234567890', atasNama: 'PT OctoPos Indonesia' },
    mandiri: { nama: 'Mandiri', rek: '9876543210', atasNama: 'PT OctoPos Indonesia' },
    bri: { nama: 'BRI', rek: '1122334455', atasNama: 'PT OctoPos Indonesia' },
    bni: { nama: 'BNI', rek: '5566778899', atasNama: 'PT OctoPos Indonesia' },
    gopay: { nama: 'GoPay', rek: '08123456789', atasNama: 'OctoPos' },
    dana: { nama: 'DANA', rek: '08129876543', atasNama: 'OctoPos' },
    ovo: { nama: 'OVO', rek: '08111111111', atasNama: 'OctoPos' },
    shopeepay: { nama: 'ShopeePay', rek: '08222222222', atasNama: 'OctoPos' },
    linkaja: { nama: 'LinkAja', rek: '08333333333', atasNama: 'OctoPos' }
};

// ========== FORMAT INPUT RUPIAH ==========
function formatRupiahInput(inputElement) {
    let val = inputElement.value.replace(/[^0-9]/g, '');
    if (val === '') val = '0';
    const numeric = parseInt(val, 10);
    inputElement.dataset.numericValue = numeric;
    inputElement.value = numeric.toLocaleString('id-ID');
}

// ========== MODAL DISKON & KODE PROMO ==========
const modalDiskon = document.createElement('div');
modalDiskon.className = 'modal-overlay';
modalDiskon.id = 'modalDiskon';
modalDiskon.innerHTML = `
    <div class="modal-box modal-diskon-box">
        <h2>Diskon</h2>
        <div class="diskon-tab-row">
            <button class="diskon-tab active" data-tab="persen">Persen (%)</button>
            <button class="diskon-tab" data-tab="rupiah">Rupiah (Rp)</button>
            <button class="diskon-tab" data-tab="promo">Kode Promo</button>
        </div>
        <div class="diskon-panel" id="diskonPanelPersen">
            <div class="form-group">
                <label>Diskon (%)</label>
                <input type="text" id="inputDiskonPersen" placeholder="0" inputmode="numeric" autocomplete="off">
            </div>
            <p class="diskon-preview" id="diskonPreviewPersen">Nilai: Rp 0</p>
        </div>
        <div class="diskon-panel" id="diskonPanelRupiah" style="display:none;">
            <div class="form-group">
                <label>Diskon (Rp)</label>
                <input type="text" id="inputDiskonRupiah" placeholder="0" inputmode="numeric" autocomplete="off">
            </div>
        </div>
        <div class="diskon-panel" id="diskonPanelPromo" style="display:none;">
            <div class="form-group">
                <label>Kode Promo</label>
                <input type="text" id="inputKodePromo" placeholder="Masukkan kode">
            </div>
            <p id="promoMsg" style="font-size:12px;margin-top:4px;"></p>
        </div>
        <button class="btn-simpan" id="btnSimpanDiskon">Terapkan</button>
    </div>
`;
document.body.appendChild(modalDiskon);

document.getElementById('diskonBtn').addEventListener('click', () => {
    if (currentDiscount.type === 'persen') {
        document.getElementById('inputDiskonPersen').value = currentDiscount.value;
        document.getElementById('inputDiskonRupiah').value = '0';
        document.querySelectorAll('.diskon-tab').forEach(t => t.classList.remove('active'));
        document.querySelector('.diskon-tab[data-tab="persen"]').classList.add('active');
        document.getElementById('diskonPanelPersen').style.display = 'block';
        document.getElementById('diskonPanelRupiah').style.display = 'none';
        document.getElementById('diskonPanelPromo').style.display = 'none';
    } else if (currentDiscount.type === 'rupiah') {
        document.getElementById('inputDiskonRupiah').value = currentDiscount.value.toLocaleString('id-ID');
        document.getElementById('inputDiskonPersen').value = '0';
        document.querySelectorAll('.diskon-tab').forEach(t => t.classList.remove('active'));
        document.querySelector('.diskon-tab[data-tab="rupiah"]').classList.add('active');
        document.getElementById('diskonPanelPersen').style.display = 'none';
        document.getElementById('diskonPanelRupiah').style.display = 'block';
        document.getElementById('diskonPanelPromo').style.display = 'none';
    } else {
        document.querySelectorAll('.diskon-tab').forEach(t => t.classList.remove('active'));
        document.querySelector('.diskon-tab[data-tab="promo"]').classList.add('active');
        document.getElementById('diskonPanelPersen').style.display = 'none';
        document.getElementById('diskonPanelRupiah').style.display = 'none';
        document.getElementById('diskonPanelPromo').style.display = 'block';
    }
    modalDiskon.classList.add('active');
});

modalDiskon.querySelectorAll('.diskon-tab').forEach(tab => {
    tab.addEventListener('click', () => {
        modalDiskon.querySelectorAll('.diskon-tab').forEach(t => t.classList.remove('active'));
        tab.classList.add('active');
        const tipe = tab.dataset.tab;
        if (tipe === 'persen') {
            document.getElementById('diskonPanelPersen').style.display = 'block';
            document.getElementById('diskonPanelRupiah').style.display = 'none';
            document.getElementById('diskonPanelPromo').style.display = 'none';
        } else if (tipe === 'rupiah') {
            document.getElementById('diskonPanelPersen').style.display = 'none';
            document.getElementById('diskonPanelRupiah').style.display = 'block';
            document.getElementById('diskonPanelPromo').style.display = 'none';
        } else {
            document.getElementById('diskonPanelPersen').style.display = 'none';
            document.getElementById('diskonPanelRupiah').style.display = 'none';
            document.getElementById('diskonPanelPromo').style.display = 'block';
        }
    });
});

const inputDiskonPersen = document.getElementById('inputDiskonPersen');
const inputDiskonRupiah = document.getElementById('inputDiskonRupiah');
const diskonPreviewPersen = document.getElementById('diskonPreviewPersen');

function updateDiskonPreview() {
    const total = cart.reduce((sum, item) => sum + ((item.harga + (item.modifierExtra || 0) - (item.itemDiscount || 0)) * item.qty), 0) + (customerData.biayaTambahan || 0);
    if (document.querySelector('.diskon-tab.active').dataset.tab === 'persen') {
        let val = parseInt(inputDiskonPersen.value.replace(/[^0-9]/g, '')) || 0;
        val = Math.min(val, 100);
        const potongan = total * (val / 100);
        diskonPreviewPersen.textContent = `Potongan: Rp ${Math.floor(potongan).toLocaleString('id-ID')}`;
    }
}
inputDiskonPersen.addEventListener('input', updateDiskonPreview);
inputDiskonRupiah.addEventListener('input', () => { formatRupiahInput(inputDiskonRupiah); });

document.getElementById('btnSimpanDiskon').addEventListener('click', () => {
    const tabActive = document.querySelector('.diskon-tab.active').dataset.tab;
    if (tabActive === 'persen') {
        const val = parseInt(inputDiskonPersen.value.replace(/[^0-9]/g, '')) || 0;
        currentDiscount = { type: 'persen', value: Math.min(val, 100) };
        kodePromoAktif = null;
    } else if (tabActive === 'rupiah') {
        const val = parseInt(inputDiskonRupiah.dataset.numericValue) || 0;
        currentDiscount = { type: 'rupiah', value: val };
        kodePromoAktif = null;
    } else {
        const kode = document.getElementById('inputKodePromo').value.trim().toUpperCase();
        const promo = promoList.find(p => p.kode === kode);
        if (promo) {
            kodePromoAktif = promo;
            currentDiscount = { type: promo.tipe, value: promo.diskon };
            showToast(`Kode promo ${kode} diterapkan!`, 'success');
        } else {
            document.getElementById('promoMsg').textContent = 'Kode tidak valid';
            document.getElementById('promoMsg').style.color = 'red';
            return;
        }
    }
    updateTotals();
    modalDiskon.classList.remove('active');
});
modalDiskon.addEventListener('click', (e) => { if (e.target === modalDiskon) modalDiskon.classList.remove('active'); });

// ========== MODAL PEMBAYARAN ==========
const modalPayment = document.getElementById('modalPayment');
const modalPaymentContent = document.getElementById('modalPaymentContent');

function showPaymentPopup(method) {
    let html = '';
    // Inject style untuk chip nominal jika belum ada
    if (!document.getElementById('quickNominalStyle')) {
        const style = document.createElement('style');
        style.id = 'quickNominalStyle';
        style.textContent = `
          .quick-nominal-chip {
            background: #F1F5F9; border: 1px solid #E2E8F0; color: #1F2937;
            padding: 8px 14px; border-radius: 24px; font-size: 12px; font-weight: 600;
            cursor: pointer; transition: all 0.2s; white-space: nowrap;
          }
          .quick-nominal-chip:hover { background: #1769C6; color: #fff; border-color: #1769C6; }
        `;
        document.head.appendChild(style);
    }
    const subtotal = cart.reduce((sum, item) => sum + ((item.harga + (item.modifierExtra || 0) - (item.itemDiscount || 0)) * item.qty), 0);
    const biaya = customerData.biayaTambahan || 0;
    let discountAmount = 0;
    if (kodePromoAktif) {
        if (kodePromoAktif.tipe === 'persen') discountAmount = (subtotal + biaya) * (kodePromoAktif.diskon / 100);
        else discountAmount = kodePromoAktif.diskon;
    } else if (currentDiscount.type === 'persen') discountAmount = (subtotal + biaya) * (currentDiscount.value / 100);
    else discountAmount = currentDiscount.value;
    discountAmount = Math.min(discountAmount, subtotal + biaya);
    const taxableAmount = subtotal + biaya - discountAmount;
    const tax = taxableAmount * TAX_RATE;
    const service = taxableAmount * SERVICE_RATE;
    const total = taxableAmount + tax + service;
    const totalFormatted = total.toLocaleString('id-ID');

    const customerInfoHTML = `
    <div style="margin-top:12px; margin-bottom:8px; text-align:left;">
      <button type="button" class="btn-customer-popup" id="btnCustomerPopup" style="background:#fff; color:#1769C6; border:1px solid #E2E8F0; padding:8px 16px; border-radius:10px; font-size:13px; font-weight:600; cursor:pointer; display:inline-flex; align-items:center; gap:6px; transition:0.2s;">
        <i class="fas fa-user"></i> Data Pelanggan
      </button>
    </div>
    `;

    switch(method) {
        case 'tunai':
            html = `
                <div style="text-align:center; margin-bottom:12px;">
                    <div style="display:inline-flex; align-items:center; justify-content:center; width:40px; height:40px; background:#E0E7FF; border-radius:12px; margin-bottom:6px;">
                        <i class="fas fa-money-bill-wave" style="font-size:18px; color:#1769C6;"></i>
                    </div>
                    <h2 style="font-size:18px; font-weight:700; color:#1F2937; margin:0;">Pembayaran Tunai</h2>
                </div>

                <div style="background:linear-gradient(135deg, #1769C6 0%, #0e5aa7 100%); border-radius:16px; padding:24px 20px; margin-bottom:16px; text-align:center;">
                    <div style="font-size:11px; font-weight:600; color:rgba(255,255,255,0.8); text-transform:uppercase; letter-spacing:1px; margin-bottom:6px;">Total Tagihan</div>
                    <div style="font-size:30px; font-weight:800; color:#FFFFFF;">Rp ${totalFormatted}</div>
                </div>

                <div class="form-group" style="margin-bottom:12px;">
                    <label style="font-size:12px; font-weight:600; color:#475569; margin-bottom:6px; display:block;">Jumlah Bayar</label>
                    <div style="position:relative;">
                        <span style="position:absolute; left:14px; top:50%; transform:translateY(-50%); font-size:18px; font-weight:700; color:#64748B;">Rp</span>
                        <input type="text" id="inputJumlahBayar" placeholder="0" inputmode="numeric" data-numeric-value="0" autocomplete="off" style="width:100%; padding:14px 14px 14px 44px; border:2px solid #E2E8F0; border-radius:12px; font-size:20px; font-weight:700; background:#F8FAFC; outline:none;">
                    </div>
                </div>

                <div style="display:flex; flex-wrap:wrap; gap:8px; margin-bottom:12px;">
                    <button class="quick-nominal-chip" data-amount="${total}" style="padding:6px 12px; font-size:12px;">Uang Pas</button>
                    <button class="quick-nominal-chip" data-amount="50000" style="padding:6px 12px; font-size:12px;">50.000</button>
                    <button class="quick-nominal-chip" data-amount="100000" style="padding:6px 12px; font-size:12px;">100.000</button>
                    <button class="quick-nominal-chip" data-amount="150000" style="padding:6px 12px; font-size:12px;">150.000</button>
                    <button class="quick-nominal-chip" data-amount="200000" style="padding:6px 12px; font-size:12px;">200.000</button>
                </div>

                <div id="kembalianInfo" style="display:flex; align-items:center; justify-content:space-between; background:#F1F5F9; border-radius:8px; padding:6px 12px; margin-bottom:10px;">
                    <span style="font-size:11px; font-weight:600;">Kembalian</span>
                    <span id="kembalianAmount" style="font-size:15px; font-weight:800; color:#10B981;">Rp 0</span>
                </div>

                <!-- Baris tombol sejajar: Data Pelanggan & Ambil Foto -->
                <div style="display:flex; gap:12px; margin-bottom:12px; align-items:stretch;">
                    <button type="button" class="btn-upload-bukti" id="btnCustomerPopup" style="flex:1; display:flex; align-items:center; justify-content:center; gap:8px; background:#fff; color:#1769C6; border:1px solid #E2E8F0; padding:10px; border-radius:10px; font-size:13px; font-weight:600; cursor:pointer;">
                        <i class="fas fa-user"></i> Data Pelanggan
                    </button>
                    <button type="button" class="btn-upload-bukti" id="btnUploadBukti" style="flex:1; display:flex; align-items:center; justify-content:center; gap:8px; background:#fff; color:#1769C6; border:1px solid #E2E8F0; padding:10px; border-radius:10px; font-size:13px; font-weight:600; cursor:pointer;">
                        <i class="fas fa-camera"></i> Ambil Foto
                    </button>
                </div>
                <input type="file" id="inputBukti" accept="image/*" capture="environment" style="display:none;">
                <div class="bukti-preview" id="buktiPreview" style="display:none;">
                    <img src="" alt="Preview Foto" id="buktiPreviewImg">
                    <button type="button" class="btn-hapus-bukti" id="btnHapusBukti">✕</button>
                </div>
                <span id="buktiFileName" class="file-name" style="display:none;">Tidak ada foto</span>

                <button class="btn-simpan" id="btnProsesTunai" style="margin-top:8px; height:48px; font-size:15px; font-weight:700; background:linear-gradient(135deg, #1769C6 0%, #0e5aa7 100%); border-radius:10px; box-shadow:0 4px 12px rgba(23,105,198,0.3);">Proses Pembayaran</button>
            `;
            break;
        case 'kartu':
            html = `
                <h2>Pembayaran Kartu</h2>
                <p style="margin-bottom:16px;font-size:16px;font-weight:600;">Total: Rp ${totalFormatted}</p>
                <div class="form-group">
                    <label>Nomor Kartu</label>
                    <input type="text" id="inputNomorKartu" placeholder="1234 5678 9012 3456">
                </div>
                <div class="form-group">
                    <label>Nama Pemegang</label>
                    <input type="text" id="inputNamaKartu" placeholder="Nama">
                </div>
                ${customerInfoHTML}
                <button class="btn-simpan" id="btnProsesKartu">Proses Kartu</button>
            `;
            break;
        case 'qris':
            html = `
                <h2>Pembayaran QRIS</h2>
                <div class="qris-card">
                    <div class="qris-code-wrapper">
                        <div class="qris-code-placeholder"><i class="fas fa-qrcode fa-5x"></i></div>
                        <p class="qris-scan-text">Scan kode QR untuk membayar</p>
                    </div>
                    <div class="qris-total-display">
                        <span class="qris-total-label">Total Pembayaran</span>
                        <span class="qris-total-amount">Rp ${totalFormatted}</span>
                    </div>
                </div>
                ${customerInfoHTML}
                <button class="btn-simpan" id="btnProsesQris">Konfirmasi Pembayaran QRIS</button>
            `;
            break;
        case 'transfer':
            html = `
                <h2>Transfer Bank</h2>
                <div class="form-group">
                    <label>Pilih Bank / Dompet Digital</label>
                    <select id="bankSelect" class="bank-select">
                        <option value="">-- Pilih --</option>
                        ${Object.keys(bankData).map(k => `<option value="${k}">${bankData[k].nama}</option>`).join('')}
                    </select>
                </div>
                <div class="transfer-card" id="bankInfo">
                    <div class="bank-details">
                        <div class="bank-icon"><i class="fas fa-university"></i></div>
                        <div class="bank-text"><strong>Silakan pilih bank</strong><p>No. Rek akan muncul di sini</p></div>
                    </div>
                    <div class="transfer-total">Rp ${totalFormatted}</div>
                </div>
                ${customerInfoHTML}
                <button class="btn-simpan" id="btnProsesTransfer">Konfirmasi Transfer</button>
            `;
            break;
        case 'split':
            html = `
                <h2>Split Bill</h2>
                <div class="split-total-header">
                    <span>Total Tagihan</span>
                    <strong>Rp ${totalFormatted}</strong>
                </div>
                <div class="split-card">
                    <div class="split-method-row">
                        <div class="split-method">
                            <i class="fas fa-money-bill-wave"></i>
                            <input type="text" id="splitTunai" placeholder="0" inputmode="numeric" data-numeric-value="0" autocomplete="off">
                        </div>
                        <div class="split-method">
                            <i class="fas fa-qrcode"></i>
                            <input type="text" id="splitQris" placeholder="0" inputmode="numeric" data-numeric-value="0" autocomplete="off">
                        </div>
                        <div class="split-method">
                            <i class="fas fa-university"></i>
                            <input type="text" id="splitTransfer" placeholder="0" inputmode="numeric" data-numeric-value="0" autocomplete="off">
                        </div>
                    </div>
                    <div class="split-progress">
                        <div class="split-progress-bar" id="splitProgressBar"></div>
                    </div>
                    <p class="split-sisa-text" id="splitSisa">Sisa: Rp ${totalFormatted}</p>
                </div>
                ${customerInfoHTML}
                <button class="btn-simpan" id="btnProsesSplit">Proses Split</button>
            `;
            break;
    }
    // Perbesar container pembayaran agar semua muat tanpa scroll
    const paymentBox = modalPayment.querySelector('.modal-box');
    if (paymentBox) {
        paymentBox.style.width = '650px';
        paymentBox.style.maxHeight = 'none';
        paymentBox.style.overflowY = 'visible';
        paymentBox.style.padding = '24px 28px';
    }
    modalPaymentContent.innerHTML = html;
    // Tambahkan margin-top pada tombol proses agar tidak nempel
    const prosesBtn = modalPaymentContent.querySelector('.btn-simpan');
    if (prosesBtn) {
        prosesBtn.style.marginTop = '16px';
    }
    modalPayment.classList.add('active');

    // Event untuk tombol Data Pelanggan di popup (memanggil modal dengan tombol back)
    const btnCustomerPopup = document.getElementById('btnCustomerPopup');
    if (btnCustomerPopup) {
        btnCustomerPopup.addEventListener('click', () => {
            modalPayment.classList.remove('active');
            openCustomerModalFromPayment();
        });
    }

    const inputBukti = document.getElementById('inputBukti');
    const btnUploadBukti = document.getElementById('btnUploadBukti');
    const buktiFileName = document.getElementById('buktiFileName');
    const buktiPreview = document.getElementById('buktiPreview');
    const buktiPreviewImg = document.getElementById('buktiPreviewImg');
    const btnHapusBukti = document.getElementById('btnHapusBukti');
    if (btnUploadBukti && inputBukti) {
        btnUploadBukti.addEventListener('click', () => inputBukti.click());
        inputBukti.addEventListener('change', function() {
            const file = this.files[0];
            if (file) {
                buktiFileName.textContent = file.name;
                const reader = new FileReader();
                reader.onload = (e) => { buktiPreviewImg.src = e.target.result; buktiPreview.style.display = 'block'; };
                reader.readAsDataURL(file);
            } else {
                buktiFileName.textContent = 'Tidak ada foto';
                buktiPreview.style.display = 'none';
            }
        });
        if (btnHapusBukti) {
            btnHapusBukti.addEventListener('click', () => {
                inputBukti.value = '';
                buktiFileName.textContent = 'Tidak ada foto';
                buktiPreview.style.display = 'none';
            });
        }
    }

    if (method === 'tunai') {
        const inputBayar = document.getElementById('inputJumlahBayar');
        const kembalianInfo = document.getElementById('kembalianInfo');
        const updateKembalian = () => {
            const numericVal = parseInt(inputBayar.dataset.numericValue) || 0;
            const kembali = numericVal - total;
            const kembalianAmount = document.getElementById('kembalianAmount');
            if (kembalianAmount) {
                kembalianAmount.textContent = `Rp ${kembali.toLocaleString('id-ID')}`;
                kembalianAmount.style.color = kembali >= 0 ? '#10B981' : '#DC2626';
            }
            kembalianInfo.style.color = kembali >= 0 ? '#10B981' : '#DC2626';
        };
        // Format input saat mengetik
        inputBayar.addEventListener('input', () => {
            formatRupiahInput(inputBayar);
            updateKembalian();
        });
        // Tombol nominal (termasuk Uang Pas)
        document.querySelectorAll('.quick-nominal-chip').forEach(btn => {
            btn.addEventListener('click', () => {
                const amount = parseInt(btn.dataset.amount);
                if (!isNaN(amount)) {
                    // Uang Pas: set langsung ke total, bukan tambah
                    if (btn.dataset.amount === String(total)) {
                        inputBayar.dataset.numericValue = total;
                        inputBayar.value = total.toLocaleString('id-ID');
                    } else {
                        // Nominal lain: tambahkan ke nilai saat ini
                        const current = parseInt(inputBayar.dataset.numericValue) || 0;
                        const newVal = current + amount;
                        inputBayar.dataset.numericValue = newVal;
                        inputBayar.value = newVal.toLocaleString('id-ID');
                    }
                    updateKembalian();
                }
            });
        });
        // Proses pembayaran
        document.getElementById('btnProsesTunai').addEventListener('click', () => {
            const bayar = parseInt(inputBayar.dataset.numericValue) || 0;
            if (bayar < total) { showToast('Jumlah bayar kurang!', 'error'); return; }
            modalPayment.classList.remove('active');
            processPayment('tunai', `Tunai: ${bayar.toLocaleString('id-ID')}, Kembali: ${(bayar - total).toLocaleString('id-ID')}`);
        });
    } else if (method === 'kartu') {
        document.getElementById('btnProsesKartu').addEventListener('click', () => {
            modalPayment.classList.remove('active');
            processPayment('kartu', 'Pembayaran Kartu');
        });
    } else if (method === 'qris') {
        document.getElementById('btnProsesQris').addEventListener('click', () => { modalPayment.classList.remove('active'); processPayment('qris'); });
    } else if (method === 'transfer') {
        const bankSelect = document.getElementById('bankSelect');
        const bankInfoDiv = document.getElementById('bankInfo');
        bankSelect.addEventListener('change', function() {
            const selected = this.value;
            if (selected && bankData[selected]) {
                const bank = bankData[selected];
                bankInfoDiv.innerHTML = `
                    <div class="bank-details">
                        <div class="bank-icon"><i class="fas fa-university"></i></div>
                        <div class="bank-text"><strong>${bank.nama}</strong><p>No. Rek: ${bank.rek}</p><p>Atas Nama: ${bank.atasNama}</p></div>
                    </div>
                    <div class="transfer-total">Rp ${totalFormatted}</div>
                `;
            } else {
                bankInfoDiv.innerHTML = `
                    <div class="bank-details">
                        <div class="bank-icon"><i class="fas fa-university"></i></div>
                        <div class="bank-text"><strong>Silakan pilih bank</strong><p>No. Rek akan muncul di sini</p></div>
                    </div>
                    <div class="transfer-total">Rp ${totalFormatted}</div>
                `;
            }
        });
        document.getElementById('btnProsesTransfer').addEventListener('click', () => { modalPayment.classList.remove('active'); processPayment('transfer'); });
    } else if (method === 'split') {
        const splitTunai = document.getElementById('splitTunai');
        const splitQris = document.getElementById('splitQris');
        const splitTransfer = document.getElementById('splitTransfer');
        const splitSisa = document.getElementById('splitSisa');
        const progressBar = document.getElementById('splitProgressBar');
        const updateSplit = () => {
            const tunai = parseInt(splitTunai.dataset.numericValue) || 0;
            const qris = parseInt(splitQris.dataset.numericValue) || 0;
            const transfer = parseInt(splitTransfer.dataset.numericValue) || 0;
            const totalDibayar = tunai + qris + transfer;
            const sisa = total - totalDibayar;
            splitSisa.textContent = `Sisa: Rp ${sisa.toLocaleString('id-ID')}`;
            splitSisa.style.color = sisa === 0 ? '#10B981' : '#DC2626';
            const persen = Math.min((totalDibayar / total) * 100, 100);
            progressBar.style.width = `${persen}%`;
            progressBar.style.background = sisa === 0 ? '#10B981' : '#1769C6';
        };
        [splitTunai, splitQris, splitTransfer].forEach(input => {
            input.addEventListener('input', () => { formatRupiahInput(input); updateSplit(); });
        });
        document.getElementById('btnProsesSplit').addEventListener('click', () => {
            const tunai = parseInt(splitTunai.dataset.numericValue) || 0;
            const qris = parseInt(splitQris.dataset.numericValue) || 0;
            const transfer = parseInt(splitTransfer.dataset.numericValue) || 0;
            if (tunai + qris + transfer !== total) { showToast('Total pembagian harus sama dengan total tagihan!', 'error'); return; }
            modalPayment.classList.remove('active');
            processPayment('split', `Split: Tunai ${tunai.toLocaleString('id-ID')}, QRIS ${qris.toLocaleString('id-ID')}, Transfer ${transfer.toLocaleString('id-ID')}`);
        });
    }
}
modalPayment.addEventListener('click', (e) => { if (e.target === modalPayment) modalPayment.classList.remove('active'); });

// ========== PROSES TRANSAKSI + UPDATE SHIFT ==========
async function processPayment(metode, catatan = '') {
    if (!token) { showToast('Silakan login terlebih dahulu', 'error'); return; }
    const btn = document.getElementById('confirmOrderBtn');
    btn.disabled = true; btn.textContent = 'Memproses...';
    const items = cart.map(item => ({ product_id: item.id, quantity: item.qty }));
    const body = { items, metode_pembayaran: metode };
    try {
        const res = await fetch('/api/transactions', {
            method: 'POST',
            headers: { 'Content-Type':'application/json', 'Authorization':`Bearer ${token}` },
            body: JSON.stringify(body)
        });
        const data = await res.json();
        if (!res.ok) { console.error('Server Error:', data); throw new Error(data.error || 'Gagal'); }
        
        // Hitung total transaksi (grand total)
        const subtotal = cart.reduce((sum, item) => sum + ((item.harga + (item.modifierExtra || 0) - (item.itemDiscount || 0)) * item.qty), 0);
        const biaya = customerData.biayaTambahan || 0;
        let diskon = 0;
        if (kodePromoAktif) { if (kodePromoAktif.tipe === 'persen') diskon = (subtotal + biaya) * (kodePromoAktif.diskon / 100); else diskon = kodePromoAktif.diskon; }
        else if (currentDiscount.type === 'persen') diskon = (subtotal + biaya) * (currentDiscount.value / 100);
        else diskon = currentDiscount.value;
        diskon = Math.min(diskon, subtotal + biaya);
        const taxable = subtotal + biaya - diskon;
        const tax = taxable * TAX_RATE;
        const service = taxable * SERVICE_RATE;
        const grandTotal = taxable + tax + service;

        // Update total penjualan shift
        const currentShiftTotal = parseInt(localStorage.getItem('shift_total_penjualan') || '0');
        localStorage.setItem('shift_total_penjualan', currentShiftTotal + Math.round(grandTotal));

        // Simpan ke keuangan (kasirKeuanganList)
        const kasirKeuangan = JSON.parse(localStorage.getItem('kasirKeuanganList') || '[]');
                kasirKeuangan.push({
            id: Date.now(),
            tgl: new Date().toISOString().split('T')[0],
            kategori: 'Penjualan',
            deskripsi: `Transaksi #${String(orderCounter).padStart(4, '0')} - ${metode}`,
            jumlah: Math.round(grandTotal),
            diskon: Math.round(diskon)   // <-- tambahkan baris ini
        });
        localStorage.setItem('kasirKeuanganList', JSON.stringify(kasirKeuangan));

        // Simpan transaksi terakhir untuk struk
        lastTransaction = {
            items: cart.map(item => ({
                nama: item.nama,
                qty: item.qty,
                subtotal: (item.harga + (item.modifierExtra || 0) - (item.itemDiscount || 0)) * item.qty
            })),
            total: `Rp ${grandTotal.toLocaleString('id-ID')}`,
            metode: metode,
            waktu: new Date().toLocaleString('id-ID')
        };
        showModalSukses();

        // Reset keranjang
        cart = []; customerData = { nama: '', meja: '', itemTambahan: '', biayaTambahan: 0 };
        currentDiscount = { type: 'persen', value: 0 }; kodePromoAktif = null;
        renderCart(); orderCounter++;
        document.getElementById('orderId').textContent = `#${String(orderCounter).padStart(4,'0')}`;
        loadProduk();
        selectedPaymentMethod = null;
        selectedPaymentText.textContent = 'Pilih Metode';
    } catch (err) {
        showToast(err.message, 'error');
    } finally {
        btn.disabled = false; btn.textContent = 'Bayar';
    }
}

// ========== MODAL SUKSES & STRUK ==========
function showModalSukses() {
    const suksesContent = document.getElementById('suksesContent');
    if (!lastTransaction) return;
    let itemsHTML = lastTransaction.items.map(item =>
        `<div>${item.nama} x${item.qty} - Rp ${item.subtotal.toLocaleString('id-ID')}</div>`
    ).join('');
    suksesContent.innerHTML = `
        <p><strong>Total:</strong> ${lastTransaction.total}</p>
        <p><strong>Metode:</strong> ${lastTransaction.metode}</p>
        <p><strong>Waktu:</strong> ${lastTransaction.waktu}</p>
        <div style="margin-top:8px;font-size:12px;max-height:100px;overflow-y:auto;">${itemsHTML}</div>
    `;
    document.getElementById('modalSukses').classList.add('active');
}
document.getElementById('btnCetakStruk').addEventListener('click', () => {
    window.print();
});
document.getElementById('btnKirimDigital').addEventListener('click', () => {
    document.getElementById('modalSukses').classList.remove('active');
    document.getElementById('modalKirimDigital').classList.add('active');
});
document.getElementById('btnTutupSukses').addEventListener('click', () => {
    document.getElementById('modalSukses').classList.remove('active');
});
document.getElementById('modalSukses').addEventListener('click', (e) => {
    if (e.target === document.getElementById('modalSukses')) document.getElementById('modalSukses').classList.remove('active');
});

// Kirim digital
function getStrukText() {
    if (!lastTransaction) return '';
    let teks = `*OctoPos - Struk Pembayaran*\nTanggal: ${lastTransaction.waktu}\n----------------------\n`;
    lastTransaction.items.forEach(item => {
        teks += `${item.nama} x${item.qty} = Rp ${item.subtotal.toLocaleString('id-ID')}\n`;
    });
    teks += `----------------------\nTotal: ${lastTransaction.total}\nMetode: ${lastTransaction.metode}\nTerima kasih!`;
    return teks;
}
document.getElementById('kirimWhatsApp').addEventListener('click', () => {
    const no = document.getElementById('kirimNomor').value.trim();
    if (!no) return showToast('Masukkan nomor', 'error');
    const url = `https://wa.me/${no}?text=${encodeURIComponent(getStrukText())}`;
    window.open(url, '_blank');
    document.getElementById('modalKirimDigital').classList.remove('active');
});
document.getElementById('kirimEmail').addEventListener('click', () => {
    const email = document.getElementById('kirimNomor').value.trim();
    if (!email) return showToast('Masukkan email', 'error');
    window.location.href = `mailto:${email}?subject=Struk%20Pembayaran%20OctoPos&body=${encodeURIComponent(getStrukText())}`;
    document.getElementById('modalKirimDigital').classList.remove('active');
});
document.getElementById('kirimSMS').addEventListener('click', () => {
    const no = document.getElementById('kirimNomor').value.trim();
    if (!no) return showToast('Masukkan nomor', 'error');
    window.location.href = `sms:${no}?body=${encodeURIComponent(getStrukText())}`;
    document.getElementById('modalKirimDigital').classList.remove('active');
});
document.getElementById('modalKirimDigital').addEventListener('click', (e) => {
    if (e.target === document.getElementById('modalKirimDigital')) document.getElementById('modalKirimDigital').classList.remove('active');
});

// ========== SIDEBAR COLLAPSE ==========
function updateGridColumns() {
    const sidebar = document.getElementById('sidebar');
    const grid = document.getElementById('produkGrid');
    if (!sidebar || !grid) return;
    const isCollapsed = sidebar.classList.contains('collapsed');
    grid.style.gridTemplateColumns = `repeat(${isCollapsed ? 5 : 4}, 150px)`;
}

// ========== INIT ==========
loadProduk();