const token = localStorage.getItem('token');
if (!token) window.location.href = '/login.html';

document.getElementById('toggleSidebarBtn').addEventListener('click', () => {
  document.getElementById('sidebar').classList.toggle('collapsed');
});
document.getElementById('logoutSidebar').addEventListener('click', (e) => {
  e.preventDefault(); localStorage.clear(); window.location.href = '/login.html';
});

// Data layanan
const mainServices = [
  { name: "PULSA", icon: "fa-solid fa-mobile-screen-button", desc: "Isi ulang pulsa", kategori: "pulsa" },
  { name: "LISTRIK", icon: "fa-solid fa-lightbulb", desc: "Token & Tagihan", kategori: "token" },
  { name: "PAKET DATA", icon: "fa-solid fa-wifi", desc: "Internet Murah", kategori: "data" },
  { name: "VOUCHER", icon: "fa-solid fa-gamepad", desc: "Game & Digital", kategori: "voucher" }
];

const otherServices = [
  { name: "E-Money", icon: "fa-solid fa-credit-card", kategori: "ewallet" },
  { name: "BPJS", icon: "fa-solid fa-heart-pulse", kategori: "tagihan" },
  { name: "PDAM", icon: "fa-solid fa-droplet", kategori: "tagihan" },
  { name: "Internet", icon: "fa-solid fa-globe", kategori: "tagihan" },
  { name: "Asuransi", icon: "fa-solid fa-shield-halved", kategori: "tagihan" },
  { name: "Tiket Kereta", icon: "fa-solid fa-train", kategori: "tiket" }
];

// Data provider & nominal
const dataPPOB = {
  pulsa: {
    providers: [
      { nama:'Telkomsel', kode:'TSEL' },
      { nama:'Indosat', kode:'INDOSAT' },
      { nama:'XL Axiata', kode:'XL' },
      { nama:'Tri (3)', kode:'TRI' },
      { nama:'Smartfren', kode:'SMARTFREN' },
    ],
    nominals: [5000, 10000, 20000, 25000, 50000, 100000],
  },
  data: {
    providers: [
      { nama:'Telkomsel', kode:'TSEL' },
      { nama:'Indosat', kode:'INDOSAT' },
      { nama:'XL Axiata', kode:'XL' },
    ],
    nominals: [10000, 25000, 50000, 100000],
  },
  token: {
    providers: [
      { nama:'PLN Prabayar', kode:'PLN' },
      { nama:'PLN Pascabayar', kode:'PLNPASCA' },
    ],
    nominals: [20000, 50000, 100000, 200000, 500000, 1000000],
  },
  voucher: {
    providers: [
      { nama:'Google Play', kode:'GP' },
      { nama:'Steam Wallet', kode:'STEAM' },
      { nama:'Garena Shells', kode:'GARENA' },
      { nama:'PlayStation Store', kode:'PS' },
    ],
    nominals: [10000, 20000, 50000, 100000, 200000],
  },
  ewallet: {
    providers: [
      { nama:'GoPay', kode:'GOPAY' },
      { nama:'DANA', kode:'DANA' },
      { nama:'OVO', kode:'OVO' },
      { nama:'ShopeePay', kode:'SHOPEEPAY' },
      { nama:'LinkAja', kode:'LINKAJA' },
    ],
    nominals: [10000, 20000, 50000, 100000, 200000, 500000],
  }
};

let transaksiList = JSON.parse(localStorage.getItem('ppobList') || '[]');
let lastTransaksi = null;

// Fungsi untuk memperbarui tampilan saldo
function updateSaldoDisplay() {
  const saldo = parseInt(localStorage.getItem('ppobSaldo') || '0');
  document.getElementById('saldoDisplay').textContent = `Rp ${saldo.toLocaleString('id-ID')}`;
}

// Render layanan
document.getElementById('mainService').innerHTML = mainServices.map(item => `
  <div class="service-card" data-kategori="${item.kategori}">
    <div class="service-icon"><i class="${item.icon}"></i></div>
    <div class="service-name">${item.name}</div>
    <div class="service-desc">${item.desc}</div>
  </div>
`).join('');

