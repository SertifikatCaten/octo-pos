const token = localStorage.getItem('token');
if (!token) window.location.href = '/login.html';

document.getElementById('toggleSidebarBtn').addEventListener('click', () => {
  document.getElementById('sidebar').classList.toggle('collapsed');
});
document.getElementById('logoutSidebar').addEventListener('click', (e) => {
  e.preventDefault(); localStorage.clear(); window.location.href = '/login.html';
});

// ========== DATA ==========
let keranjang = [];
let pembelianList = JSON.parse(localStorage.getItem('pembelianList') || '[]');
let pemasokList = JSON.parse(localStorage.getItem('pemasokList') || '[]');
let produkList = JSON.parse(localStorage.getItem('produkList') || '[]');

if (pemasokList.length === 0) {
  pemasokList = [
    { id:1, nama:'Toko Berkah Jaya', totalPembelian:0, hutang:0, riwayatPembelian:[], riwayatHutang:[] },
    { id:2, nama:'CV Maju Makmur', totalPembelian:0, hutang:0, riwayatPembelian:[], riwayatHutang:[] },
    { id:3, nama:'UD Sentosa', totalPembelian:0, hutang:0, riwayatPembelian:[], riwayatHutang:[] },
  ];
}
if (produkList.length === 0) {
  produkList = [
    { id:'1', nama:'Kopi Susu', stok:20 },
    { id:'2', nama:'Nasi Goreng', stok:15 },
    { id:'3', nama:'Es Teh', stok:30 },
  ];
}

function simpanSemua() {
  localStorage.setItem('pemasokList', JSON.stringify(pemasokList));
  localStorage.setItem('produkList', JSON.stringify(produkList));
  localStorage.setItem('pembelianList', JSON.stringify(pembelianList));
}

// ========== RIWAYAT ==========
function renderRiwayat() {
  document.getElementById('riwayatBody').innerHTML = pembelianList.map(p => `
    <tr>
      <td>${p.tgl}</td>
      <td>${p.no}</td>
      <td>${p.pemasokNama}</td>
      <td>${p.items.map(i => i.namaProduk + ' x' + i.qty).join(', ')}</td>
      <td>Rp ${p.total.toLocaleString('id-ID')}</td>
      <td><span class="badge ${p.status === 'Lunas' ? 'badge-lunas' : 'badge-hutang'}">${p.status}</span></td>
      <td>
        <button class="aksi-btn edit-riwayat-btn" data-id="${p.id}"><i class="fas fa-pen"></i></button>
        <button class="aksi-btn danger hapus-riwayat-btn" data-id="${p.id}"><i class="fas fa-trash"></i></button>
      </td>
    </tr>
  `).join('');

  document.querySelectorAll('.edit-riwayat-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const id = parseInt(btn.dataset.id);
      editPembelian(id);
    });
  });

  document.querySelectorAll('.hapus-riwayat-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const id = parseInt(btn.dataset.id);
      bukaModalHapus(id);
    });
  });
}

// ========== DROPDOWN ==========
function renderDropdowns() {
  const selPemasok = document.getElementById('selPemasok');
  selPemasok.innerHTML = '<option value="">-- Pilih Pemasok --</option>' +
    pemasokList.map(p => `<option value="${p.id}">${p.nama}</option>`).join('');

  const selProduk = document.getElementById('selProduk');
  selProduk.innerHTML = '<option value="">-- Pilih Produk --</option>' +
    produkList.map(p => `<option value="${p.id}">${p.nama} (Stok: ${p.stok})</option>`).join('');
}

// ========== MODAL TRANSAKSI ==========
const modalForm = document.getElementById('modalForm');
let isEditMode = false;

document.getElementById('btnTransaksiBaru').addEventListener('click', () => {
  isEditMode = false;
  document.getElementById('modalTitle').innerHTML = '<i class="fas fa-cart-arrow-down" style="color:#1769C6;"></i> Transaksi Baru';
  document.getElementById('editId').value = '';
  keranjang = [];
  renderKeranjang();
  document.getElementById('inpInvoice').value = '';
  document.getElementById('inpHarga').value = 0;
  document.getElementById('inpJumlah').value = 1;
  qty = 1;
  modalForm.classList.add('active');
  renderDropdowns();
});

