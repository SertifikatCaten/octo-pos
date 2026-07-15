const token = localStorage.getItem('token');
const user = JSON.parse(localStorage.getItem('user') || '{}');
if (!token) window.location.href = '/login.html';

// ========== LOGOUT ==========
document.getElementById('logoutSidebar').addEventListener('click', (e) => {
  e.preventDefault();
  localStorage.clear();
  window.location.href = '/login.html';
});

// ========== SIDEBAR TOGGLE ==========
document.getElementById('toggleSidebarBtn').addEventListener('click', function() {
  const sidebar = document.getElementById('sidebar');
  sidebar.classList.toggle('collapsed');
});

// ========== TANGGAL HARI INI ==========
document.getElementById('todayDate').textContent = new Date().toLocaleDateString('id-ID', {
  day: 'numeric', month: 'long', year: 'numeric'
});

// ========== REFRESH ==========
document.getElementById('refreshDashboard').addEventListener('click', loadDashboard);

// ========== FUNGSI GABUNGAN KEUANGAN ==========
function getGabunganTransaksi() {
  const manual = JSON.parse(localStorage.getItem('keuanganList') || '[]');
  const kasir = JSON.parse(localStorage.getItem('kasirKeuanganList') || '[]');
  const pembelian = JSON.parse(localStorage.getItem('pembelianKeuanganList') || '[]');

  const kasirFormatted = kasir.map(item => ({
    ...item,
    jenis: 'masuk',
    kategori: item.kategori || 'Penjualan',
    deskripsi: item.deskripsi || 'Transaksi Kasir',
    jumlah: item.jumlah || 0,
    sumber: 'kasir'
  }));

  const pembelianFormatted = pembelian.map(item => ({
    ...item,
    jenis: 'keluar',
    kategori: item.kategori || 'Pembelian',
    deskripsi: item.deskripsi || 'Pembelian Stok',
    jumlah: item.jumlah || 0,
    sumber: 'pembelian'
  }));

  return [...manual, ...kasirFormatted, ...pembelianFormatted];
}

