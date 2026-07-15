const token = localStorage.getItem('token');
if (!token) window.location.href = '/login.html';

document.getElementById('toggleSidebarBtn').addEventListener('click', () => {
  document.getElementById('sidebar').classList.toggle('collapsed');
});
document.getElementById('logoutSidebar').addEventListener('click', (e) => {
  e.preventDefault(); localStorage.clear(); window.location.href = '/login.html';
});

let pelangganList = [
  { id:1, nama:'Budi Santoso', telepon:'081234567890', email:'budi@email.com', alamat:'Jl. Melati No.12, Jakarta', totalBelanja:450000, hutang:50000, poin:120 },
  { id:2, nama:'Ani Wijaya', telepon:'085678901234', email:'ani@email.com', alamat:'Jl. Mawar No.5, Bandung', totalBelanja:280000, hutang:0, poin:80 },
  { id:3, nama:'Cici Putri', telepon:'081345678901', email:'cici@email.com', alamat:'Jl. Anggrek No.8, Surabaya', totalBelanja:150000, hutang:15000, poin:40 },
  { id:4, nama:'Dodi Kusuma', telepon:'087890123456', email:'dodi@email.com', alamat:'Jl. Dahlia No.20, Medan', totalBelanja:520000, hutang:0, poin:150 },
  { id:5, nama:'Eka Rahayu', telepon:'082345678901', email:'eka@email.com', alamat:'Jl. Kenanga No.3, Semarang', totalBelanja:0, hutang:0, poin:0 },
];
let nextId = 6;

function render() {
  const keyword = document.getElementById('searchPelanggan').value.toLowerCase();
  const filtered = pelangganList.filter(p => p.nama.toLowerCase().includes(keyword) || p.telepon.includes(keyword));

  // Stats
  const totalPelanggan = pelangganList.length;
  const totalHutang = pelangganList.reduce((s,p) => s + p.hutang, 0);
  const totalBelanja = pelangganList.reduce((s,p) => s + p.totalBelanja, 0);
  document.getElementById('statsRow').innerHTML = `
    <div class="stat-mini">
      <div class="icon blue"><i class="fas fa-users"></i></div>
      <div class="info"><div class="value">${totalPelanggan}</div><div class="label">Total Pelanggan</div></div>
    </div>
    <div class="stat-mini">
      <div class="icon green"><i class="fas fa-shopping-cart"></i></div>
      <div class="info"><div class="value">Rp ${totalBelanja.toLocaleString('id-ID')}</div><div class="label">Total Belanja</div></div>
    </div>
    <div class="stat-mini">
      <div class="icon red"><i class="fas fa-file-invoice"></i></div>
      <div class="info"><div class="value">Rp ${totalHutang.toLocaleString('id-ID')}</div><div class="label">Total Hutang</div></div>
    </div>
  `;

  // Table
  document.getElementById('tableBody').innerHTML = filtered.map(p => `
    <tr data-id="${p.id}">
      <td>
        <div class="avatar-cell">
          <div class="avatar-mini">${p.nama.charAt(0)}</div>
          <strong>${p.nama}</strong>
        </div>
      </td>
      <td>${p.telepon}</td>
      <td>${p.alamat.substring(0,30)}...</td>
      <td>Rp ${p.totalBelanja.toLocaleString('id-ID')}</td>
      <td>${p.hutang > 0 ? `<span class="badge-hutang">Rp ${p.hutang.toLocaleString('id-ID')}</span>` : 'Rp 0'}</td>
      <td><span class="badge-poin">${p.poin} pts</span></td>
      <td style="text-align:right;">
        <button class="aksi-btn edit-btn" data-id="${p.id}"><i class="fas fa-pen"></i></button>
        <button class="aksi-btn danger delete-btn" data-id="${p.id}"><i class="fas fa-trash"></i></button>
      </td>
    </tr>
  `).join('');

  // Events
  document.querySelectorAll('#tableBody tr').forEach(row => {
    row.addEventListener('click', (e) => {
      if (e.target.closest('button')) return;
      bukaDetail(parseInt(row.dataset.id));
    });
  });
  document.querySelectorAll('.edit-btn').forEach(btn => btn.addEventListener('click', (e) => { e.stopPropagation(); bukaForm(parseInt(btn.dataset.id)); }));
  document.querySelectorAll('.delete-btn').forEach(btn => btn.addEventListener('click', (e) => { e.stopPropagation(); hapus(parseInt(btn.dataset.id)); }));
}
document.getElementById('searchPelanggan').addEventListener('input', render);

