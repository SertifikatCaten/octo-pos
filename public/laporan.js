const token = localStorage.getItem('token');
if (!token) window.location.href = '/login.html';

document.getElementById('toggleSidebarBtn').addEventListener('click', () => {
  document.getElementById('sidebar').classList.toggle('collapsed');
});
document.getElementById('logoutSidebar').addEventListener('click', (e) => {
  e.preventDefault(); localStorage.clear(); window.location.href = '/login.html';
});

const mainDiv = document.getElementById('laporanMain');

// Daftar laporan dengan ikon dan deskripsi
const reports = [
  { id:'ringkasan', icon:'fa-chart-pie', title:'Ringkasan Penjualan', desc:'Omzet, transaksi, rata‑rata' },
  { id:'transaksi', icon:'fa-receipt', title:'Transaksi Penjualan', desc:'Riwayat detail transaksi' },
  { id:'barang', icon:'fa-box', title:'Penjualan Barang', desc:'Produk terlaris & omzet' },
  { id:'kategori', icon:'fa-tags', title:'Penjualan Kategori', desc:'Performa per kategori' },
  { id:'pengunjung', icon:'fa-user', title:'Pengunjung', desc:'Statistik pelanggan harian' },
  { id:'stok', icon:'fa-boxes', title:'Arus Stok', desc:'Barang masuk & keluar' },
  { id:'labarugi', icon:'fa-scale-balanced', title:'Laba Rugi', desc:'Pendapatan vs beban' },
  { id:'keuangan', icon:'fa-money-bill-trend-up', title:'Arus Keuangan', desc:'Kas masuk & keluar' },
  { id:'metode', icon:'fa-credit-card', title:'Metode Pembayaran', desc:'Distribusi metode' },
  { id:'pembelian', icon:'fa-truck-fast', title:'Pembelian Barang', desc:'Stok dari pemasok' },
  { id:'modal', icon:'fa-sack-dollar', title:'Modal', desc:'Modal awal & perubahan' },
  { id:'biaya', icon:'fa-file-invoice', title:'Biaya', desc:'Pengeluaran operasional' },
  { id:'pajak', icon:'fa-landmark', title:'Pajak', desc:'Rekap PPN/service' },
  { id:'ppob', icon:'fa-bolt', title:'PPOB', desc:'Keuntungan transaksi PPOB' },
  { id:'poin', icon:'fa-star', title:'Poin', desc:'Loyalitas pelanggan' },
  { id:'promosi', icon:'fa-percent', title:'Promosi', desc:'Efektivitas promo' },
  { id:'komisi', icon:'fa-hand-holding-dollar', title:'Komisi Staff', desc:'Insentif karyawan' },
  { id:'cicilan', icon:'fa-rotate', title:'Cicilan', desc:'Pembayaran bertahap' }
];

// Render grid kartu laporan
function renderGrid() {
  let html = `<div class="page-title"><i class="fas fa-chart-line"></i> Laporan</div><div class="report-grid">`;
  reports.forEach(r => {
    html += `
      <div class="report-card" data-report="${r.id}">
        <i class="fas ${r.icon}"></i>
        <span class="card-label">${r.title}</span>
        <span class="card-desc">${r.desc}</span>
      </div>
    `;
  });
  html += `</div>`;
  mainDiv.innerHTML = html;
  document.querySelectorAll('.report-card').forEach(card => {
    card.addEventListener('click', () => {
      const reportId = card.dataset.report;
      renderDetail(reportId);
    });
  });
}

// Render detail laporan (sama seperti sebelumnya, tapi dengan tombol kembali)
function renderDetail(reportId) {
  const report = reports.find(r => r.id === reportId);
  let detailHtml = `
    <div class="detail-header">
      <button id="btnKembali"><i class="fas fa-arrow-left"></i> Kembali</button>
      <div class="page-title" style="margin-bottom:0;"><i class="fas ${report.icon}"></i> ${report.title}</div>
    </div>
    ${getReportContent(reportId)}
  `;
  mainDiv.innerHTML = detailHtml;
  document.getElementById('btnKembali').addEventListener('click', renderGrid);
  initCharts(reportId);
}