// ========== LOAD DASHBOARD ==========
async function loadDashboard() {
  const today = new Date().toISOString().split('T')[0];
  const kasirTransactions = JSON.parse(localStorage.getItem('kasirKeuanganList') || '[]');

  // Total penjualan hari ini
  const penjualanHariIni = kasirTransactions
    .filter(t => t.tgl === today)
    .reduce((sum, t) => sum + (t.jumlah || 0), 0);
  const totalTransaksiHariIni = kasirTransactions.filter(t => t.tgl === today).length;

  // Rata‑rata transaksi
  const rataRata = totalTransaksiHariIni > 0
    ? Math.round(penjualanHariIni / totalTransaksiHariIni)
    : 0;

  // Total diskon asli dari transaksi hari ini
  const totalDiskonHariIni = kasirTransactions
    .filter(t => t.tgl === today)
    .reduce((sum, t) => sum + (t.diskon || 0), 0);

  // Update kartu utama
  document.getElementById('totalPenjualanHariIni').textContent = 'Rp ' + penjualanHariIni.toLocaleString('id-ID');
  document.getElementById('totalTransaksiHariIni').textContent = `${totalTransaksiHariIni} Transaksi`;
  document.getElementById('rataTransaksi').textContent = totalTransaksiHariIni > 0
    ? 'Rp ' + rataRata.toLocaleString('id-ID')
    : 'Rp 0';
  document.getElementById('totalPenjualanBulanIni').textContent = 'Rp ' + penjualanHariIni.toLocaleString('id-ID');
  document.getElementById('totalDiskonHariIni').textContent = 'Rp ' + totalDiskonHariIni.toLocaleString('id-ID');
  document.getElementById('namaToko').textContent = user.nama_toko || 'User';

  // Staff teratas
  try {
    const staffRes = await fetch('/api/reports/kasir', {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    const topStaffRow = document.getElementById('topStaffRow');
    if (staffRes.ok) {
      const staffData = await staffRes.json();
      const staffList = (staffData.kasir || []).slice(0, 4);
      if (staffList.length === 0) {
        topStaffRow.innerHTML = '<span style="color:#9CA3AF;">Belum ada data</span>';
      } else {
        let avatarsHtml = '';
        staffList.forEach(s => {
          const initial = s.nama_kasir ? s.nama_kasir.charAt(0).toUpperCase() : 'U';
          const bgColor = '#' + Math.floor(Math.random()*16777215).toString(16).padStart(6, '0');
          avatarsHtml += `<div class="avatar-stack" style="background:${bgColor};">${initial}</div>`;
        });
        if (staffList.length < 4) avatarsHtml += '<div class="avatar-more">+0</div>';
        topStaffRow.innerHTML = avatarsHtml;
      }
    } else {
      topStaffRow.innerHTML = '<span style="color:#9CA3AF;">Data tidak tersedia</span>';
    }
  } catch (err) {
    document.getElementById('topStaffRow').innerHTML = '<span style="color:#9CA3AF;">Gagal memuat</span>';
  }

  // Riwayat transaksi
  let transactions = [];
  try {
    const txRes = await fetch('/api/transactions?limit=1000', {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    if (txRes.ok) {
      const txData = await txRes.json();
      transactions = txData.transactions || [];
    }
  } catch (err) {
    console.warn('Gagal fetch API transaksi, pakai localStorage');
  }

  if (transactions.length === 0) {
    transactions = kasirTransactions.map(t => ({
      id: t.id,
      created_at: t.tgl + 'T12:00:00Z',
      metode_pembayaran: 'tunai',
      total: t.jumlah
    }));
  }

  window.allTransactions = transactions;
  window.currentPage = 1;
  renderTransactionPage(1);

  // Grafik batang 6 bulan terakhir
  const monthlyData = new Array(6).fill(0);
  const todayDate = new Date();
  kasirTransactions.forEach(t => {
    const date = new Date(t.tgl);
    const monthDiff = (todayDate.getFullYear() - date.getFullYear()) * 12 + (todayDate.getMonth() - date.getMonth());
    if (monthDiff >= 0 && monthDiff < 6) {
      monthlyData[5 - monthDiff] += t.jumlah;
    }
  });
  renderOrderBarChartFromData(monthlyData);

  // Grafik garis 7 hari terakhir
  const dailySales = new Array(7).fill(0);
  for (let i = 0; i < 7; i++) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const dateStr = d.toISOString().split('T')[0];
    dailySales[6 - i] = kasirTransactions
      .filter(t => t.tgl === dateStr)
      .reduce((sum, t) => sum + (t.jumlah || 0), 0);
  }
  renderDailyLineChart(dailySales);

  // Papan stok
  await loadStokAlertBoard();

  setTimeout(alignCards, 200);
}

// ========== GRAFIK BATANG ==========
function renderOrderBarChartFromData(dataValues) {
  const container = document.getElementById('orderBarChart');
  if (!container) return;
  const maxVal = Math.max(...dataValues, 1);
  const displayLabels = ['JAN','FEB','MAR','APR','MAY','JUN'];
  let html = '';
  dataValues.forEach((val, i) => {
    const percentage = Math.round((val / maxVal) * 100);
    const isActive = (i === dataValues.length - 1);
    html += `<div class="bar-item">
      <div class="bar-container">
        ${isActive ? `<div class="indicator-bubble">${percentage}%</div>` : ''}
        <div class="bar ${isActive ? 'active' : ''}" style="height: ${Math.max(percentage, 4)}px;"></div>
      </div>
      <span class="bar-label">${displayLabels[i] || ''}</span>
    </div>`;
  });
  container.innerHTML = html;
}

// ========== SVG LINE CHART ==========
function renderDailyLineChart(data) {
  const svg = document.getElementById('dailyLineChart');
  if (!svg || !data.length) return;
  const w = 300, h = 80, padY = 10;
  const maxVal = Math.max(...data, 1);
  const minVal = Math.min(...data, 0);
  const range = maxVal - minVal || 1;

  const pts = data.map((v, i) => ({
    x: (i / (data.length - 1)) * w,
    y: h - padY - ((v - minVal) / range) * (h - padY * 2)
  }));

  function catmullRomToBezier(p0, p1, p2, p3) {
    const cp1 = { x: p1.x + (p2.x - p0.x) / 6, y: p1.y + (p2.y - p0.y) / 6 };
    const cp2 = { x: p2.x - (p3.x - p1.x) / 6, y: p2.y - (p3.y - p1.y) / 6 };
    return { cp1, cp2 };
  }

  const extended = [
    { x: pts[0].x - (pts[1]?.x - pts[0]?.x || 20), y: pts[0].y },
    ...pts,
    { x: pts[pts.length - 1].x + (pts[pts.length - 1]?.x - pts[pts.length - 2]?.x || 20), y: pts[pts.length - 1].y }
  ];

  let pathParts = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = extended[i], p1 = extended[i + 1], p2 = extended[i + 2], p3 = extended[i + 3];
    const { cp1, cp2 } = catmullRomToBezier(p0, p1, p2, p3);
    if (i === 0) pathParts.push(`M ${p1.x.toFixed(2)} ${p1.y.toFixed(2)}`);
    pathParts.push(`C ${cp1.x.toFixed(2)} ${cp1.y.toFixed(2)}, ${cp2.x.toFixed(2)} ${cp2.y.toFixed(2)}, ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`);
  }

  const linePath = pathParts.join(' ');
  const areaPath = linePath + ` L ${w} ${h} L 0 ${h} Z`;

  const midIdx = Math.floor(pts.length / 2);
  const midPoint = pts[midIdx];

  svg.setAttribute('shape-rendering', 'auto');
  svg.innerHTML = `
    <defs>
      <linearGradient id="lineGrad" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="#1769C6" stop-opacity="0.3"/>
        <stop offset="100%" stop-color="#1769C6" stop-opacity="0"/>
      </linearGradient>
    </defs>
    <path d="${areaPath}" fill="url(#lineGrad)" />
    <path d="${linePath}" fill="none" stroke="#1769C6" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round" />
    <circle cx="${midPoint.x.toFixed(2)}" cy="${midPoint.y.toFixed(2)}" r="4" fill="#1769C6" />
  `;
}

// ========== PAGINASI TRANSAKSI ==========
const ITEMS_PER_PAGE = 10;
window.allTransactions = [];
window.currentPage = 1;

function renderTransactionPage(page) {
  const tbody = document.getElementById('orderHistoryBody');
  const info = document.getElementById('riwayatInfo');
  const transactions = window.allTransactions;
  const start = (page - 1) * ITEMS_PER_PAGE;
  const end = start + ITEMS_PER_PAGE;
  const pageData = transactions.slice(start, end);

  if (pageData.length === 0) {
    tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;color:#9CA3AF;">Tidak ada transaksi</td></tr>';
  } else {
    let html = '';
    pageData.forEach(tx => {
      const waktu = tx.created_at ? new Date(tx.created_at) : new Date();
      const tgl = waktu.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
      const jam = waktu.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
      const metode = tx.metode_pembayaran || 'tunai';
      const total = Number(tx.total).toLocaleString('id-ID');
      html += `<tr>
        <td><strong>#${String(tx.id).slice(-6)}</strong></td>
        <td>${tgl} ${jam}</td>
        <td>${metode}</td>
        <td><strong>Rp ${total}</strong></td>
        <td><span class="status-dot"></span> <span class="status-success">Success</span></td>
      </tr>`;
    });
    tbody.innerHTML = html;
  }
  info.textContent = `Menampilkan ${start + 1}-${Math.min(end, transactions.length)} dari ${transactions.length} transaksi`;

  const totalPages = Math.ceil(transactions.length / ITEMS_PER_PAGE);
  const pagDiv = document.getElementById('pagination');
  let pagHtml = '';
  pagHtml += `<button class="pagination-btn" data-page="${page - 1}" ${page === 1 ? 'disabled' : ''}><i class="fas fa-chevron-left"></i></button>`;
  pagHtml += `<span>Halaman ${page} dari ${totalPages || 1}</span>`;
  pagHtml += `<button class="pagination-btn" data-page="${page + 1}" ${page === totalPages ? 'disabled' : ''}><i class="fas fa-chevron-right"></i></button>`;
  pagDiv.innerHTML = pagHtml;
}

document.getElementById('pagination').addEventListener('click', function(e) {
  const btn = e.target.closest('.pagination-btn');
  if (!btn || btn.disabled) return;
  const page = parseInt(btn.dataset.page, 10);
  if (!isNaN(page) && page >= 1 && page <= Math.ceil(window.allTransactions.length / ITEMS_PER_PAGE)) {
    window.currentPage = page;
    renderTransactionPage(page);
  }
});

// ========== PAPAN STOK ==========
async function loadStokAlertBoard() {
  const container = document.getElementById('stokAlertBoard');
  if (!container) return;

  let products = [];
  try {
    const res = await fetch('/api/products', {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    if (res.ok) {
      const data = await res.json();
      products = Array.isArray(data) ? data : (data.products || []);
    }
  } catch (err) {
    console.warn('Gagal fetch API produk, pakai localStorage');
  }

  if (products.length === 0) {
    products = JSON.parse(localStorage.getItem('produkList') || '[]');
    if (products.length === 0) {
      products = [
        { nama: 'Kentang Goreng', stok: 3 },
        { nama: 'Ayam Krispi', stok: 2 },
        { nama: 'Saus Sambal', stok: 1 }
      ];
    }
  }

  const stokMenipis = products.filter(p => (p.stok ?? 0) <= 5 && (p.stok ?? 0) >= 0);
  if (stokMenipis.length === 0) {
    container.innerHTML = `<div class="stok-safe-message"><i class="fas fa-check-circle"></i> Semua stok aman</div>`;
    return;
  }

  let html = '';
  stokMenipis.forEach(produk => {
    const nama = produk.nama || 'Produk';
    const stok = produk.stok ?? 0;
    html += `
    <div class="stok-alert-item">
      <div class="stok-alert-icon"><i class="fas fa-box-open"></i></div>
      <div class="stok-alert-body">
        <span class="stok-alert-name">${nama}</span>
        <div class="stok-alert-desc">
          <span>Stok menipis</span>
          <span class="stok-alert-badge">Sisa ${stok}</span>
        </div>
      </div>
    </div>`;
  });
  container.innerHTML = html;
}

// ========== ALIGN CARDS ==========
function alignCards() {
  const rataCard = document.getElementById('rataCard');
  const orderCard = document.getElementById('orderActivityCard');
  const ikhtisarCard = document.getElementById('ikhtisarCard');
  if (!rataCard || !orderCard) return;
  const rataRect = rataCard.getBoundingClientRect();
  const orderRect = orderCard.getBoundingClientRect();
  const targetHeight = rataRect.bottom - orderRect.top;
  if (targetHeight > 0) {
    orderCard.style.height = targetHeight + 'px';
    orderCard.style.flex = 'none';
    if (ikhtisarCard) {
      ikhtisarCard.style.height = targetHeight + 'px';
      ikhtisarCard.style.flex = 'none';
    }
  }
}

// ========== AUTO REFRESH ==========
window.addEventListener('focus', () => {
  loadDashboard();
});

window.addEventListener('storage', (e) => {
  if (e.key === 'kasirKeuanganList' || e.key === 'keuanganList' || e.key === 'pembelianKeuanganList' || e.key === 'mejaList') {
    loadDashboard();
  }
});

// ========== INIT ==========
loadDashboard();