const token = localStorage.getItem('token');
if (!token) window.location.href = '/login.html';

document.getElementById('toggleSidebarBtn').addEventListener('click', () => {
  document.getElementById('sidebar').classList.toggle('collapsed');
});
document.getElementById('logoutSidebar').addEventListener('click', (e) => {
  e.preventDefault(); localStorage.clear(); window.location.href = '/login.html';
});

let pemasokList = [
  {
    id:1, nama:'Toko Berkah Jaya', kontak:'081234567890', alamat:'Jl. Pasar Baru No.10, Jakarta',
    totalPembelian:2500000, hutang:500000,
    riwayatPembelian: [
      { tgl:'2026-07-10', no:'PO001', item:'Kopi bubuk 20kg', total:1500000 },
      { tgl:'2026-07-05', no:'PO002', item:'Gula pasir 50kg', total:1000000 },
    ],
    riwayatHutang: [
      { tgl:'2026-07-10', no:'PO001', jumlah:500000, sisa:500000, status:'Belum Lunas' },
    ]
  },
  {
    id:2, nama:'CV Maju Makmur', kontak:'085678901234', alamat:'Jl. Industri No.5, Bandung',
    totalPembelian:1800000, hutang:0,
    riwayatPembelian: [
      { tgl:'2026-06-20', no:'PO003', item:'Minyak goreng 30L', total:1800000 },
    ],
    riwayatHutang: []
  },
  {
    id:3, nama:'UD Sentosa', kontak:'081345678901', alamat:'Jl. Raya No.20, Surabaya',
    totalPembelian:3200000, hutang:750000,
    riwayatPembelian: [
      { tgl:'2026-07-12', no:'PO004', item:'Beras 100kg', total:2000000 },
      { tgl:'2026-07-08', no:'PO005', item:'Telur 50 tray', total:1200000 },
    ],
    riwayatHutang: [
      { tgl:'2026-07-12', no:'PO004', jumlah:2000000, sisa:750000, status:'Cicilan' },
    ]
  },
  {
    id:4, nama:'PT Sumber Rezeki', kontak:'087890123456', alamat:'Jl. Gatot Subroto No.15, Medan',
    totalPembelian:500000, hutang:0,
    riwayatPembelian: [
      { tgl:'2026-06-15', no:'PO006', item:'Susu kental 10 karton', total:500000 },
    ],
    riwayatHutang: []
  },
  {
    id:5, nama:'CV Bintang Timur', kontak:'082345678901', alamat:'Jl. Diponegoro No.8, Semarang',
    totalPembelian:0, hutang:0,
    riwayatPembelian: [],
    riwayatHutang: []
  },
];
let nextId = 6;