function getReportContent(reportId) {
  // sama seperti fungsi-fungsi sebelumnya (ringkasanPenjualan, transaksiPenjualan, dll.)
  switch(reportId) {
    case 'ringkasan': return ringkasanPenjualan();
    case 'transaksi': return transaksiPenjualan();
    case 'barang': return penjualanBarang();
    case 'kategori': return penjualanKategori();
    case 'pengunjung': return pengunjung();
    case 'stok': return arusStok();
    case 'labarugi': return labaRugi();
    case 'keuangan': return arusKeuangan();
    case 'metode': return metodePembayaran();
    case 'pembelian': return pembelianBarang();
    case 'modal': return modalReport();
    case 'biaya': return biaya();
    case 'pajak': return pajak();
    case 'ppob': return ppob();
    case 'poin': return poin();
    case 'promosi': return promosi();
    case 'komisi': return komisi();
    case 'cicilan': return cicilan();
    default: return '';
  }
}

// Fungsi konten laporan (sama persis seperti sebelumnya)
function ringkasanPenjualan() {
  return `
    <div class="cards-row">
      <div class="card-stat"><div class="icon"><i class="fas fa-money-bill"></i></div><div class="label">Omzet Hari Ini</div><div class="value">Rp 148.000</div></div>
      <div class="card-stat"><div class="icon"><i class="fas fa-receipt"></i></div><div class="label">Transaksi</div><div class="value">5</div></div>
      <div class="card-stat"><div class="icon"><i class="fas fa-chart-line"></i></div><div class="label">Rata‑rata</div><div class="value">Rp 29.600</div></div>
    </div>
    <div class="chart-box"><canvas id="chartRingkasan" height="100"></canvas></div>
    <div class="table-wrapper">${tabelTransaksi(dummyTransaksi())}</div>
  `;
}

function transaksiPenjualan() {
  return `
    <div class="date-filter">
      <input type="date" value="2026-07-12"><span>s/d</span><input type="date" value="2026-07-12">
      <button class="btn-simpan" style="width:auto;margin:0;">Filter</button>
    </div>
    <div class="table-wrapper">${tabelTransaksi(dummyTransaksi())}</div>
  `;
}

function penjualanBarang() {
  const data = [
    { nama:'Kopi Susu', terjual:24, omzet:240000 },
    { nama:'Nasi Goreng', terjual:18, omzet:270000 },
    { nama:'Es Teh', terjual:30, omzet:90000 },
  ];
  return `
    <div class="cards-row">
      <div class="card-stat"><div class="icon"><i class="fas fa-crown"></i></div><div class="label">Terlaris</div><div class="value">Kopi Susu</div></div>
    </div>
    <div class="chart-box"><canvas id="chartBarang" height="100"></canvas></div>
    <div class="table-wrapper">
      <table><thead><tr><th>Produk</th><th>Terjual</th><th>Omzet</th></tr></thead>
      <tbody>${data.map(d=>`<tr><td>${d.nama}</td><td>${d.terjual}</td><td>Rp ${d.omzet.toLocaleString('id-ID')}</td></tr>`).join('')}</tbody></table>
    </div>
  `;
}

function penjualanKategori() {
  return `
    <div class="chart-box"><canvas id="chartKategori" height="100"></canvas></div>
    <div class="table-wrapper">
      <table><thead><tr><th>Kategori</th><th>Omzet</th><th>%</th></tr></thead>
      <tbody><tr><td>Makanan</td><td>Rp 450.000</td><td>60%</td></tr><tr><td>Minuman</td><td>Rp 300.000</td><td>40%</td></tr></tbody></table>
    </div>
  `;
}

function pengunjung() {
  return `
    <div class="cards-row">
      <div class="card-stat"><div class="icon"><i class="fas fa-users"></i></div><div class="label">Hari Ini</div><div class="value">12</div></div>
    </div>
    <div class="chart-box"><canvas id="chartPengunjung" height="100"></canvas></div>
  `;
}

function arusStok() {
  const data = [
    { tgl:'2026-07-12', barang:'Kopi Susu', masuk:10, keluar:5 },
    { tgl:'2026-07-11', barang:'Nasi Goreng', masuk:0, keluar:3 },
  ];
  return `
    <div class="table-wrapper">
      <table><thead><tr><th>Tgl</th><th>Barang</th><th>Masuk</th><th>Keluar</th></tr></thead>
      <tbody>${data.map(d=>`<tr><td>${d.tgl}</td><td>${d.barang}</td><td>${d.masuk}</td><td>${d.keluar}</td></tr>`).join('')}</tbody></table>
    </div>
  `;
}

function labaRugi() {
  return `
    <div class="cards-row">
      <div class="card-stat"><div class="icon"><i class="fas fa-arrow-up"></i></div><div class="label">Pendapatan</div><div class="value">Rp 750.000</div></div>
      <div class="card-stat"><div class="icon"><i class="fas fa-arrow-down"></i></div><div class="label">Beban</div><div class="value">Rp 120.000</div></div>
      <div class="card-stat"><div class="icon"><i class="fas fa-chart-simple"></i></div><div class="label">Laba Bersih</div><div class="value">Rp 630.000</div></div>
    </div>
  `;
}

