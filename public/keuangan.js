const token = localStorage.getItem('token');
if (!token) window.location.href = '/login.html';

document.getElementById('toggleSidebarBtn').addEventListener('click', () => {
  document.getElementById('sidebar').classList.toggle('collapsed');
});
document.getElementById('logoutSidebar').addEventListener('click', (e) => {
  e.preventDefault(); localStorage.clear(); window.location.href = '/login.html';
});

// Data manual (input user)
let transaksiKeuangan = JSON.parse(localStorage.getItem('keuanganList') || '[]');
let idToDelete = null;
let chartKeuangan = null;

// Data awal jika kosong
if (transaksiKeuangan.length === 0) {
  const today = new Date().toISOString().split('T')[0];
  transaksiKeuangan = [
    { id:1, tgl:today, jenis:'masuk', kategori:'Penjualan', deskripsi:'Penjualan hari ini', jumlah:450000 },
    { id:2, tgl:today, jenis:'masuk', kategori:'Penjualan', deskripsi:'Penjualan siang', jumlah:320000 },
    { id:3, tgl:today, jenis:'keluar', kategori:'Biaya Operasional', deskripsi:'Listrik & Internet', jumlah:150000 },
    { id:4, tgl:today, jenis:'keluar', kategori:'Gaji Karyawan', deskripsi:'Gaji staff', jumlah:300000 },
    { id:5, tgl:today, jenis:'masuk', kategori:'Pemasukan Lain', deskripsi:'Bonus supplier', jumlah:100000 },
  ];
  simpanDataManual();
}

function simpanDataManual() {
  localStorage.setItem('keuanganList', JSON.stringify(transaksiKeuangan));
}

// Gabungkan semua sumber data keuangan
function getGabunganTransaksi() {
  const manual = JSON.parse(localStorage.getItem('keuanganList') || '[]');
  const kasir = JSON.parse(localStorage.getItem('kasirKeuanganList') || '[]');
  const pembelian = JSON.parse(localStorage.getItem('pembelianKeuanganList') || '[]');

  // Format data kasir agar seragam
  const kasirFormatted = kasir.map(item => ({
    id: item.id || Date.now() + Math.random(),
    tgl: item.tgl || new Date().toISOString().split('T')[0],
    jenis: 'masuk',
    kategori: item.kategori || 'Penjualan',
    deskripsi: item.deskripsi || 'Transaksi Kasir',
    jumlah: item.jumlah || 0,
    sumber: 'kasir' // tandai agar tidak bisa diedit manual
  }));

  // Format data pembelian agar seragam
  const pembelianFormatted = pembelian.map(item => ({
    id: item.id || Date.now() + Math.random(),
    tgl: item.tgl || new Date().toISOString().split('T')[0],
    jenis: 'keluar',
    kategori: item.kategori || 'Pembelian',
    deskripsi: item.deskripsi || 'Pembelian Stok',
    jumlah: item.jumlah || 0,
    sumber: 'pembelian'
  }));

  return [...manual, ...kasirFormatted, ...pembelianFormatted];
}