function render() {
  const keyword = document.getElementById('searchPemasok').value.toLowerCase();
  const filtered = pemasokList.filter(p => p.nama.toLowerCase().includes(keyword) || p.kontak.includes(keyword));

  const totalPemasok = pemasokList.length;
  const totalPembelian = pemasokList.reduce((s,p) => s + p.totalPembelian, 0);
  const totalHutang = pemasokList.reduce((s,p) => s + p.hutang, 0);

  document.getElementById('statsRow').innerHTML = `
    <div class="stat-mini">
      <div class="icon blue"><i class="fas fa-truck"></i></div>
      <div class="info"><div class="value">${totalPemasok}</div><div class="label">Total Pemasok</div></div>
    </div>
    <div class="stat-mini">
      <div class="icon green"><i class="fas fa-cart-arrow-down"></i></div>
      <div class="info"><div class="value">Rp ${totalPembelian.toLocaleString('id-ID')}</div><div class="label">Total Pembelian</div></div>
    </div>
    <div class="stat-mini">
      <div class="icon orange"><i class="fas fa-file-invoice"></i></div>
      <div class="info"><div class="value">Rp ${totalHutang.toLocaleString('id-ID')}</div><div class="label">Total Hutang</div></div>
    </div>
  `;

  document.getElementById('tableBody').innerHTML = filtered.map(p => `
    <tr data-id="${p.id}">
      <td>
        <div class="avatar-cell">
          <div class="avatar-mini">${p.nama.charAt(0)}</div>
          <strong>${p.nama}</strong>
        </div>
      </td>
      <td>${p.kontak}</td>
      <td>${p.alamat.substring(0,30)}...</td>
      <td>Rp ${p.totalPembelian.toLocaleString('id-ID')}</td>
      <td>${p.hutang > 0 ? `<span class="badge-hutang">Rp ${p.hutang.toLocaleString('id-ID')}</span>` : 'Rp 0'}</td>
      <td style="text-align:right;">
        <button class="aksi-btn edit-btn" data-id="${p.id}"><i class="fas fa-pen"></i></button>
        <button class="aksi-btn danger delete-btn" data-id="${p.id}"><i class="fas fa-trash"></i></button>
      </td>
    </tr>
  `).join('');

  // Event klik baris -> buka panel detail
  document.querySelectorAll('#tableBody tr').forEach(row => {
    row.addEventListener('click', (e) => {
      if (e.target.closest('button')) return;
      bukaDetail(parseInt(row.dataset.id));
    });
  });
  document.querySelectorAll('.edit-btn').forEach(btn => btn.addEventListener('click', (e) => { e.stopPropagation(); bukaForm(parseInt(btn.dataset.id)); }));
  document.querySelectorAll('.delete-btn').forEach(btn => btn.addEventListener('click', (e) => { e.stopPropagation(); hapus(parseInt(btn.dataset.id)); }));
}
document.getElementById('searchPemasok').addEventListener('input', render);

// Modal
const modal = document.getElementById('modalPemasok');
document.getElementById('btnTambah').addEventListener('click', () => {
  document.getElementById('modalTitle').textContent = 'Tambah Pemasok';
  document.getElementById('editId').value = '';
  document.getElementById('inpNama').value = '';
  document.getElementById('inpKontak').value = '';
  document.getElementById('inpAlamat').value = '';
  modal.classList.add('active');
});
function bukaForm(id) {
  const p = pemasokList.find(s => s.id === id);
  if (!p) return;
  document.getElementById('modalTitle').textContent = 'Edit Pemasok';
  document.getElementById('editId').value = p.id;
  document.getElementById('inpNama').value = p.nama;
  document.getElementById('inpKontak').value = p.kontak;
  document.getElementById('inpAlamat').value = p.alamat;
  modal.classList.add('active');
}
document.getElementById('btnCancel').addEventListener('click', () => modal.classList.remove('active'));
document.getElementById('btnSimpan').addEventListener('click', () => {
  const id = document.getElementById('editId').value;
  const nama = document.getElementById('inpNama').value.trim();
  const kontak = document.getElementById('inpKontak').value.trim();
  const alamat = document.getElementById('inpAlamat').value.trim();
  if (!nama || !kontak) return alert('Nama & Kontak wajib');
  if (id) {
    const p = pemasokList.find(s => s.id === parseInt(id));
    if (p) { p.nama = nama; p.kontak = kontak; p.alamat = alamat; }
  } else {
    pemasokList.push({ id: nextId++, nama, kontak, alamat, totalPembelian:0, hutang:0, riwayatPembelian:[], riwayatHutang:[] });
  }
  modal.classList.remove('active');
  render();
});
function hapus(id) {
  if (confirm('Hapus pemasok ini?')) {
    pemasokList = pemasokList.filter(p => p.id !== id);
    render();
  }
}

// ========== PANEL DETAIL ==========
const panel = document.getElementById('panelDetail');
const overlay = document.getElementById('overlay');
overlay.addEventListener('click', tutupPanel);

