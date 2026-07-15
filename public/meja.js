document.getElementById('toggleSidebarBtn').addEventListener('click', () => {
  document.getElementById('sidebar').classList.toggle('collapsed');
});
document.getElementById('logoutSidebar').addEventListener('click', (e) => {
  e.preventDefault(); localStorage.clear(); window.location.href = '/login.html';
});

// ========== FUNGSI MEJA LIST ==========
function getMejaList() {
  let mejaList = JSON.parse(localStorage.getItem('mejaList') || '[]');
  if (mejaList.length === 0) {
    for (let i = 1; i <= 10; i++) {
      mejaList.push({
        id: i,
        nomor: String(i),
        status: 'kosong',
        pelanggan: '',
        kapasitas: 4,
        catatan: '',
        mulai: null
      });
    }
    localStorage.setItem('mejaList', JSON.stringify(mejaList));
  }
  return mejaList;
}

function saveMejaList(list) {
  localStorage.setItem('mejaList', JSON.stringify(list));
}

function getMejaData(no) {
  const list = getMejaList();
  return list.find(m => m.nomor === String(no)) || null;
}

function updateMejaData(no, newData) {
  const list = getMejaList();
  const index = list.findIndex(m => m.nomor === String(no));
  if (index !== -1) {
    list[index] = { ...list[index], ...newData };
    saveMejaList(list);
  }
}

// ========== RENDER GRID MEJA ==========
function renderMejaGrid() {
  const grid = document.getElementById('mejaGrid');
  const list = getMejaList();
  let html = '';
  list.forEach(m => {
    const status = m.status || 'kosong';
    let icon = 'fa-chair';
    if (status === 'terisi') icon = 'fa-user-check';
    else if (status === 'menunggu') icon = 'fa-clock';
    
    const pelangganInfo = (status === 'terisi' && m.pelanggan) 
      ? `<div class="meja-pelanggan">${m.pelanggan}</div>` 
      : '';
    
    html += `
      <div class="meja-card ${status}" data-meja="${m.nomor}">
        <i class="fas ${icon}"></i>
        <span class="meja-nomor">${m.nomor}</span>
        <span class="meja-status">${status}</span>
        ${pelangganInfo}
        <span class="meja-kapasitas">Kap. ${m.kapasitas || 4} org</span>
      </div>
    `;
  });
  grid.innerHTML = html;

  document.querySelectorAll('.meja-card').forEach(card => {
    card.addEventListener('click', () => {
      bukaDetailMeja(card.dataset.meja);
    });
  });
}