document.getElementById('otherService').innerHTML = otherServices.map(item => `
  <div class="mini-card" data-kategori="${item.kategori}">
    <i class="${item.icon}"></i>
    <span>${item.name}</span>
  </div>
`).join('');

// Klik layanan -> buka modal transaksi dengan kategori terpilih
document.querySelectorAll('.service-card, .mini-card').forEach(card => {
  card.addEventListener('click', function() {
    const kat = this.dataset.kategori;
    document.getElementById('selKategori').value = kat;
    updateProviderDanNominal(kat);
    document.getElementById('modalTransaksi').classList.add('active');
  });
});

document.getElementById('btnTransaksiBaru').addEventListener('click', () => {
  document.getElementById('modalTransaksi').classList.add('active');
});

function updateProviderDanNominal(kat) {
  const selProvider = document.getElementById('selProvider');
  const grid = document.getElementById('nominalGrid');
  if (kat && dataPPOB[kat]) {
    const d = dataPPOB[kat];
    selProvider.innerHTML = '<option value="">-- Pilih Provider --</option>' +
      d.providers.map(p => `<option value="${p.kode}">${p.nama}</option>`).join('');
    grid.innerHTML = d.nominals.map(n => `<div class="nominal-btn" data-nominal="${n}">Rp ${n.toLocaleString('id-ID')}</div>`).join('');
  } else {
    selProvider.innerHTML = '<option value="">-- Pilih Provider --</option>';
    grid.innerHTML = '';
  }
}

document.getElementById('selKategori').addEventListener('change', function() {
  updateProviderDanNominal(this.value);
});