function bukaDetail(id) {
  const p = pemasokList.find(s => s.id === id);
  if (!p) return;

  document.getElementById('panelHeader').innerHTML = `
    <div class="avatar-lg">${p.nama.charAt(0)}</div>
    <div>
      <h3>${p.nama}</h3>
      <div class="sub">${p.kontak}</div>
    </div>
    <button class="btn-close" id="btnClosePanel">&times;</button>
  `;

  let pembelianRows = p.riwayatPembelian.length > 0
    ? p.riwayatPembelian.map(r => `<tr><td>${r.tgl}</td><td>${r.no}</td><td>${r.item}</td><td style="text-align:right;">Rp ${r.total.toLocaleString('id-ID')}</td></tr>`).join('')
    : '<tr><td colspan="4" style="color:#94A3B8;text-align:center;">Belum ada pembelian</td></tr>';

  let hutangRows = p.riwayatHutang.length > 0
    ? p.riwayatHutang.map(r => `<tr><td>${r.tgl}</td><td>${r.no}</td><td style="text-align:right;">Rp ${r.jumlah.toLocaleString('id-ID')}</td><td style="text-align:right;">Rp ${r.sisa.toLocaleString('id-ID')}</td><td><span class="badge-hutang">${r.status}</span></td></tr>`).join('')
    : '<tr><td colspan="5" style="color:#94A3B8;text-align:center;">Tidak ada hutang</td></tr>';

  document.getElementById('panelBody').innerHTML = `
    <div class="detail-card">
      <div class="detail-row"><span class="label">Alamat</span><span class="value">${p.alamat}</span></div>
      <div class="detail-row"><span class="label">Total Pembelian</span><span class="value">Rp ${p.totalPembelian.toLocaleString('id-ID')}</span></div>
      <div class="detail-row"><span class="label">Total Hutang</span><span class="value" style="color:#DC2626;">Rp ${p.hutang.toLocaleString('id-ID')}</span></div>
    </div>
    <div class="section-title">Riwayat Pembelian</div>
    <div class="detail-card" style="max-height:180px;overflow-y:auto;">
      <table class="mini-table">
        <thead><tr><th>Tgl</th><th>No</th><th>Item</th><th style="text-align:right;">Total</th></tr></thead>
        <tbody>${pembelianRows}</tbody>
      </table>
    </div>
    <div class="section-title">Hutang Aktif</div>
    <div class="detail-card" style="max-height:150px;overflow-y:auto;">
      <table class="mini-table">
        <thead><tr><th>Tgl</th><th>No</th><th style="text-align:right;">Jumlah</th><th style="text-align:right;">Sisa</th><th>Status</th></tr></thead>
        <tbody>${hutangRows}</tbody>
      </table>
    </div>
    <button class="btn-primary" id="btnBayarHutang" style="width:100%;margin-top:16px;"><i class="fas fa-money-bill-wave"></i> Catat Pembayaran</button>
    <button class="btn-cancel" id="btnTambahPembelian" style="width:100%;margin-top:8px;background:#F1F5F9;color:#1F2937;border:none;padding:12px;border-radius:12px;font-weight:600;cursor:pointer;">
      <i class="fas fa-cart-plus"></i> Tambah Pembelian
    </button>
  `;

  panel.classList.add('active');
  overlay.classList.add('active');

  document.getElementById('btnClosePanel').addEventListener('click', tutupPanel);

  document.getElementById('btnBayarHutang').addEventListener('click', () => {
    const nominal = prompt('Masukkan jumlah pembayaran (Rp):');
    if (nominal && !isNaN(nominal)) {
      const bayar = parseInt(nominal);
      if (bayar <= 0) return;
      // Kurangi hutang di pemasok
      p.hutang = Math.max(0, p.hutang - bayar);
      // Kurangi sisa di setiap hutang (mulai dari yang paling lama)
      let sisaBayar = bayar;
      for (let h of p.riwayatHutang) {
        if (sisaBayar <= 0) break;
        if (h.sisa > 0) {
          const kurangi = Math.min(h.sisa, sisaBayar);
          h.sisa -= kurangi;
          sisaBayar -= kurangi;
          if (h.sisa === 0) h.status = 'Lunas';
          else h.status = 'Cicilan';
        }
      }
      bukaDetail(id);
      render();
    }
  });

  document.getElementById('btnTambahPembelian').addEventListener('click', () => {
    alert('Fitur ini akan terhubung ke halaman Pembelian (coming soon).');
  });
}

function tutupPanel() {
  panel.classList.remove('active');
  overlay.classList.remove('active');
}

render();