// ========== MODAL DETAIL MEJA ==========
function bukaDetailMeja(no) {
  const data = getMejaData(no);
  if (!data) return;
  
  const modal = document.getElementById('modalDetailMeja');
  document.getElementById('detailTitle').innerHTML = `<i class="fas fa-chair"></i> Meja Nomor ${no}`;

  let statusBadge = '';
  if (data.status === 'kosong') statusBadge = '<span class="badge-status badge-kosong">Kosong</span>';
  else if (data.status === 'terisi') statusBadge = '<span class="badge-status badge-terisi">Terisi</span>';
  else if (data.status === 'menunggu') statusBadge = '<span class="badge-status badge-menunggu">Menunggu Bayar</span>';

  const mulaiText = data.mulai ? new Date(data.mulai).toLocaleString('id-ID') : '-';
  const pelangganText = data.pelanggan || '-';

  document.getElementById('detailContent').innerHTML = `
    <div class="detail-row"><span class="detail-label">Status</span><span class="detail-value">${statusBadge}</span></div>
    <div class="detail-row"><span class="detail-label">Pelanggan</span><span class="detail-value">${pelangganText}</span></div>
    <div class="detail-row"><span class="detail-label">Kapasitas</span><span class="detail-value">${data.kapasitas || 4} orang</span></div>
    <div class="detail-row"><span class="detail-label">Mulai</span><span class="detail-value">${mulaiText}</span></div>
    <div class="form-group" style="margin-top:16px;">
      <label>Catatan</label>
      <textarea id="catatanMeja" rows="2" placeholder="Tambahkan catatan...">${data.catatan || ''}</textarea>
    </div>
  `;

  let actionsHtml = '';
  if (data.status === 'kosong') {
    actionsHtml = `<button class="btn btn-warning" id="btnTandaiTerisi"><i class="fas fa-user-plus"></i> Tandai Terisi</button>`;
  } else if (data.status === 'terisi') {
    actionsHtml = `
      <button class="btn btn-danger" id="btnTandaiMenunggu"><i class="fas fa-clock"></i> Menunggu Bayar</button>
      <button class="btn btn-outline" id="btnKosongkan"><i class="fas fa-check"></i> Kosongkan</button>
    `;
  } else if (data.status === 'menunggu') {
    actionsHtml = `
      <button class="btn btn-outline" id="btnKosongkan"><i class="fas fa-check"></i> Kosongkan</button>
      <button class="btn btn-warning" id="btnTandaiTerisi"><i class="fas fa-user-plus"></i> Tandai Terisi Lagi</button>
    `;
  }
  document.getElementById('detailActions').innerHTML = actionsHtml;

  window._currentDetailMeja = { no, data };

  const btnTandaiTerisi = document.getElementById('btnTandaiTerisi');
  if (btnTandaiTerisi) {
    btnTandaiTerisi.addEventListener('click', () => {
      simpanCatatanDanRefresh();
      updateMejaData(no, { status: 'terisi', mulai: new Date().toISOString() });
      renderMejaGrid();
      bukaDetailMeja(no);
    });
  }

  const btnTandaiMenunggu = document.getElementById('btnTandaiMenunggu');
  if (btnTandaiMenunggu) {
    btnTandaiMenunggu.addEventListener('click', () => {
      simpanCatatanDanRefresh();
      updateMejaData(no, { status: 'menunggu' });
      renderMejaGrid();
      bukaDetailMeja(no);
    });
  }

  const btnKosongkan = document.getElementById('btnKosongkan');
  if (btnKosongkan) {
    btnKosongkan.addEventListener('click', () => {
      simpanCatatanDanRefresh();
      updateMejaData(no, { status: 'kosong', mulai: null, pelanggan: '', catatan: '' });
      renderMejaGrid();
      bukaDetailMeja(no);
    });
  }

  modal.classList.add('active');
}

function simpanCatatanDanRefresh() {
  const catatanInput = document.getElementById('catatanMeja');
  const detail = window._currentDetailMeja;
  if (catatanInput && detail) {
    updateMejaData(detail.no, { catatan: catatanInput.value });
  }
}

// Tutup modal detail
document.getElementById('btnTutupDetail').addEventListener('click', () => {
  simpanCatatanDanRefresh();
  document.getElementById('modalDetailMeja').classList.remove('active');
});

document.getElementById('modalDetailMeja').addEventListener('click', (e) => {
  if (e.target === document.getElementById('modalDetailMeja')) {
    simpanCatatanDanRefresh();
    document.getElementById('modalDetailMeja').classList.remove('active');
  }
});

// ========== MODAL TAMBAH MEJA ==========
const modalTambahMeja = document.getElementById('modalTambahMeja');

document.getElementById('btnTambahMeja').addEventListener('click', () => {
  document.getElementById('inpNomorMejaBaru').value = '';
  document.getElementById('inpKapasitasBaru').value = 4;
  document.getElementById('inpCatatanBaru').value = '';
  modalTambahMeja.classList.add('active');
});

document.getElementById('btnBatalTambahMeja').addEventListener('click', () => {
  modalTambahMeja.classList.remove('active');
});

modalTambahMeja.addEventListener('click', (e) => {
  if (e.target === modalTambahMeja) {
    modalTambahMeja.classList.remove('active');
  }
});

document.getElementById('btnSimpanMejaBaru').addEventListener('click', () => {
  const nomor = document.getElementById('inpNomorMejaBaru').value.trim();
  const kapasitas = parseInt(document.getElementById('inpKapasitasBaru').value) || 4;
  const catatan = document.getElementById('inpCatatanBaru').value.trim();

  if (!nomor) {
    alert('Nomor meja harus diisi');
    return;
  }

  const list = getMejaList();
  // Cek apakah nomor sudah ada
  if (list.some(m => m.nomor === nomor)) {
    alert(`Meja nomor ${nomor} sudah ada. Gunakan nomor lain.`);
    return;
  }

  const newMeja = {
    id: Date.now(),
    nomor: nomor,
    status: 'kosong',
    pelanggan: '',
    kapasitas: kapasitas,
    catatan: catatan,
    mulai: null
  };

  list.push(newMeja);
  saveMejaList(list);
  renderMejaGrid();
  modalTambahMeja.classList.remove('active');
});

// ========== INIT ==========
renderMejaGrid();