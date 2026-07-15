const token = localStorage.getItem('token');
if (!token) window.location.href = '/login.html';

let produkList = [];
let filteredList = [];
let editMode = false;
let currentEditId = null;
let gambarDataURI = '';
let idToDelete = null;
let sortBy = 'nama';
let sortOrder = 'asc';
let itemTambahanList = []; // Format: [{nama: '', harga: 0}, ...]

const tbody = document.getElementById('produkTbody');
const searchInput = document.getElementById('searchInput');
const filterKategori = document.getElementById('filterKategori');
const modalProduk = document.getElementById('modalProduk');
const modalHapus = document.getElementById('modalHapus');
const formProduk = document.getElementById('formProduk');
const inputGambar = document.getElementById('inputGambar');
const previewContainer = document.getElementById('previewContainer');
const modalTitle = document.getElementById('modalTitle');
const btnTambah = document.getElementById('btnTambahProduk');
const itemTambahanContainer = document.getElementById('itemTambahanContainer');

function showToast(pesan, type = 'sukses') {
    let container = document.querySelector('.toast-container-top');
    if (!container) {
        container = document.createElement('div');
        container.className = 'toast-container-top';
        container.style.cssText = 'position:fixed;top:24px;left:50%;transform:translateX(-50%);z-index:99999;display:flex;flex-direction:column;align-items:center;gap:8px;pointer-events:none;';
        document.body.appendChild(container);
    }
    const toast = document.createElement('div');
    const bg = type === 'error' ? '#DC2626' : '#10B981';
    toast.style.cssText = `background:${bg};color:white;padding:12px 24px;border-radius:12px;font-weight:600;font-size:14px;box-shadow:0 10px 20px rgba(0,0,0,0.15);animation:slideDown 0.3s ease;pointer-events:auto;`;
    toast.textContent = pesan;
    container.appendChild(toast);
    setTimeout(() => {
        toast.style.animation = 'slideUp 0.3s ease forwards';
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

document.getElementById('toggleSidebarBtn').addEventListener('click', () => {
    document.getElementById('sidebar').classList.toggle('collapsed');
});
document.getElementById('logoutSidebar').addEventListener('click', (e) => {
    e.preventDefault();
    localStorage.clear();
    window.location.href = '/login.html';
});

// ========== ITEM TAMBAHAN DENGAN HARGA ==========
function createItemTambahanRow(item = { nama: '', harga: 0 }, index) {
    const hargaValue = item.harga > 0 ? item.harga : '';
    return `
        <div class="item-tambahan-row" data-index="${index}" style="display:flex;gap:8px;margin-bottom:8px;align-items:center;">
            <input type="text" value="${item.nama.replace(/"/g,'&quot;')}" placeholder="Nama item (cth: Extra Topping)" 
                   style="flex:1;padding:8px 10px;border:1px solid #E2E8F0;border-radius:8px;font-size:13px;"
                   class="item-tambahan-nama">
            <input type="number" value="${hargaValue}" placeholder="Harga (Rp)" 
                   style="width:120px;padding:8px 10px;border:1px solid #E2E8F0;border-radius:8px;font-size:13px;"
                   class="item-tambahan-harga" step="100">
            <button type="button" class="btn-hapus-item" style="background:#FEF2F2;color:#DC2626;border:none;border-radius:8px;padding:0 10px;cursor:pointer;">
                <i class="fas fa-times"></i>
            </button>
        </div>
    `;
}

function renderAllItemTambahan() {
    let html = '';
    itemTambahanList.forEach((item, index) => {
        html += createItemTambahanRow(item, index);
    });
    itemTambahanContainer.innerHTML = html;
    attachItemTambahanEvents();
    console.log('[PRODUK] Render item tambahan:', itemTambahanList);
}

function addItemTambahanRow() {
    const index = itemTambahanList.length;
    itemTambahanList.push({ nama: '', harga: 0 });
    itemTambahanContainer.insertAdjacentHTML('beforeend', createItemTambahanRow({ nama: '', harga: 0 }, index));
    const newRow = itemTambahanContainer.querySelector(`.item-tambahan-row[data-index="${index}"]`);
    if (newRow) {
        const namaInput = newRow.querySelector('.item-tambahan-nama');
        const hargaInput = newRow.querySelector('.item-tambahan-harga');
        if (namaInput) {
            namaInput.addEventListener('input', (e) => {
                const idx = parseInt(e.target.closest('.item-tambahan-row').dataset.index);
                itemTambahanList[idx].nama = e.target.value;
            });
        }
        if (hargaInput) {
            hargaInput.addEventListener('input', (e) => {
                const idx = parseInt(e.target.closest('.item-tambahan-row').dataset.index);
                itemTambahanList[idx].harga = parseInt(e.target.value) || 0;
            });
        }
        const deleteBtn = newRow.querySelector('.btn-hapus-item');
        if (deleteBtn) {
            deleteBtn.addEventListener('click', (e) => {
                const idx = parseInt(e.target.closest('.item-tambahan-row').dataset.index);
                itemTambahanList.splice(idx, 1);
                const row = itemTambahanContainer.querySelector(`.item-tambahan-row[data-index="${idx}"]`);
                if (row) row.remove();
                updateItemTambahanIndices();
            });
        }
    }
}

function updateItemTambahanIndices() {
    const rows = itemTambahanContainer.querySelectorAll('.item-tambahan-row');
    rows.forEach((row, i) => { row.dataset.index = i; });
    const namaInputs = itemTambahanContainer.querySelectorAll('.item-tambahan-nama');
    const hargaInputs = itemTambahanContainer.querySelectorAll('.item-tambahan-harga');
    itemTambahanList = Array.from(namaInputs).map((input, i) => ({
        nama: input.value,
        harga: parseInt(hargaInputs[i].value) || 0
    }));
}

function attachItemTambahanEvents() {
    itemTambahanContainer.querySelectorAll('.item-tambahan-nama').forEach(input => {
        input.addEventListener('input', (e) => {
            const idx = parseInt(e.target.closest('.item-tambahan-row').dataset.index);
            itemTambahanList[idx].nama = e.target.value;
        });
    });
    itemTambahanContainer.querySelectorAll('.item-tambahan-harga').forEach(input => {
        input.addEventListener('input', (e) => {
            const idx = parseInt(e.target.closest('.item-tambahan-row').dataset.index);
            itemTambahanList[idx].harga = parseInt(e.target.value) || 0;
        });
    });
    itemTambahanContainer.querySelectorAll('.btn-hapus-item').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const idx = parseInt(e.target.closest('.item-tambahan-row').dataset.index);
            itemTambahanList.splice(idx, 1);
            const row = itemTambahanContainer.querySelector(`.item-tambahan-row[data-index="${idx}"]`);
            if (row) row.remove();
            updateItemTambahanIndices();
        });
    });
}

