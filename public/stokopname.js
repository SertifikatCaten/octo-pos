const token = localStorage.getItem('token');
if (!token) window.location.href = '/login.html';

document.getElementById('toggleSidebarBtn').addEventListener('click', () => {
  document.getElementById('sidebar').classList.toggle('collapsed');
});
document.getElementById('logoutSidebar').addEventListener('click', (e) => {
  e.preventDefault(); localStorage.clear(); window.location.href = '/login.html';
});

let produkList = JSON.parse(localStorage.getItem('produkList') || '[]');
let opnameHistory = JSON.parse(localStorage.getItem('opnameList') || '[]');
let stokFisikInput = {};

if (produkList.length === 0) {
  produkList = [
    { id:'1', nama:'Kopi Susu', stok:20 },
    { id:'2', nama:'Nasi Goreng', stok:15 },
    { id:'3', nama:'Es Teh', stok:30 },
    { id:'4', nama:'Ayam Bakar', stok:8 },
    { id:'5', nama:'Mie Ayam', stok:5 },
  ];
  localStorage.setItem('produkList', JSON.stringify(produkList));
}

// ========== FUNGSI PEMBARUAN TERPISAH ==========
function updateSelisih(id) {
  const produk = produkList.find(p => p.id === id);
  if (!produk) return;
  const fisik = stokFisikInput[id] !== undefined ? stokFisikInput[id] : '';
  const fisikNum = parseInt(fisik) || 0;
  const selisih = fisik !== '' ? fisikNum - (produk.stok || 0) : null;

  const row = document.querySelector(`tr[data-id="${id}"]`);
  if (!row) return;

  const selisihCell = row.querySelector('.selisih-cell');
  if (selisihCell) {
    let selisihClass = 'selisih-nol';
    let selisihText = '-';
    if (selisih !== null) {
      selisihClass = selisih > 0 ? 'selisih-positif' : (selisih < 0 ? 'selisih-negatif' : 'selisih-nol');
      selisihText = (selisih >= 0 ? '+' : '') + selisih;
    }
    selisihCell.className = 'selisih-cell ' + selisihClass;
    selisihCell.textContent = selisihText;
  }
}

function updateStats(keyword = '') {
  const filtered = produkList.filter(p => p.nama.toLowerCase().includes(keyword.toLowerCase()));
  const totalStokSistem = filtered.reduce((s, p) => s + (p.stok || 0), 0);
  const totalFisik = filtered.reduce((s, p) => {
    const val = stokFisikInput[p.id];
    return s + (val !== undefined && val !== '' ? (parseInt(val) || 0) : (p.stok || 0));
  }, 0);
  const selisihTotal = totalFisik - totalStokSistem;

  document.getElementById('statsRow').innerHTML = `
    <div class="stat-mini">
      <div class="icon blue"><i class="fas fa-boxes"></i></div>
      <div class="info"><div class="value">${filtered.length}</div><div class="label">Produk</div></div>
    </div>
    <div class="stat-mini">
      <div class="icon green"><i class="fas fa-database"></i></div>
      <div class="info"><div class="value">${totalStokSistem}</div><div class="label">Stok Sistem</div></div>
    </div>
    <div class="stat-mini">
      <div class="icon orange"><i class="fas fa-clipboard-list"></i></div>
      <div class="info"><div class="value">${totalFisik}</div><div class="label">Stok Fisik</div></div>
    </div>
    <div class="stat-mini">
      <div class="icon red"><i class="fas fa-balance-scale"></i></div>
      <div class="info"><div class="value" style="color:${selisihTotal >= 0 ? '#10B981' : '#DC2626'}">${selisihTotal >= 0 ? '+' : ''}${selisihTotal}</div><div class="label">Selisih</div></div>
    </div>
  `;
}

function render(keyword = '') {
  const filtered = produkList.filter(p => p.nama.toLowerCase().includes(keyword.toLowerCase()));

  document.getElementById('opnameBody').innerHTML = filtered.map(p => {
    const fisik = stokFisikInput[p.id] !== undefined ? stokFisikInput[p.id] : '';
    const fisikNum = parseInt(fisik) || 0;
    const selisih = fisik !== '' ? fisikNum - (p.stok || 0) : null;
    let selisihClass = 'selisih-nol';
    let selisihText = '-';
    if (selisih !== null) {
      selisihClass = selisih > 0 ? 'selisih-positif' : (selisih < 0 ? 'selisih-negatif' : 'selisih-nol');
      selisihText = (selisih >= 0 ? '+' : '') + selisih;
    }
    return `<tr data-id="${p.id}">
      <td><strong>${p.nama}</strong></td>
      <td>${p.stok || 0}</td>
      <td><input type="number" class="stok-fisik-input" data-id="${p.id}" value="${fisik}" min="0" placeholder="0"></td>
      <td class="selisih-cell ${selisihClass}">${selisihText}</td>
    </tr>`;
  }).join('');

  // Pasang event listener hanya pada input stok fisik
  document.querySelectorAll('.stok-fisik-input').forEach(input => {
    input.addEventListener('input', function() {
      const id = this.dataset.id;
      stokFisikInput[id] = this.value;
      updateSelisih(id);
      updateStats(keyword);
    });
  });

  updateStats(keyword);
  renderRiwayat();
}

