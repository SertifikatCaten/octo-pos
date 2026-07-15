// ========== SIDEBAR & LOGOUT ==========
document.getElementById('toggleSidebarBtn')?.addEventListener('click', () => {
  document.getElementById('sidebar').classList.toggle('collapsed');
});
document.getElementById('logoutSidebar')?.addEventListener('click', (e) => {
  e.preventDefault(); localStorage.clear(); window.location.href = '/login.html';
});

// ========== METADATA LOKAL ==========
function getUsersMeta() {
  return JSON.parse(localStorage.getItem('usersMeta') || '{}');
}
function setUsersMeta(meta) {
  localStorage.setItem('usersMeta', JSON.stringify(meta));
}
function updateUserMeta(userId, data) {
  const meta = getUsersMeta();
  meta[userId] = { ...(meta[userId] || {}), ...data };
  setUsersMeta(meta);
}

// ========== LOAD USERS ==========
async function loadUsers() {
  showSpinner();
  try {
    const token = getToken();
    if (!token) {
      window.location.href = '/login.html';
      return;
    }
    const res = await fetch('/api/users', {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    handleAuthError(res);
    if (!res.ok) {
      let errorMsg = 'Gagal memuat data';
      try {
        const errData = await res.json();
        errorMsg = errData.error || errorMsg;
      } catch(e) {}
      showToast(errorMsg, 'error');
      hideSpinner();
      return;
    }
    const data = await res.json();
    console.log('API response:', data); // debug
    // Ekstrak array users: coba beberapa kemungkinan properti
    let users = null;
    if (Array.isArray(data)) {
      users = data;
    } else if (data && Array.isArray(data.data)) {
      users = data.data;
    } else if (data && Array.isArray(data.users)) {
      users = data.users;
    } else if (data && Array.isArray(data.result)) {
      users = data.result;
    } else {
      // fallback: cari properti pertama yang berupa array
      const keys = Object.keys(data);
      for (const key of keys) {
        if (Array.isArray(data[key])) {
          users = data[key];
          break;
        }
      }
    }
    if (!users) {
      console.error('Tidak dapat menemukan array users dalam respons:', data);
      showToast('Format data tidak dikenali', 'error');
      hideSpinner();
      return;
    }
    renderUsers(users);
  } catch (err) {
    console.error('Load users error:', err);
    showToast('Gagal memuat data', 'error');
  } finally {
    hideSpinner();
  }
}

let currentUsers = [];
let currentPage = 1;
const perPage = 10;

function renderUsers(users) {
  if (!Array.isArray(users)) {
    console.error('renderUsers: users bukan array', users);
    return;
  }
  const meta = getUsersMeta();
  // Gabungkan metadata lokal
  const enriched = users.map(u => ({
    ...u,
    namaLengkap: meta[u.id]?.namaLengkap || u.username,
    shift: meta[u.id]?.shift || 'Pagi',
    status: meta[u.id]?.status || 'aktif',
    catatan: meta[u.id]?.catatan || ''
  }));

  const filterRole = document.getElementById('filterRole').value;
  const filterStatus = document.getElementById('filterStatus').value;
  const searchTerm = document.getElementById('searchUser').value.toLowerCase();

  let filtered = enriched;
  if (filterRole !== 'semua') filtered = filtered.filter(u => u.role === filterRole);
  if (filterStatus !== 'semua') filtered = filtered.filter(u => u.status === filterStatus);
  if (searchTerm) filtered = filtered.filter(u => u.username.toLowerCase().includes(searchTerm) || u.namaLengkap.toLowerCase().includes(searchTerm));

  currentUsers = filtered;
  currentPage = 1;
  renderPage();
}

function renderPage() {
  const totalPages = Math.ceil(currentUsers.length / perPage) || 1;
  if (currentPage > totalPages) currentPage = totalPages;
  const start = (currentPage - 1) * perPage;
  const pageItems = currentUsers.slice(start, start + perPage);

  const tbody = document.getElementById('userBody');
  tbody.innerHTML = pageItems.map(u => {
    const initials = (u.namaLengkap || u.username).substring(0, 2).toUpperCase();
    const roleBadge = u.role === 'owner' ? 'badge-owner' : 'badge-kasir';
    const statusBadge = u.status === 'aktif' ? 'badge-aktif' : 'badge-nonaktif';
    return `
      <tr>
        <td>
          <div style="display:flex; align-items:center; gap:10px;">
            <div class="avatar-inisial">${initials}</div>
            <div>
              <strong>${u.namaLengkap || u.username}</strong>
              ${u.catatan ? `<br><small style="color:#64748B;">${u.catatan}</small>` : ''}
            </div>
          </div>
        </td>
        <td>${u.username}</td>
        <td><span class="${roleBadge}">${u.role === 'owner' ? 'Owner' : 'Kasir'}</span></td>
        <td>${u.shift}</td>
        <td><span class="${statusBadge}">${u.status === 'aktif' ? 'Aktif' : 'Nonaktif'}</span></td>
        <td>
          <button class="aksi-btn edit-btn" data-id="${u.id}"><i class="fas fa-pen"></i></button>
          <button class="aksi-btn danger hapus-btn" data-id="${u.id}"><i class="fas fa-trash"></i></button>
        </td>
      </tr>
    `;
  }).join('');

  // Event edit & hapus
  tbody.querySelectorAll('.edit-btn').forEach(btn => {
    btn.addEventListener('click', () => editUser(btn.dataset.id));
  });
  tbody.querySelectorAll('.hapus-btn').forEach(btn => {
    btn.addEventListener('click', () => bukaModalHapus(btn.dataset.id));
  });

  renderPagination(totalPages);
}

function renderPagination(totalPages) {
  const container = document.getElementById('paginationContainer');
  if (totalPages <= 1) { container.innerHTML = ''; return; }
  let html = `<button ${currentPage === 1 ? 'disabled' : ''} id="prevPage"><i class="fas fa-chevron-left"></i></button>`;
  for (let i = 1; i <= totalPages; i++) {
    html += `<button class="${i === currentPage ? 'active' : ''}" data-page="${i}">${i}</button>`;
  }
  html += `<button ${currentPage === totalPages ? 'disabled' : ''} id="nextPage"><i class="fas fa-chevron-right"></i></button>`;
  container.innerHTML = html;

  document.getElementById('prevPage')?.addEventListener('click', () => { currentPage--; renderPage(); });
  document.getElementById('nextPage')?.addEventListener('click', () => { currentPage++; renderPage(); });
  container.querySelectorAll('button[data-page]').forEach(btn => {
    btn.addEventListener('click', () => { currentPage = parseInt(btn.dataset.page); renderPage(); });
  });
}

// ========== FILTER & SEARCH ==========
document.getElementById('filterRole').addEventListener('change', () => {
  if (currentUsers.length > 0) renderUsers(currentUsers); else loadUsers();
});
document.getElementById('filterStatus').addEventListener('change', () => {
  if (currentUsers.length > 0) renderUsers(currentUsers); else loadUsers();
});
document.getElementById('searchUser').addEventListener('input', () => {
  if (currentUsers.length > 0) renderPage(); else loadUsers();
});

// ========== MODAL TAMBAH/EDIT ==========
const modalUser = document.getElementById('modalUser');
let isEditMode = false;

document.getElementById('btnTambahUser').addEventListener('click', () => {
  isEditMode = false;
  document.getElementById('modalTitle').innerHTML = '<i class="fas fa-user-plus"></i> Tambah Pengguna';
  document.getElementById('editUserId').value = '';
  document.getElementById('inpNamaLengkap').value = '';
  document.getElementById('inpUsername').value = '';
  document.getElementById('inpPassword').value = '';
  document.getElementById('inpPassword').setAttribute('required', '');
  document.getElementById('inpRole').value = 'kasir';
  document.getElementById('inpShift').value = 'Pagi';
  document.getElementById('inpStatus').value = 'aktif';
  document.getElementById('inpCatatan').value = '';
  modalUser.classList.add('active');
});

document.getElementById('btnBatalUser').addEventListener('click', () => modalUser.classList.remove('active'));
modalUser.addEventListener('click', (e) => { if (e.target === modalUser) modalUser.classList.remove('active'); });

document.getElementById('btnSimpanUser').addEventListener('click', async () => {
  const id = document.getElementById('editUserId').value;
  const username = document.getElementById('inpUsername').value.trim();
  const password = document.getElementById('inpPassword').value;
  const role = document.getElementById('inpRole').value;
  const namaLengkap = document.getElementById('inpNamaLengkap').value.trim();
  const shift = document.getElementById('inpShift').value;
  const status = document.getElementById('inpStatus').value;
  const catatan = document.getElementById('inpCatatan').value.trim();

  if (!username) return showToast('Username wajib diisi', 'error');
  if (!isEditMode && !password) return showToast('Password wajib diisi', 'error');
  if (isEditMode && password && password.length < 4) return showToast('Password minimal 4 karakter', 'error');

  const payload = { username, role };
  if (password) payload.password = password;

  showSpinner();
  try {
    let res;
    if (isEditMode) {
      res = await fetch(`/api/users/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${getToken()}` },
        body: JSON.stringify(payload)
      });
    } else {
      res = await fetch('/api/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${getToken()}` },
        body: JSON.stringify(payload)
      });
    }
    handleAuthError(res);
    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      showToast(errData.error || 'Gagal menyimpan', 'error');
      return;
    }
    const data = await res.json();
    // Ambil id dari respons (bisa berbagai format)
    let userId = isEditMode ? id : null;
    if (!isEditMode) {
      userId = data.data?.id || data.id || data.user?.id || data.data?.id;
    }
    if (userId) {
      updateUserMeta(userId, { namaLengkap, shift, status, catatan });
    }
    showToast(isEditMode ? 'Pengguna diperbarui' : 'Pengguna ditambahkan');
    modalUser.classList.remove('active');
    loadUsers();
  } catch (err) {
    showToast('Koneksi gagal', 'error');
  } finally {
    hideSpinner();
  }
});