document.getElementById('btnAddItemTambahan').addEventListener('click', addItemTambahanRow);

// ========== LOAD PRODUK ==========
async function loadProduk() {
    try {
        const res = await fetch('/api/products', { headers: { 'Authorization': `Bearer ${token}` } });
        if (!res.ok) throw new Error('Gagal memuat produk');
        const data = await res.json();
        produkList = data.products || [];
        applyFilterAndSort();
        updateStats();
    } catch (err) {
        showToast('Gagal memuat produk', 'error');
        produkList = [];
        applyFilterAndSort();
        updateStats();
    }
}

// ========== UPDATE KARTU STATISTIK ==========
function updateStats() {
    const total = produkList.length;
    const menipis = produkList.filter(p => p.stok > 0 && p.stok <= 5).length;
    const habis = produkList.filter(p => p.stok === 0).length;
    document.getElementById('totalProdukCount').textContent = total;
    document.getElementById('stokMenipisCount').textContent = menipis;
    document.getElementById('stokHabisCount').textContent = habis;
}

function applyFilterAndSort() {
    const searchTerm = searchInput.value.toLowerCase();
    const kategoriFilter = filterKategori.value;
    let filtered = produkList.filter(p => {
        const matchSearch = (p.nama?.toLowerCase().includes(searchTerm)) || (p.kode_produk?.toLowerCase().includes(searchTerm));
        const matchKategori = !kategoriFilter || p.kategori === kategoriFilter;
        return matchSearch && matchKategori;
    });
    filtered.sort((a, b) => {
        let valA = a[sortBy] ?? '', valB = b[sortBy] ?? '';
        if (sortBy === 'harga' || sortBy === 'stok') { valA = Number(valA); valB = Number(valB); }
        if (valA < valB) return sortOrder === 'asc' ? -1 : 1;
        if (valA > valB) return sortOrder === 'asc' ? 1 : -1;
        return 0;
    });
    filteredList = filtered;
    renderTabel();
}

