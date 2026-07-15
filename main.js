const { app, BrowserWindow } = require('electron');
const path = require('path');

// Jalankan server Express sebelum membuka jendela
require('./index.js');

function createWindow() {
  const win = new BrowserWindow({
    width: 1280,
    height: 800,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true
    }
  });

  // Tunggu sebentar agar server siap, lalu buka halaman login
  setTimeout(() => {
    win.loadURL('http://localhost:3000/login.html');
  }, 2000);

  // Hilangkan menu bar
  win.setMenuBarVisibility(false);
}

app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
  app.quit();
});