function arusKeuangan() {
  const data = [
    { tgl:'2026-07-12', deskripsi:'Penjualan', masuk:150000, keluar:0 },
    { tgl:'2026-07-12', deskripsi:'Beli bahan', masuk:0, keluar:50000 },
  ];
  return `
    <div class="table-wrapper">
      <table><thead><tr><th>Tgl</th><th>Deskripsi</th><th>Masuk</th><th>Keluar</th></tr></thead>
      <tbody>${data.map(d=>`<tr><td>${d.tgl}</td><td>${d.deskripsi}</td><td>Rp ${d.masuk.toLocaleString('id-ID')}</td><td>Rp ${d.keluar.toLocaleString('id-ID')}</td></tr>`).join('')}</tbody></table>
    </div>
  `;
}

function metodePembayaran() {
  return `
    <div class="chart-box"><canvas id="chartMetode" height="100"></canvas></div>
    <div class="table-wrapper">
      <table><thead><tr><th>Metode</th><th>Jumlah</th><th>Total</th></tr></thead>
      <tbody><tr><td>Tunai</td><td>3</td><td>Rp 95.000</td></tr><tr><td>QRIS</td><td>1</td><td>Rp 38.000</td></tr><tr><td>Transfer</td><td>1</td><td>Rp 15.000</td></tr></tbody></table>
    </div>
  `;
}

function pembelianBarang() {
  const data = [{ tgl:'2026-07-10', pemasok:'Toko Berkah', item:'Kopi bubuk 10kg', total:500000 }];
  return `
    <div class="table-wrapper">
      <table><thead><tr><th>Tgl</th><th>Pemasok</th><th>Item</th><th>Total</th></tr></thead>
      <tbody>${data.map(d=>`<tr><td>${d.tgl}</td><td>${d.pemasok}</td><td>${d.item}</td><td>Rp ${d.total.toLocaleString('id-ID')}</td></tr>`).join('')}</tbody></table>
    </div>
  `;
}

function modalReport() {
  return `
    <div class="cards-row">
      <div class="card-stat"><div class="icon"><i class="fas fa-piggy-bank"></i></div><div class="label">Modal Awal</div><div class="value">Rp 5.000.000</div></div>
      <div class="card-stat"><div class="icon"><i class="fas fa-plus"></i></div><div class="label">Tambahan</div><div class="value">Rp 1.000.000</div></div>
    </div>
  `;
}

function biaya() {
  const data = [
    { tgl:'2026-07-12', deskripsi:'Listrik', jumlah:200000 },
    { tgl:'2026-07-11', deskripsi:'Internet', jumlah:150000 },
  ];
  return `
    <div class="table-wrapper">
      <table><thead><tr><th>Tgl</th><th>Deskripsi</th><th>Jumlah</th></tr></thead>
      <tbody>${data.map(d=>`<tr><td>${d.tgl}</td><td>${d.deskripsi}</td><td>Rp ${d.jumlah.toLocaleString('id-ID')}</td></tr>`).join('')}</tbody></table>
    </div>
  `;
}

function pajak() {
  return `
    <div class="cards-row">
      <div class="card-stat"><div class="icon"><i class="fas fa-calculator"></i></div><div class="label">PPN Terkumpul</div><div class="value">Rp 75.000</div></div>
    </div>
  `;
}

function ppob() {
  const data = [{ tgl:'2026-07-12', layanan:'Pulsa 50rb', nominal:50000, fee:2000 }];
  return `
    <div class="table-wrapper">
      <table><thead><tr><th>Tgl</th><th>Layanan</th><th>Nominal</th><th>Fee</th></tr></thead>
      <tbody>${data.map(d=>`<tr><td>${d.tgl}</td><td>${d.layanan}</td><td>Rp ${d.nominal.toLocaleString('id-ID')}</td><td>Rp ${d.fee.toLocaleString('id-ID')}</td></tr>`).join('')}</tbody></table>
    </div>
  `;
}

function poin() {
  return `
    <div class="table-wrapper">
      <table><thead><tr><th>Pelanggan</th><th>Poin</th></tr></thead>
      <tbody><tr><td>Budi</td><td>150</td></tr><tr><td>Ani</td><td>80</td></tr></tbody></table>
    </div>
  `;
}

function promosi() {
  return `
    <div class="table-wrapper">
      <table><thead><tr><th>Promo</th><th>Digunakan</th><th>Omzet Tambahan</th></tr></thead>
      <tbody><tr><td>DISC10</td><td>2</td><td>Rp 20.000</td></tr></tbody></table>
    </div>
  `;
}