document.getElementById('btnCloseForm').addEventListener('click', () => modalForm.classList.remove('active'));
modalForm.addEventListener('click', (e) => { if (e.target === modalForm) modalForm.classList.remove('active'); });

// ========== QTY CONTROL ==========
let qty = 1;
document.getElementById('btnPlus').addEventListener('click', () => { qty++; document.getElementById('inpJumlah').value = qty; });
document.getElementById('btnMinus').addEventListener('click', () => { if (qty > 1) qty--; document.getElementById('inpJumlah').value = qty; });

// ========== KERANJANG ==========
function renderKeranjang() {
  const tbody = document.querySelector('#keranjangTable tbody');
  tbody.innerHTML = keranjang.map((item, i) => `
    <tr>
      <td>${item.namaProduk}</td>
      <td>${item.qty}</td>
      <td>Rp ${item.harga.toLocaleString('id-ID')}</td>
      <td>Rp ${(item.qty * item.harga).toLocaleString('id-ID')}</td>
      <td><button data-idx="${i}" style="background:none;border:none;color:#DC2626;cursor:pointer;"><i class="fas fa-trash"></i></button></td>
    </tr>
  `).join('');
  document.getElementById('totalItem').textContent = keranjang.length;
  const grandTotal = keranjang.reduce((s, item) => s + (item.qty * item.harga), 0);
  document.getElementById('grandTotal').textContent = `Rp ${grandTotal.toLocaleString('id-ID')}`;
  document.querySelectorAll('#keranjangTable tbody button').forEach(btn => {
    btn.addEventListener('click', (e) => { e.stopPropagation(); keranjang.splice(parseInt(btn.dataset.idx), 1); renderKeranjang(); });
  });
}

document.getElementById('btnTambahItem').addEventListener('click', () => {
  const selProduk = document.getElementById('selProduk');
  const prodId = selProduk.value;
  if (!prodId) return showToast('Pilih produk dahulu', 'error');
  const prod = produkList.find(p => p.id === prodId);
  if (!prod) return showToast('Produk tidak ditemukan', 'error');
  const harga = parseInt(document.getElementById('inpHarga').value) || 0;
  if (qty <= 0 || harga <= 0) return showToast('Jumlah & harga harus > 0', 'error');
  keranjang.push({ produkId: prod.id, namaProduk: prod.nama, qty, harga });
  renderKeranjang();
});

function showToast(pesan, type = 'sukses') {
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.style.background = type === 'error' ? '#DC2626' : '#10B981';
  toast.textContent = pesan;
  document.body.appendChild(toast);
  setTimeout(() => toast.remove(), 2000);
}