function renderTabel() {
    if (filteredList.length === 0) {
        tbody.innerHTML = `<tr class="empty-row"><td colspan="7"><i class="fas fa-box-open" style="font-size:32px;color:#CBD5E1;display:block;margin-bottom:8px;"></i>Tidak ada produk ditemukan</td></tr>`;
        return;
    }
    let html = '';
    filteredList.forEach(p => {
        const gambar = p.gambar ? `<img src="${p.gambar}" alt="${p.nama}">` : '<i class="fas fa-box"></i>';
        const stok = p.stok || 0;
        let stokClass = 'stok-aman';
        if (stok === 0) stokClass = 'stok-habis';
        else if (stok <= 5) stokClass = 'stok-menipis';
        html += `<tr>
            <td><div class="img-thumb">${gambar}</div></td>
            <td><span class="kode-sku">${p.kode_produk || '-'}</span></td>
            <td><span class="nama-produk">${p.nama}</span></td>
            <td><span class="badge-kategori">${p.kategori || 'umum'}</span></td>
            <td><strong>Rp ${Number(p.harga).toLocaleString()}</strong></td>
            <td><div class="stok-cell ${stokClass}"><div class="stok-dot"></div><span>${stok}</span></div></td>
            <td><div class="aksi-cell">
                <button class="btn-aksi edit-btn" data-id="${p.id}"><i class="fas fa-pen"></i></button>
                <button class="btn-aksi hapus hapus-btn" data-id="${p.id}" data-nama="${p.nama}"><i class="fas fa-trash"></i></button>
            </div></td>
        </tr>`;
    });
    tbody.innerHTML = html;
}

tbody.addEventListener('click', (e) => {
    const editBtn = e.target.closest('.edit-btn');
    const hapusBtn = e.target.closest('.hapus-btn');
    if (editBtn) {
        const id = editBtn.dataset.id;
        const produk = produkList.find(p => p.id === id);
        if (produk) bukaFormEdit(produk);
    }
    if (hapusBtn) {
        idToDelete = hapusBtn.dataset.id;
        document.getElementById('hapusProdukNama').textContent = `Hapus produk "${hapusBtn.dataset.nama}"?`;
        modalHapus.classList.add('active');
    }
});

searchInput.addEventListener('input', applyFilterAndSort);
filterKategori.addEventListener('change', applyFilterAndSort);

document.querySelectorAll('.produk-table th[data-sort]').forEach(th => {
    th.addEventListener('click', () => {
        const column = th.dataset.sort;
        if (sortBy === column) sortOrder = sortOrder === 'asc' ? 'desc' : 'asc';
        else { sortBy = column; sortOrder = 'asc'; }
        document.querySelectorAll('.produk-table th').forEach(h => h.classList.remove('sorted'));
        th.classList.add('sorted');
        th.querySelector('i').className = sortOrder === 'asc' ? 'fas fa-sort-up' : 'fas fa-sort-down';
        applyFilterAndSort();
    });
});

btnTambah.addEventListener('click', () => {
    editMode = false;
    currentEditId = null;
    modalTitle.innerHTML = '<i class="fas fa-box-open"></i> Tambah Produk';
    formProduk.reset();
    itemTambahanList = [];
    renderAllItemTambahan();
    gambarDataURI = '';
    previewContainer.innerHTML = '<i class="fas fa-camera"></i>';
    modalProduk.classList.add('active');
});

