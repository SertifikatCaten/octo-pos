const token = localStorage.getItem('token');
if (!token) window.location.href = '/login.html';

document.getElementById('toggleSidebarBtn').addEventListener('click', () => {
  document.getElementById('sidebar').classList.toggle('collapsed');
});
document.getElementById('logoutSidebar').addEventListener('click', (e) => {
  e.preventDefault(); localStorage.clear(); window.location.href = '/login.html';
});

function getUsers() {
  return JSON.parse(localStorage.getItem('octo_users') || '[]');
}

function renderPage() {
  const shift = JSON.parse(localStorage.getItem('shift_aktif') || 'null');
  const isActive = shift && shift.status === 'buka';
  const users = getUsers();
  const totalPenjualan = parseInt(localStorage.getItem('shift_total_penjualan') || '0');

  // Status badge
  document.getElementById('shiftStatusArea').innerHTML = isActive
    ? `<div class="status-badge active"><span class="dot"></span> Shift Aktif — dibuka ${new Date(shift.waktu).toLocaleString('id-ID')}</div>`
    : `<div class="status-badge"><span class="dot"></span> Belum ada shift aktif</div>`;

  // Summary Cards
  let summaryHtml = '';
  if (isActive) {
    summaryHtml = `
      <div class="s-card"><div class="icon"><i class="fas fa-wallet"></i></div><div class="label">Saldo Awal</div><div class="value">Rp ${shift.saldoAwal.toLocaleString('id-ID')}</div></div>
      <div class="s-card"><div class="icon"><i class="fas fa-cash-register"></i></div><div class="label">Saldo Akhir</div><div class="value" id="saldoAkhirDisplay">—</div></div>
      <div class="s-card"><div class="icon"><i class="fas fa-chart-bar"></i></div><div class="label">Total Penjualan</div><div class="value">Rp ${totalPenjualan.toLocaleString('id-ID')}</div></div>
      <div class="s-card"><div class="icon"><i class="fas fa-balance-scale"></i></div><div class="label">Selisih</div><div class="value" id="selisihDisplay">—</div></div>
    `;
  } else {
    summaryHtml = `
      <div class="s-card"><div class="icon"><i class="fas fa-box"></i></div><div class="label">Shift Terakhir</div><div class="value">—</div></div>
      <div class="s-card"><div class="icon"><i class="fas fa-clock"></i></div><div class="label">Status</div><div class="value">Tidak Aktif</div></div>
    `;
  }
  document.getElementById('summaryCards').innerHTML = summaryHtml;

  // Form area
  if (isActive) {
    document.getElementById('shiftFormArea').innerHTML = `
      <div class="shift-form">
        <div class="form-group">
          <label>Saldo Akhir (Rp)</label>
          <div class="input-icon"><i class="fas fa-money-bill-wave"></i><input type="text" id="saldoAkhirInput" placeholder="Masukkan saldo akhir"></div>
        </div>
        <button class="btn-primary" id="btnTutupShiftAction"><i class="fas fa-door-closed"></i> Tutup Shift</button>
      </div>
    `;

    const saldoAkhirInput = document.getElementById('saldoAkhirInput');
    const saldoAkhirDisplay = document.getElementById('saldoAkhirDisplay');
    const selisihDisplay = document.getElementById('selisihDisplay');

    // Fungsi untuk memperbarui tampilan saldo akhir dan selisih secara real-time
    function updateRealtime() {
      const saldoAkhir = parseInt(saldoAkhirInput.value.replace(/[^0-9]/g, '')) || 0;
      const selisih = saldoAkhir - shift.saldoAwal - totalPenjualan;
      saldoAkhirDisplay.textContent = saldoAkhir ? `Rp ${saldoAkhir.toLocaleString('id-ID')}` : '—';
      selisihDisplay.textContent = saldoAkhir ? `Rp ${selisih.toLocaleString('id-ID')}` : '—';
      selisihDisplay.style.color = selisih >= 0 ? '#10B981' : '#DC2626';
    }

    saldoAkhirInput.addEventListener('input', updateRealtime);

    document.getElementById('btnTutupShiftAction').addEventListener('click', () => {
      const saldoAkhir = parseInt(saldoAkhirInput.value.replace(/[^0-9]/g, '')) || 0;
      const selisih = saldoAkhir - shift.saldoAwal - totalPenjualan;
      const rekap = {
        waktuBuka: shift.waktu,
        waktuTutup: new Date().toISOString(),
        saldoAwal: shift.saldoAwal,
        saldoAkhir,
        totalPenjualan,
        selisih,
        absensi: shift.absensi || []
      };
      let history = JSON.parse(localStorage.getItem('shift_history') || '[]');
      history.unshift(rekap);
      localStorage.setItem('shift_history', JSON.stringify(history));
      localStorage.removeItem('shift_aktif');
      localStorage.removeItem('shift_total_penjualan');
      showToast('Shift berhasil ditutup!');
      renderPage();
    });
  } else {
    document.getElementById('shiftFormArea').innerHTML = `
      <div class="shift-form">
        <div class="form-group">
          <label>Saldo Awal (Rp)</label>
          <div class="input-icon"><i class="fas fa-wallet"></i><input type="text" id="saldoAwalInput" placeholder="Masukkan saldo awal"></div>
        </div>
        <button class="btn-primary" id="btnBukaShiftAction"><i class="fas fa-play"></i> Buka Shift</button>
      </div>
    `;
    document.getElementById('btnBukaShiftAction').addEventListener('click', () => {
      const saldoAwal = parseInt(document.getElementById('saldoAwalInput').value.replace(/[^0-9]/g, '')) || 0;
      const checkedStaff = Array.from(document.querySelectorAll('.staff-card.selected')).map(el => el.dataset.username);
      const shiftData = {
        status: 'buka',
        waktu: new Date().toISOString(),
        saldoAwal,
        absensi: checkedStaff
      };
      localStorage.setItem('shift_aktif', JSON.stringify(shiftData));
      localStorage.setItem('shift_total_penjualan', '0');
      showToast('Shift dibuka!');
      renderPage();
    });
  }

  // Staff area
  let staffHtml = '<h3 style="margin-bottom:16px;font-weight:700;">Absensi Staff</h3><div class="staff-grid">';
  if (users.length) {
    users.forEach(u => {
      const isChecked = isActive && shift.absensi && shift.absensi.includes(u.username);
      staffHtml += `
        <div class="staff-card ${isChecked ? 'selected' : ''}" data-username="${u.username}">
          <div class="staff-avatar">${u.username.charAt(0).toUpperCase()}</div>
          <div class="staff-info"><strong>${u.username}</strong><small>${u.role}</small></div>
          <div class="staff-check"><i class="fas fa-check-circle"></i></div>
        </div>
      `;
    });
  } else {
    staffHtml += '<p style="color:#64748B;">Tidak ada staff terdaftar.</p>';
  }
  staffHtml += '</div>';
  document.getElementById('staffArea').innerHTML = staffHtml;

  if (!isActive) {
    document.querySelectorAll('.staff-card').forEach(card => {
      card.addEventListener('click', () => card.classList.toggle('selected'));
    });
  }
}

function showToast(msg) {
  const toast = document.createElement('div');
  toast.className = 'toast-top';
  toast.innerHTML = `<div class="toast">${msg}</div>`;
  document.body.appendChild(toast);
  setTimeout(() => toast.remove(), 2500);
}

renderPage();