function renderRiwayat() {
  document.getElementById('riwayatBody').innerHTML = opnameHistory.slice(0, 10).map((r, i) => `
    <tr data-idx="${i}">
      <td>${r.tgl}</td>
      <td>${r.waktu}</td>
      <td>${r.jumlahItem} item</td>
      <td style="max-width:200px; overflow:hidden; text-overflow:ellipsis;">${r.detail}</td>
    </tr>
  `).join('');

  document.querySelectorAll('#riwayatBody tr').forEach(row => {
    row.addEventListener('click', () => {
      const idx = parseInt(row.dataset.idx);
      const r = opnameHistory[idx];
      document.getElementById('detailOpnameContent').innerHTML = `
        <p><strong>Tanggal:</strong> ${r.tgl} ${r.waktu}</p>
        <p><strong>Jumlah item berubah:</strong> ${r.jumlahItem}</p>
        <p><strong>Detail perubahan:</strong></p>
        <ul style="margin-left:20px; line-height:1.8;">
          ${r.detail.split('; ').map(d => `<li>${d}</li>`).join('')}
        </ul>
      `;
      document.getElementById('modalDetail').classList.add('active');
    });
  });
}

document.getElementById('searchOpname').addEventListener('input', function() {
  render(this.value);
});

// Tombol isi semua dengan stok sistem
document.getElementById('btnIsiSemua').addEventListener('click', () => {
  produkList.forEach(p => {
    stokFisikInput[p.id] = p.stok;
  });
  render(document.getElementById('searchOpname').value);
  showToast('Semua stok fisik diisi dengan stok sistem');
});

// Tombol reset
document.getElementById('btnReset').addEventListener('click', () => {
  stokFisikInput = {};
  render(document.getElementById('searchOpname').value);
  showToast('Input stok fisik direset');
});

// Modal konfirmasi simpan
const modalKonfirmasi = document.getElementById('modalKonfirmasi');
document.getElementById('btnSimpanOpname').addEventListener('click', () => {
  let jumlahBerubah = 0;
  produkList.forEach(p => {
    const fisikVal = stokFisikInput[p.id];
    if (fisikVal !== undefined && fisikVal !== '') {
      const fisik = parseInt(fisikVal) || 0;
      if (fisik !== (p.stok || 0)) jumlahBerubah++;
    }
  });
  if (jumlahBerubah === 0) {
    showToast('Tidak ada perubahan stok', 'error');
    return;
  }
  document.getElementById('konfirmasiMsg').textContent = `Anda akan menyimpan opname ini. ${jumlahBerubah} produk akan diperbarui. Stok sistem akan disesuaikan dengan stok fisik.`;
  modalKonfirmasi.classList.add('active');
});

document.getElementById('btnBatalOpname').addEventListener('click', () => modalKonfirmasi.classList.remove('active'));
modalKonfirmasi.addEventListener('click', (e) => { if (e.target === modalKonfirmasi) modalKonfirmasi.classList.remove('active'); });

document.getElementById('btnKonfirmasiOpname').addEventListener('click', () => {
  const detailParts = [];
  produkList.forEach(p => {
    const fisikVal = stokFisikInput[p.id];
    if (fisikVal !== undefined && fisikVal !== '') {
      const fisik = parseInt(fisikVal) || 0;
      const selisih = fisik - (p.stok || 0);
      if (selisih !== 0) {
        detailParts.push(`${p.nama}: ${p.stok} → ${fisik} (${selisih >= 0 ? '+' : ''}${selisih})`);
        p.stok = fisik;
      }
    }
  });

  localStorage.setItem('produkList', JSON.stringify(produkList));

  const now = new Date();
  const tgl = now.toLocaleDateString('id-ID');
  const waktu = now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
  opnameHistory.unshift({
    tgl,
    waktu,
    jumlahItem: detailParts.length,
    detail: detailParts.join('; ')
  });
  localStorage.setItem('opnameList', JSON.stringify(opnameHistory));

  stokFisikInput = {};
  modalKonfirmasi.classList.remove('active');
  render(document.getElementById('searchOpname').value);
  showToast('Opname berhasil disimpan!');
});

// Modal detail
document.getElementById('btnTutupDetail').addEventListener('click', () => {
  document.getElementById('modalDetail').classList.remove('active');
});
document.getElementById('modalDetail').addEventListener('click', (e) => {
  if (e.target === document.getElementById('modalDetail')) document.getElementById('modalDetail').classList.remove('active');
});

function showToast(pesan, type = 'sukses') {
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.style.background = type === 'error' ? '#DC2626' : '#10B981';
  toast.textContent = pesan;
  document.body.appendChild(toast);
  setTimeout(() => toast.remove(), 2000);
}

render();