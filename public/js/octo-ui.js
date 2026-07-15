// Toast notification
function showToast(message, type = 'success') {
  const container = document.getElementById('toast-container') || createToastContainer();
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.textContent = message;
  container.appendChild(toast);
  setTimeout(() => toast.remove(), 3000);
}

function createToastContainer() {
  const container = document.createElement('div');
  container.id = 'toast-container';
  container.className = 'toast-container';
  document.body.appendChild(container);
  return container;
}

// Spinner loading
function showSpinner() {
  const overlay = document.createElement('div');
  overlay.id = 'global-spinner';
  overlay.className = 'spinner-overlay';
  overlay.innerHTML = '<div class="spinner"></div>';
  document.body.appendChild(overlay);
}

function hideSpinner() {
  const overlay = document.getElementById('global-spinner');
  if (overlay) overlay.remove();
}

// Konfirmasi hapus (mengembalikan Promise)
function confirmDelete(message = 'Yakin ingin menghapus data ini?') {
  return new Promise((resolve) => {
    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay';
    overlay.innerHTML = `
      <div class="modal-box">
        <p style="margin-bottom: 20px;">${message}</p>
        <div style="display: flex; justify-content: flex-end; gap: 10px;">
          <button class="btn btn-sm" id="modal-cancel">Batal</button>
          <button class="btn btn-sm btn-danger" id="modal-confirm">Hapus</button>
        </div>
      </div>
    `;
    document.body.appendChild(overlay);

    overlay.querySelector('#modal-cancel').onclick = () => {
      overlay.remove();
      resolve(false);
    };
    overlay.querySelector('#modal-confirm').onclick = () => {
      overlay.remove();
      resolve(true);
    };
  });
}

// Ambil token dari localStorage
function getToken() {
  return localStorage.getItem('token');
}

// Logout (redirect ke login jika 401)
function handleAuthError(response) {
  if (response.status === 401) {
    localStorage.removeItem('token');
    window.location.href = '/login.html';
  }
}