function render() {
  const filterJenis = document.getElementById('filterJenis').value;
  const filterBulan = document.getElementById('filterBulan').value;
  const today = new Date().toISOString().split('T')[0];

  const allTrans = getGabunganTransaksi();

  // Filter
  let filtered = allTrans;
  if (filterJenis !== 'semua') filtered = filtered.filter(t => t.jenis === filterJenis);
  if (filterBulan) filtered = filtered.filter(t => t.tgl.startsWith(filterBulan));

  // Statistik umum
  const totalMasuk = allTrans.filter(t => t.jenis === 'masuk').reduce((s, t) => s + t.jumlah, 0);
  const totalKeluar = allTrans.filter(t => t.jenis === 'keluar').reduce((s, t) => s + t.jumlah, 0);
  const labaBersih = totalMasuk - totalKeluar;

  // Statistik hari ini
  const todayMasuk = allTrans.filter(t => t.tgl === today && t.jenis === 'masuk').reduce((s, t) => s + t.jumlah, 0);
  const todayKeluar = allTrans.filter(t => t.tgl === today && t.jenis === 'keluar').reduce((s, t) => s + t.jumlah, 0);

  document.getElementById('statsRow').innerHTML = `
    <div class="stat-card">
      <div class="icon blue"><i class="fas fa-wallet"></i></div>
      <div class="info"><div class="value">Rp ${totalMasuk.toLocaleString('id-ID')}</div><div class="label">Total Pemasukan</div></div>
    </div>
    <div class="stat-card">
      <div class="icon red"><i class="fas fa-arrow-down"></i></div>
      <div class="info"><div class="value">Rp ${totalKeluar.toLocaleString('id-ID')}</div><div class="label">Total Pengeluaran</div></div>
    </div>
    <div class="stat-card">
      <div class="icon green"><i class="fas fa-chart-line"></i></div>
      <div class="info"><div class="value" style="color:${labaBersih >= 0 ? '#065F46' : '#991B1B'}">Rp ${labaBersih.toLocaleString('id-ID')}</div><div class="label">Laba Bersih</div></div>
    </div>
    <div class="stat-card">
      <div class="icon purple"><i class="fas fa-receipt"></i></div>
      <div class="info"><div class="value">${allTrans.length}</div><div class="label">Total Transaksi</div></div>
    </div>
  `;

  // Ringkasan hari ini
  document.getElementById('ringkasanHarian').innerHTML = `
    <h3><i class="fas fa-calendar-day"></i> Hari Ini</h3>
    <div class="ringkasan-item"><span class="label">Pemasukan</span><span class="value" style="color:#065F46;">Rp ${todayMasuk.toLocaleString('id-ID')}</span></div>
    <div class="ringkasan-item"><span class="label">Pengeluaran</span><span class="value" style="color:#991B1B;">Rp ${todayKeluar.toLocaleString('id-ID')}</span></div>
    <div class="ringkasan-item"><span class="label">Selisih</span><span class="value" style="color:${todayMasuk - todayKeluar >= 0 ? '#065F46' : '#991B1B'};">Rp ${(todayMasuk - todayKeluar).toLocaleString('id-ID')}</span></div>
  `;

  // Tabel (hanya data manual yang bisa diedit)
  document.getElementById('transaksiBody').innerHTML = filtered.map(t => `
    <tr>
      <td>${t.tgl}</td>
      <td>${t.kategori}</td>
      <td>${t.deskripsi} ${t.sumber ? `<small style="color:#64748B;">(${t.sumber})</small>` : ''}</td>
      <td><span class="${t.jenis === 'masuk' ? 'badge-masuk' : 'badge-keluar'}">${t.jenis === 'masuk' ? 'Masuk' : 'Keluar'}</span></td>
      <td>Rp ${t.jumlah.toLocaleString('id-ID')}</td>
      <td>
        ${!t.sumber ? `
          <button class="aksi-btn edit-btn" data-id="${t.id}"><i class="fas fa-pen"></i></button>
          <button class="aksi-btn danger hapus-btn" data-id="${t.id}"><i class="fas fa-trash"></i></button>
        ` : '<span style="color:#94A3B8;font-size:11px;">Otomatis</span>'}
      </td>
    </tr>
  `).join('');

  // Event edit & hapus (hanya data manual)
  document.querySelectorAll('.edit-btn').forEach(btn => btn.addEventListener('click', (e) => { e.stopPropagation(); editTransaksi(parseInt(btn.dataset.id)); }));
  document.querySelectorAll('.hapus-btn').forEach(btn => btn.addEventListener('click', (e) => { e.stopPropagation(); bukaModalHapus(parseInt(btn.dataset.id)); }));

  // Grafik
  renderChart(allTrans);
}

function renderChart(allTrans) {
  const bulan = ['Jul','Agu','Sep','Okt','Nov','Des'];
  const dataMasuk = [0,0,0,0,0,0];
  const dataKeluar = [0,0,0,0,0,0];
  allTrans.forEach(t => {
    const bln = new Date(t.tgl).getMonth() - 6; // asumsi mulai Juli (index 6)
    if (bln >= 0 && bln < 6) {
      if (t.jenis === 'masuk') dataMasuk[bln] += t.jumlah;
      else dataKeluar[bln] += t.jumlah;
    }
  });
  const ctx = document.getElementById('chartKeuangan')?.getContext('2d');
  if (ctx) {
    if (chartKeuangan) chartKeuangan.destroy();
    chartKeuangan = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: bulan,
        datasets: [
          { label:'Pemasukan', data:dataMasuk, backgroundColor:'#1769C6', borderRadius:8 },
          { label:'Pengeluaran', data:dataKeluar, backgroundColor:'#DC2626', borderRadius:8 }
        ]
      },
      options: { responsive:true, maintainAspectRatio:false }
    });
  }
}

// Filter
document.getElementById('filterJenis').addEventListener('change', render);
document.getElementById('filterBulan').addEventListener('change', render);