// ========== EDIT USER ==========
async function editUser(id) {
  showSpinner();
  try {
    const res = await fetch('/api/users', {
      headers: { 'Authorization': `Bearer ${getToken()}` }
    });
    handleAuthError(res);
    if (!res.ok) {
      showToast('Gagal memuat data pengguna', 'error');
      return;
    }
    const data = await res.json();
    // Gunakan ekstraksi yang sama seperti loadUsers
    let users = null;
    if (Array.isArray(data)) {
      users = data;
    } else if (data && Array.isArray(data.data)) {
      users = data.data;
    } else if (data && Array.isArray(data.users)) {
      users = data.users;
    } else {
      const keys = Object.keys(data);
      for (const key of keys) {
        if (Array.isArray(data[key])) {
          users = data[key];
          break;
        }
      }
    }
    if (!users) {
      showToast('Format data tidak dikenali', 'error');
      return;
    }
    const u = users.find(u => u.id === id);
    if (!u) return showToast('Pengguna tidak ditemukan', 'error');
    const meta = getUsersMeta();
    const m = meta[id] || {};

    isEditMode = true;
    document.getElementById('modalTitle').innerHTML = '<i class="fas fa-edit"></i> Edit Pengguna';
    document.getElementById('editUserId').value = id;
    document.getElementById('inpNamaLengkap').value = m.namaLengkap || u.username;
    document.getElementById('inpUsername').value = u.username;
    document.getElementById('inpPassword').value = '';
    document.getElementById('inpPassword').removeAttribute('required');
    document.getElementById('inpRole').value = u.role;
    document.getElementById('inpShift').value = m.shift || 'Pagi';
    document.getElementById('inpStatus').value = m.status || 'aktif';
    document.getElementById('inpCatatan').value = m.catatan || '';
    modalUser.classList.add('active');
  } catch (err) {
    showToast('Gagal memuat data', 'error');
  } finally {
    hideSpinner();
  }
}