function bukaFormEdit(produk) {
    editMode = true;
    currentEditId = produk.id;
    modalTitle.innerHTML = '<i class="fas fa-pen-to-square"></i> Edit Produk';
    document.getElementById('produkId').value = produk.id;
    document.getElementById('kodeProduk').value = produk.kode_produk || '';
    document.getElementById('namaProduk').value = produk.nama;
    document.getElementById('hargaProduk').value = produk.harga;
    document.getElementById('stokProduk').value = produk.stok;
    document.getElementById('kategoriProduk').value = produk.kategori || 'makanan';
    const savedItems = localStorage.getItem(`produk_${produk.id}_modifier`);
    console.log(`[PRODUK] Edit ${produk.nama}, localStorage key produk_${produk.id}_modifier =`, savedItems);
    if (savedItems) {
        try {
            const parsed = JSON.parse(savedItems);
            if (Array.isArray(parsed) && parsed.length > 0 && typeof parsed[0] === 'object') {
                itemTambahanList = parsed;
            } else {
                itemTambahanList = parsed.map(nama => ({ nama: nama, harga: 0 }));
            }
        } catch (e) {
            itemTambahanList = [];
        }
    } else {
        itemTambahanList = [];
    }
    renderAllItemTambahan();
    gambarDataURI = produk.gambar || '';
    previewContainer.innerHTML = gambarDataURI ? `<img src="${gambarDataURI}" alt="preview">` : '<i class="fas fa-camera"></i>';
    modalProduk.classList.add('active');
}

modalProduk.addEventListener('click', (e) => { if (e.target === modalProduk) modalProduk.classList.remove('active'); });

previewContainer.addEventListener('click', () => inputGambar.click());
inputGambar.addEventListener('change', function () {
    const file = this.files[0];
    if (file) {
        const reader = new FileReader();
        reader.onload = (e) => { gambarDataURI = e.target.result; previewContainer.innerHTML = `<img src="${gambarDataURI}" alt="preview">`; };
        reader.readAsDataURL(file);
    }
});

// ========== SUBMIT FORM ==========
formProduk.addEventListener('submit', async (e) => {
    e.preventDefault();
    const kode = document.getElementById('kodeProduk').value.trim();
    const nama = document.getElementById('namaProduk').value.trim();
    const harga = parseInt(document.getElementById('hargaProduk').value);
    const stok = parseInt(document.getElementById('stokProduk').value);
    const kategori = document.getElementById('kategoriProduk').value;
    if (!kode || !nama || isNaN(harga) || isNaN(stok)) {
        showToast('Mohon isi semua field dengan benar', 'error');
        return;
    }

    const body = {
        kode_produk: kode,
        nama: nama,
        harga: harga,
        stok: stok,
        kategori: kategori,
        gambar: gambarDataURI || null
    };

    const btnSimpan = document.getElementById('btnSimpan');
    btnSimpan.disabled = true;
    btnSimpan.textContent = 'Menyimpan...';
    try {
        let res;
        if (editMode) {
            res = await fetch(`/api/products/${currentEditId}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
                body: JSON.stringify(body)
            });
        } else {
            res = await fetch('/api/products', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
                body: JSON.stringify(body)
            });
        }

        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Gagal menyimpan produk');

        const savedId = data.id || (data.product && data.product.id) || currentEditId;
        console.log('[PRODUK] ID produk tersimpan:', savedId);

        const validItems = itemTambahanList.filter(item => item.nama.trim() !== '');
        const lsKey = `produk_${savedId}_modifier`;
        console.log(`[PRODUK] Simpan ke localStorage: ${lsKey} =`, validItems);
        if (validItems.length > 0) {
            localStorage.setItem(lsKey, JSON.stringify(validItems));
        } else {
            localStorage.removeItem(lsKey);
        }

        showToast(editMode ? 'Produk berhasil diperbarui' : 'Produk berhasil ditambahkan');
        modalProduk.classList.remove('active');
        await loadProduk();
    } catch (err) {
        console.error('[PRODUK] Error:', err);
        showToast(err.message, 'error');
    } finally {
        btnSimpan.disabled = false;
        btnSimpan.textContent = 'Simpan Produk';
    }
});

modalHapus.addEventListener('click', (e) => { if (e.target === modalHapus) modalHapus.classList.remove('active'); });
document.getElementById('btnCancelHapus').addEventListener('click', () => { modalHapus.classList.remove('active'); idToDelete = null; });
document.getElementById('btnConfirmHapus').addEventListener('click', async () => {
    if (!idToDelete) return;
    try {
        const res = await fetch(`/api/products/${idToDelete}`, { method: 'DELETE', headers: { 'Authorization': `Bearer ${token}` } });
        if (!res.ok) throw new Error('Gagal menghapus produk');
        localStorage.removeItem(`produk_${idToDelete}_modifier`);
        showToast('Produk berhasil dihapus');
        modalHapus.classList.remove('active');
        idToDelete = null;
        await loadProduk();
    } catch (err) { showToast(err.message, 'error'); }
});

loadProduk();