// Modal tambah (tetap untuk data manual)
const modal = document.getElementById('modalTransaksi');
let isEditMode = false;
document.getElementById('btnTambahTransaksi').addEventListener('click', () => {
  isEditMode = false;
  document.getElementById('modalTitle').innerHTML = '<i class="fas fa-plus-circle"></i> Tambah Transaksi';
  document.getElementById('editId').value = '';
  document.getElementById('selJenis').value = 'masuk';
  document.getElementById('selKategoriKeuangan').value = 'Penjualan';
  document.getElementById('inpTanggal').value = new Date().toISOString().split('T')[0];
  document.getElementById('inpDeskripsi').value = '';
  document.getElementById('inpJumlahKeuangan').value = 0;
  modal.classList.add('active');
});
document.getElementById('btnBatalTransaksi').addEventListener('click', () => modal.classList.remove('active'));
modal.addEventListener('click', (e) => { if (e.target === modal) modal.classList.remove('active'); });

document.getElementById('btnSimpanTransaksi').addEventListener('click', () => {
  const jenis = document.getElementById('selJenis').value;
  const kategori = document.getElementById('selKategoriKeuangan').value;
  const tgl = document.getElementById('inpTanggal').value;
  const deskripsi = document.getElementById('inpDeskripsi').value.trim();
  const jumlah = parseInt(document.getElementById('inpJumlahKeuangan').value) || 0;
  if (!deskripsi || jumlah <= 0) return showToast('Lengkapi data', 'error');

  if (isEditMode) {
    const id = parseInt(document.getElementById('editId').value);
    const t = transaksiKeuangan.find(tx => tx.id === id);
    if (t) {
      t.jenis = jenis; t.kategori = kategori; t.tgl = tgl; t.deskripsi = deskripsi; t.jumlah = jumlah;
    }
  } else {
    transaksiKeuangan.push({ id: Date.now(), tgl, jenis, kategori, deskripsi, jumlah });
  }
  simpanDataManual();
  modal.classList.remove('active');
  render();
  showToast('Transaksi disimpan');
});

function editTransaksi(id) {
  const t = transaksiKeuangan.find(tx => tx.id === id);
  if (!t) return;
  isEditMode = true;
  document.getElementById('modalTitle').innerHTML = '<i class="fas fa-edit"></i> Edit Transaksi';
  document.getElementById('editId').value = t.id;
  document.getElementById('selJenis').value = t.jenis;
  document.getElementById('selKategoriKeuangan').value = t.kategori;
  document.getElementById('inpTanggal').value = t.tgl;
  document.getElementById('inpDeskripsi').value = t.deskripsi;
  document.getElementById('inpJumlahKeuangan').value = t.jumlah;
  modal.classList.add('active');
}

// Modal hapus
const modalHapus = document.getElementById('modalHapus');
function bukaModalHapus(id) { idToDelete = id; modalHapus.classList.add('active'); }
document.getElementById('btnCancelHapus').addEventListener('click', () => { modalHapus.classList.remove('active'); idToDelete = null; });
modalHapus.addEventListener('click', (e) => { if (e.target === modalHapus) { modalHapus.classList.remove('active'); idToDelete = null; } });
document.getElementById('btnConfirmHapus').addEventListener('click', () => {
  if (!idToDelete) return;
  transaksiKeuangan = transaksiKeuangan.filter(t => t.id !== idToDelete);
  simpanDataManual();
  render();
  modalHapus.classList.remove('active');
  showToast('Transaksi dihapus');
  idToDelete = null;
});

// Ekspor (simulasi)
document.getElementById('btnExport').addEventListener('click', () => {
  const allTrans = getGabunganTransaksi();
  let csv = 'Tgl,Kategori,Deskripsi,Jenis,Jumlah\n';
  allTrans.forEach(t => {
    csv += `${t.tgl},${t.kategori},${t.deskripsi},${t.jenis},${t.jumlah}\n`;
  });
  const blob = new Blob([csv], { type:'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href = url; a.download = 'keuangan.csv'; a.click();
});

function showToast(pesan, type = 'sukses') {
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.style.background = type === 'error' ? '#DC2626' : '#10B981';
  toast.textContent = pesan;
  document.body.appendChild(toast);
  setTimeout(() => toast.remove(), 2000);
}

// Render ulang otomatis jika ada perubahan di localStorage dari halaman lain (tab berbeda)
window.addEventListener('storage', (e) => {
  if (e.key === 'kasirKeuanganList' || e.key === 'pembelianKeuanganList' || e.key === 'keuanganList') {
    render();
  }
});

// Auto-refresh saat tab Keuangan mendapatkan fokus (pindah tab)
window.addEventListener('focus', () => {
  render();
});

render();