document.getElementById('nominalGrid').addEventListener('click', function(e) {
  const btn = e.target.closest('.nominal-btn');
  if (!btn) return;
  this.querySelectorAll('.nominal-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
});

// ---------- TUTUP MODAL DENGAN KLIK OVERLAY ----------
function closeModal(modal) {
  modal.classList.remove('active');
}
document.querySelectorAll('.modal-overlay').forEach(overlay => {
  overlay.addEventListener('click', function(e) {
    if (e.target === this) closeModal(this);
  });
});

// ---------- BAYAR ----------
document.getElementById('btnBayarSekarang').addEventListener('click', () => {
  const kategori = document.getElementById('selKategori').value;
  const provider = document.getElementById('selProvider').value;
  const nomor = document.getElementById('inpNomor').value.trim();
  const nominalBtn = document.querySelector('.nominal-btn.active');
  const nominal = nominalBtn ? parseInt(nominalBtn.dataset.nominal) : 0;
  document.getElementById('pesanError').textContent = '';

  if (!kategori || !provider || !nomor || !nominal) {
    document.getElementById('pesanError').textContent = 'Lengkapi semua data';
    return;
  }

  document.getElementById('konfirmasiMsg').innerHTML = `
    <div class="struk-detail" style="text-align:left;">
      <div class="row"><span>Kategori</span><strong>${kategori}</strong></div>
      <div class="row"><span>Provider</span><strong>${provider}</strong></div>
      <div class="row"><span>Nomor</span><strong>${nomor}</strong></div>
      <div class="row"><span>Nominal</span><strong>Rp ${nominal.toLocaleString('id-ID')}</strong></div>
    </div>
    Lanjutkan pembayaran?
  `;
  document.getElementById('modalTransaksi').classList.remove('active');
  document.getElementById('modalKonfirmasi').classList.add('active');
});

document.getElementById('btnBatalBayar').addEventListener('click', () => {
  document.getElementById('modalKonfirmasi').classList.remove('active');
  document.getElementById('modalTransaksi').classList.add('active');
});

document.getElementById('btnKonfirmasiBayar').addEventListener('click', () => {
  const kategori = document.getElementById('selKategori').value;
  const provider = document.getElementById('selProvider').value;
  const nomor = document.getElementById('inpNomor').value.trim();
  const nominalBtn = document.querySelector('.nominal-btn.active');
  const nominal = nominalBtn ? parseInt(nominalBtn.dataset.nominal) : 0;

  // Cek saldo
  let saldo = parseInt(localStorage.getItem('ppobSaldo') || '0');
  if (saldo < nominal) {
    showToast('Saldo tidak mencukupi. Silakan Top Up.', 'error');
    document.getElementById('modalKonfirmasi').classList.remove('active');
    document.getElementById('modalTransaksi').classList.add('active');
    return;
  }

  // Potong saldo
  saldo -= nominal;
  localStorage.setItem('ppobSaldo', saldo);
  updateSaldoDisplay();

  const tgl = new Date().toLocaleDateString('id-ID');
  const no = 'PPOB-' + Date.now().toString(36).toUpperCase();
  lastTransaksi = { tgl, no, kategori, provider, nomor, nominal, status:'Sukses' };
  transaksiList.unshift(lastTransaksi);
  localStorage.setItem('ppobList', JSON.stringify(transaksiList));

  document.getElementById('strukContent').innerHTML = `
    <div class="row"><span>No. Transaksi</span><strong>${no}</strong></div>
    <div class="row"><span>Tanggal</span><strong>${tgl}</strong></div>
    <div class="row"><span>Layanan</span><strong>${kategori} - ${provider}</strong></div>
    <div class="row"><span>Nomor Tujuan</span><strong>${nomor}</strong></div>
    <div class="row"><span>Nominal</span><strong>Rp ${nominal.toLocaleString('id-ID')}</strong></div>
    <div class="row"><span>Status</span><strong style="color:#10B981;">SUKSES</strong></div>
  `;

  document.getElementById('modalKonfirmasi').classList.remove('active');
  document.getElementById('modalSukses').classList.add('active');

  document.getElementById('selKategori').value = '';
  document.getElementById('selProvider').innerHTML = '<option value="">-- Pilih Provider --</option>';
  document.getElementById('inpNomor').value = '';
  document.getElementById('nominalGrid').innerHTML = '';
});

document.getElementById('btnTutupSukses').addEventListener('click', () => {
  document.getElementById('modalSukses').classList.remove('active');
});

document.getElementById('btnCetakStruk').addEventListener('click', () => window.print());
document.getElementById('btnKirimWA').addEventListener('click', () => {
  if (!lastTransaksi) return;
  const teks = `*Struk PPOB OctoPos*\nNo: ${lastTransaksi.no}\nTgl: ${lastTransaksi.tgl}\nLayanan: ${lastTransaksi.kategori} ${lastTransaksi.provider}\nTujuan: ${lastTransaksi.nomor}\nNominal: Rp ${lastTransaksi.nominal.toLocaleString('id-ID')}\nStatus: SUKSES`;
  window.open(`https://wa.me/?text=${encodeURIComponent(teks)}`, '_blank');
});

// ---------- TOP UP ----------
document.getElementById('btnTopUp').addEventListener('click', () => {
  document.getElementById('modalTopUp').classList.add('active');
  document.getElementById('inpTopUp').value = 50000;
});
document.getElementById('btnBatalTopUp').addEventListener('click', () => {
  document.getElementById('modalTopUp').classList.remove('active');
});
document.getElementById('btnKonfirmasiTopUp').addEventListener('click', () => {
  const nominal = parseInt(document.getElementById('inpTopUp').value) || 0;
  if (nominal <= 0) return showToast('Nominal tidak valid', 'error');
  let saldo = parseInt(localStorage.getItem('ppobSaldo') || '0');
  saldo += nominal;
  localStorage.setItem('ppobSaldo', saldo);
  updateSaldoDisplay();
  document.getElementById('modalTopUp').classList.remove('active');
  showToast('Top Up berhasil!');
});

function showToast(pesan, type = 'sukses') {
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.style.background = type === 'error' ? '#DC2626' : '#10B981';
  toast.textContent = pesan;
  document.body.appendChild(toast);
  setTimeout(() => toast.remove(), 2000);
}

// Inisialisasi saldo
updateSaldoDisplay();