// Modal
const modal = document.getElementById('modalPelanggan');
document.getElementById('btnTambah').addEventListener('click', () => {
  document.getElementById('modalTitle').textContent = 'Tambah Pelanggan';
  document.getElementById('editId').value = '';
  document.getElementById('inpNama').value = '';
  document.getElementById('inpTelepon').value = '';
  document.getElementById('inpEmail').value = '';
  document.getElementById('inpAlamat').value = '';
  modal.classList.add('active');
});
function bukaForm(id) {
  const p = pelangganList.find(pl => pl.id === id);
  if (!p) return;
  document.getElementById('modalTitle').textContent = 'Edit Pelanggan';
  document.getElementById('editId').value = p.id;
  document.getElementById('inpNama').value = p.nama;
  document.getElementById('inpTelepon').value = p.telepon;
  document.getElementById('inpEmail').value = p.email;
  document.getElementById('inpAlamat').value = p.alamat;
  modal.classList.add('active');
}
document.getElementById('btnCancel').addEventListener('click', () => modal.classList.remove('active'));
document.getElementById('btnSimpan').addEventListener('click', () => {
  const id = document.getElementById('editId').value;
  const nama = document.getElementById('inpNama').value.trim();
  const telepon = document.getElementById('inpTelepon').value.trim();
  const email = document.getElementById('inpEmail').value.trim();
  const alamat = document.getElementById('inpAlamat').value.trim();
  if (!nama || !telepon) return alert('Nama & Telepon wajib');
  if (id) {
    const p = pelangganList.find(pl => pl.id === parseInt(id));
    if (p) { p.nama = nama; p.telepon = telepon; p.email = email; p.alamat = alamat; }
  } else {
    pelangganList.push({ id: nextId++, nama, telepon, email, alamat, totalBelanja:0, hutang:0, poin:0 });
  }
  modal.classList.remove('active');
  render();
});
function hapus(id) {
  if (confirm('Hapus pelanggan ini?')) {
    pelangganList = pelangganList.filter(p => p.id !== id);
    render();
  }
}

// Slide Panel Detail
const panel = document.getElementById('panelDetail');
const overlay = document.getElementById('overlay');
overlay.addEventListener('click', tutupPanel);

function bukaDetail(id) {
  const p = pelangganList.find(pl => pl.id === id);
  if (!p) return;
  document.getElementById('panelHeader').innerHTML = `
    <div class="avatar-lg">${p.nama.charAt(0)}</div>
    <div>
      <h3>${p.nama}</h3>
      <div class="phone">${p.telepon}</div>
    </div>
    <button class="btn-close" id="btnClosePanel">&times;</button>
  `;
  document.getElementById('panelBody').innerHTML = `
    <div class="detail-card">
      <div class="detail-row"><span class="label">Email</span><span class="value">${p.email || '-'}</span></div>
      <div class="detail-row"><span class="label">Alamat</span><span class="value">${p.alamat}</span></div>
    </div>
    <div class="detail-card">
      <div class="detail-row"><span class="label">Total Belanja</span><span class="value">Rp ${p.totalBelanja.toLocaleString('id-ID')}</span></div>
      <div class="detail-row"><span class="label">Hutang</span><span class="value">Rp ${p.hutang.toLocaleString('id-ID')}</span></div>
      <div class="detail-row"><span class="label">Poin</span><span class="value">${p.poin}</span></div>
    </div>
    <h4 style="margin-bottom:12px;">Riwayat Transaksi</h4>
    <div class="detail-card" style="max-height:200px;overflow-y:auto;">
      <table class="mini-table">
        <tr><td>12/07/2026</td><td>INV001</td><td style="text-align:right;">Rp 45.000</td></tr>
        <tr><td>11/07/2026</td><td>INV003</td><td style="text-align:right;">Rp 30.000</td></tr>
        <tr><td>10/07/2026</td><td>INV005</td><td style="text-align:right;">Rp 75.000</td></tr>
      </table>
    </div>
    <button class="btn-primary" id="btnKasbon" style="width:100%;margin-top:16px;"><i class="fas fa-file-invoice"></i> Tambah Kasbon</button>
  `;
  panel.classList.add('active');
  overlay.classList.add('active');

  document.getElementById('btnClosePanel').addEventListener('click', tutupPanel);
  document.getElementById('btnKasbon').addEventListener('click', () => {
    const nominal = prompt('Masukkan nominal kasbon (Rp):');
    if (nominal && !isNaN(nominal)) {
      p.hutang += parseInt(nominal);
      bukaDetail(id);
      render();
    }
  });
}

function tutupPanel() {
  panel.classList.remove('active');
  overlay.classList.remove('active');
}

render();