// ========== MODAL HAPUS ==========
const modalHapus = document.getElementById('modalHapus');
let idToDelete = null;

function bukaModalHapus(id) {
  idToDelete = id;
  modalHapus.classList.add('active');
}

document.getElementById('btnCancelHapus').addEventListener('click', () => {
  modalHapus.classList.remove('active');
  idToDelete = null;
});

document.getElementById('btnConfirmHapus').addEventListener('click', async () => {
  if (!idToDelete) return;
  showSpinner();
  try {
    const res = await fetch(`/api/users/${idToDelete}`, {
      method: 'DELETE',
      headers: { 'Authorization': `Bearer ${getToken()}` }
    });
    handleAuthError(res);
    if (res.ok) {
      // Hapus metadata
      const meta = getUsersMeta();
      delete meta[idToDelete];
      setUsersMeta(meta);
      showToast('Pengguna dihapus');
      loadUsers();
    } else {
      const data = await res.json().catch(() => ({}));
      showToast(data.error || 'Gagal menghapus', 'error');
    }
  } catch (err) {
    showToast('Koneksi gagal', 'error');
  } finally {
    hideSpinner();
  }
  modalHapus.classList.remove('active');
  idToDelete = null;
});

modalHapus.addEventListener('click', (e) => {
  if (e.target === modalHapus) {
    modalHapus.classList.remove('active');
    idToDelete = null;
  }
});

// ========== EKSPOR ==========
document.getElementById('btnExport').addEventListener('click', () => {
  let csv = 'Nama Lengkap,Username,Role,Shift,Status,Catatan\n';
  currentUsers.forEach(u => {
    csv += `${u.namaLengkap || ''},${u.username},${u.role},${u.shift},${u.status},${u.catatan || ''}\n`;
  });
  const blob = new Blob([csv], { type:'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href = url; a.download = 'pengguna.csv'; a.click();
});

// ========== INIT ==========
loadUsers();