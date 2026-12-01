const { app, BrowserWindow, ipcMain } = require('electron');
const fs = require('node:fs');
const path = require('node:path');
const data = require('./lib/data');

let win;

function createWindow() {
  win = new BrowserWindow({
    width: 1400, height: 880, title: 'Поиск работы',
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false },
  });
  win.setMenuBarVisibility(false);
  win.loadFile(path.join(__dirname, 'renderer', 'index.html'));
}

// Любое изменение CSV (мной, Claude или руками) обновляет окно
function watchFiles() {
  let t = null;
  const bump = () => {
    clearTimeout(t);
    t = setTimeout(() => { if (win && !win.isDestroyed()) win.webContents.send('data:changed'); }, 300);
  };
  for (const dir of [data.TRACKER, path.dirname(data.QUEUE_FILE)]) {
    fs.mkdirSync(dir, { recursive: true });
    fs.watch(dir, { persistent: false }, (_e, name) => { if (name && /\.(csv|json)$/.test(name)) bump(); });
  }
}

ipcMain.handle('data:load', () => data.loadAll());
ipcMain.handle('vacancy:update', (_e, id, fields) => data.updateVacancy(id, fields));
ipcMain.handle('blacklist:add', (_e, company, reason) => data.addBlacklist(company, reason));

app.whenReady().then(() => { createWindow(); watchFiles(); });
app.on('window-all-closed', () => app.quit());