function komisi() {
  return `
    <div class="table-wrapper">
      <table><thead><tr><th>Staff</th><th>Penjualan</th><th>Komisi (5%)</th></tr></thead>
      <tbody><tr><td>Cici</td><td>Rp 300.000</td><td>Rp 15.000</td></tr></tbody></table>
    </div>
  `;
}

function cicilan() {
  return `
    <div class="table-wrapper">
      <table><thead><tr><th>Pelanggan</th><th>Sisa</th><th>Jatuh Tempo</th></tr></thead>
      <tbody><tr><td>Budi</td><td>Rp 45.000</td><td>20-07-2026</td></tr></tbody></table>
    </div>
  `;
}

// Tabel transaksi & dummy data (sama)
function dummyTransaksi() {
  return [
    { tgl:'2026-07-12 10:30', no:'INV001', pelanggan:'Budi', item:'Kopi Susu, Nasi Goreng', total:45000, metode:'Tunai' },
    { tgl:'2026-07-12 11:00', no:'INV002', pelanggan:'Ani', item:'Es Teh, Ayam Bakar', total:38000, metode:'QRIS' },
    { tgl:'2026-07-11 09:15', no:'INV003', pelanggan:'Cici', item:'Mie Ayam', total:15000, metode:'Transfer' },
    { tgl:'2026-07-11 12:45', no:'INV004', pelanggan:'Dodi', item:'Soto Ayam, Es Jeruk', total:30000, metode:'Tunai' },
    { tgl:'2026-07-10 08:00', no:'INV005', pelanggan:'Eka', item:'Nasi Uduk, Telur', total:20000, metode:'Kartu' },
  ];
}
function tabelTransaksi(data) {
  let rows = data.map(d => `<tr><td>${d.tgl}</td><td>${d.no}</td><td>${d.pelanggan}</td><td>${d.item}</td><td>Rp ${d.total.toLocaleString('id-ID')}</td><td>${d.metode}</td></tr>`).join('');
  return `<table><thead><tr><th>Tgl</th><th>No</th><th>Pelanggan</th><th>Item</th><th>Total</th><th>Metode</th></tr></thead><tbody>${rows}</tbody></table>`;
}

// Grafik (sama seperti sebelumnya)
let chartInstances = {};
function initCharts(reportId) {
  Object.values(chartInstances).forEach(c => c.destroy());
  chartInstances = {};
  const ctx = id => document.getElementById(id)?.getContext('2d');
  if (reportId === 'ringkasan') {
    const c = ctx('chartRingkasan');
    if (c) chartInstances.ringkasan = new Chart(c, {
      type: 'bar',
      data: {
        labels: ['Sen','Sel','Rab','Kam','Jum','Sab','Min'],
        datasets: [{ label:'Omzet (Rp)', data:[120000,150000,180000,140000,160000,190000,148000], backgroundColor:'#1769C6' }]
      }
    });
  } else if (reportId === 'barang') {
    const c = ctx('chartBarang');
    if (c) chartInstances.barang = new Chart(c, {
      type: 'bar',
      data: {
        labels: ['Kopi Susu','Nasi Goreng','Es Teh'],
        datasets: [{ label:'Terjual', data:[24,18,30], backgroundColor:'#10B981' }]
      }
    });
  } else if (reportId === 'kategori') {
    const c = ctx('chartKategori');
    if (c) chartInstances.kategori = new Chart(c, {
      type: 'doughnut',
      data: {
        labels: ['Makanan','Minuman'],
        datasets: [{ data:[60,40], backgroundColor:['#F59E0B','#0891B2'] }]
      }
    });
  } else if (reportId === 'pengunjung') {
    const c = ctx('chartPengunjung');
    if (c) chartInstances.pengunjung = new Chart(c, {
      type: 'line',
      data: {
        labels: ['Sen','Sel','Rab','Kam','Jum','Sab','Min'],
        datasets: [{ label:'Pengunjung', data:[10,12,15,11,14,18,12], borderColor:'#1769C6', fill:false }]
      }
    });
  } else if (reportId === 'metode') {
    const c = ctx('chartMetode');
    if (c) chartInstances.metode = new Chart(c, {
      type: 'pie',
      data: {
        labels: ['Tunai','QRIS','Transfer'],
        datasets: [{ data:[3,1,1], backgroundColor:['#1769C6','#10B981','#F59E0B'] }]
      }
    });
  }
}

// Inisialisasi grid saat halaman dibuka
renderGrid();