// ========== SIMPAN PEMBELIAN ==========
document.getElementById('btnSimpanPembelian').addEventListener('click', () => {
  const selPemasok = document.getElementById('selPemasok');
  const pemasokId = selPemasok.value;
  if (!pemasokId) return showToast('Pilih pemasok dahulu', 'error');
  if (keranjang.length === 0) return showToast('Keranjang kosong', 'error');
  const invoice = document.getElementById('inpInvoice').value.trim() || ('PO-' + Date.now().toString(36).toUpperCase());
  const grandTotal = keranjang.reduce((s, item) => s + (item.qty * item.harga), 0);
  const tgl = new Date().toLocaleDateString('id-ID');

  if (isEditMode) {
    const editId = parseInt(document.getElementById('editId').value);
    const pembelian = pembelianList.find(p => p.id === editId);
    if (pembelian) {
      pembelian.items.forEach(item => {
        const prod = produkList.find(p => p.id === item.produkId);
        if (prod) prod.stok -= item.qty;
      });
      keranjang.forEach(item => {
        const prod = produkList.find(p => p.id === item.produkId);
        if (prod) prod.stok += item.qty;
      });
      pembelian.pemasokId = parseInt(pemasokId);
      pembelian.pemasokNama = pemasokList.find(p => p.id == pemasokId)?.nama || '';
      pembelian.items = [...keranjang];
      pembelian.total = grandTotal;
      pembelian.no = invoice;
    }
  } else {
    keranjang.forEach(item => {
      const prod = produkList.find(p => p.id === item.produkId);
      if (prod) prod.stok += item.qty;
    });
    const pemasok = pemasokList.find(p => p.id == pemasokId);
    if (pemasok) {
      pemasok.totalPembelian = (pemasok.totalPembelian || 0) + grandTotal;
      pemasok.hutang = (pemasok.hutang || 0) + grandTotal;
      if (!pemasok.riwayatPembelian) pemasok.riwayatPembelian = [];
      pemasok.riwayatPembelian.unshift({ tgl, no: invoice, item: keranjang.map(i => i.namaProduk).join(', '), total: grandTotal });
      if (!pemasok.riwayatHutang) pemasok.riwayatHutang = [];
      pemasok.riwayatHutang.unshift({ tgl, no: invoice, jumlah: grandTotal, sisa: grandTotal, status: 'Belum Lunas' });
    }
    pembelianList.unshift({
      id: Date.now(),
      tgl,
      no: invoice,
      pemasokId: parseInt(pemasokId),
      pemasokNama: pemasok?.nama || '',
      items: [...keranjang],
      total: grandTotal,
      status: 'Belum Lunas'
    });
  }

  simpanSemua();

  // Simpan ke keuangan (pembelianKeuanganList) ✅
  const pembelianKeuangan = JSON.parse(localStorage.getItem('pembelianKeuanganList') || '[]');
  pembelianKeuangan.push({
    id: Date.now(),
    tgl: new Date().toISOString().split('T')[0],
    kategori: 'Pembelian',
    deskripsi: `Pembelian ${invoice} dari ${pemasok?.nama || ''}`,
    jumlah: grandTotal
  });
  localStorage.setItem('pembelianKeuanganList', JSON.stringify(pembelianKeuangan));

  keranjang = [];
  renderKeranjang();
  document.getElementById('inpInvoice').value = '';
  renderRiwayat();
  modalForm.classList.remove('active');
  showToast('Pembelian berhasil disimpan!');
});

// ========== EDIT PEMBELIAN ==========
function editPembelian(id) {
  const pembelian = pembelianList.find(p => p.id === id);
  if (!pembelian) return;

  isEditMode = true;
  document.getElementById('modalTitle').innerHTML = '<i class="fas fa-edit" style="color:#1769C6;"></i> Edit Pembelian';
  document.getElementById('editId').value = pembelian.id;
  document.getElementById('inpInvoice').value = pembelian.no;
  keranjang = JSON.parse(JSON.stringify(pembelian.items));
  renderKeranjang();
  modalForm.classList.add('active');
  renderDropdowns();
  document.getElementById('selPemasok').value = pembelian.pemasokId;
  qty = 1;
  document.getElementById('inpJumlah').value = 1;
  document.getElementById('inpHarga').value = 0;
}

// ========== MODAL HAPUS ==========
let idToDelete = null;
const modalHapus = document.getElementById('modalHapus');

function bukaModalHapus(id) {
  idToDelete = id;
  modalHapus.classList.add('active');
}

document.getElementById('btnCancelHapus').addEventListener('click', () => {
  modalHapus.classList.remove('active');
  idToDelete = null;
});

document.getElementById('btnConfirmHapus').addEventListener('click', () => {
  if (!idToDelete) return;
  const pembelian = pembelianList.find(p => p.id === idToDelete);
  if (pembelian) {
    pembelian.items.forEach(item => {
      const prod = produkList.find(p => p.id === item.produkId);
      if (prod) prod.stok -= item.qty;
    });
    const pemasok = pemasokList.find(p => p.id === pembelian.pemasokId);
    if (pemasok) {
      pemasok.totalPembelian = (pemasok.totalPembelian || 0) - pembelian.total;
      pemasok.hutang = (pemasok.hutang || 0) - pembelian.total;
      pemasok.riwayatPembelian = pemasok.riwayatPembelian.filter(r => r.no !== pembelian.no);
      pemasok.riwayatHutang = pemasok.riwayatHutang.filter(r => r.no !== pembelian.no);
    }
  }
  pembelianList = pembelianList.filter(p => p.id !== idToDelete);
  simpanSemua();
  renderRiwayat();
  modalHapus.classList.remove('active');
  showToast('Pembelian dihapus');
  idToDelete = null;
});

modalHapus.addEventListener('click', (e) => {
  if (e.target === modalHapus) {
    modalHapus.classList.remove('active');
    idToDelete = null;
  }
});

// ========== INIT ==========
renderDropdowns();
renderKeranjang();
renderRiwayat();