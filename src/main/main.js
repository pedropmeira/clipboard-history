const { app, BrowserWindow, clipboard, Tray, Menu, globalShortcut, ipcMain, nativeImage, shell, dialog } = require('electron');
const path = require('path');
const Store = require('electron-store').default;
const fs = require('fs');

const store = new Store({
  defaults: {
    history: [],
    favorites: [],
    settings: {
      maxItems: 200,
      startWithWindows: false,
      notifications: true,
      theme: 'dark',
      globalShortcut: 'CommandOrControl+Shift+V'
    }
  }
});

let mainWindow = null;
let tray = null;
let clipboardWatcher = null;
let lastClipboardContent = '';

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 900,
    height: 680,
    minWidth: 700,
    minHeight: 500,
    frame: false,
    transparent: false,
    backgroundColor: '#0f0f14',
    titleBarStyle: 'hidden',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    },
    show: false,
    icon: path.join(__dirname, '../../assets/icon.png')
  });

  mainWindow.loadFile(path.join(__dirname, '../renderer/index.html'));

  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
  });

  mainWindow.on('close', (e) => {
    e.preventDefault();
    mainWindow.hide();
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

function createTray() {
  const iconPath = path.join(__dirname, '../../assets/tray-icon.png');
  let trayIcon;

  if (fs.existsSync(iconPath)) {
    trayIcon = nativeImage.createFromPath(iconPath);
  } else {
    trayIcon = nativeImage.createEmpty();
  }

  tray = new Tray(trayIcon);
  tray.setToolTip('Clipboard History');

  const contextMenu = Menu.buildFromTemplate([
    { label: 'Abrir', click: () => showWindow() },
    { type: 'separator' },
    { label: 'Limpar Histórico', click: () => clearHistory() },
    { type: 'separator' },
    { label: 'Sair', click: () => { app.quit(); } }
  ]);

  tray.setContextMenu(contextMenu);
  tray.on('double-click', () => showWindow());
}

function showWindow() {
  if (!mainWindow) {
    createWindow();
  } else {
    mainWindow.show();
    mainWindow.focus();
  }
}

function clearHistory() {
  store.set('history', []);
  if (mainWindow) {
    mainWindow.webContents.send('history-updated', []);
  }
}

function detectContentType(text) {
  const t = text.trim();
  if (/^https?:\/\//i.test(t)) return 'link';
  // Windows or Unix path: allow spaces in path segments
  if (/^[a-zA-Z]:\\/.test(t) || /^(\/[\w.\-\s]+)+\/?$/.test(t)) return 'path';
  if (/[{}\[\]();=>]/.test(t) || /^\s*(function|const|let|var|import|export|class|if|for|while|return|def |import |from |#include)/.test(t)) return 'code';
  return 'text';
}

function startClipboardWatcher() {
  lastClipboardContent = clipboard.readText();

  clipboardWatcher = setInterval(() => {
    const current = clipboard.readText();
    if (current && current !== lastClipboardContent) {
      lastClipboardContent = current;
      addToHistory(current);
    }
  }, 500);
}

function addToHistory(text) {
  if (!text || !text.trim()) return;

  const history = store.get('history', []);
  const maxItems = store.get('settings.maxItems', 200);

  if (history.length > 0 && history[0].content === text) return;

  const item = {
    id: Date.now().toString(),
    content: text,
    type: detectContentType(text),
    timestamp: new Date().toISOString(),
    pinned: false
  };

  history.unshift(item);

  if (history.length > maxItems) {
    history.splice(maxItems);
  }

  store.set('history', history);

  if (mainWindow) {
    mainWindow.webContents.send('history-updated', history);
  }
}

function registerGlobalShortcut() {
  const shortcut = store.get('settings.globalShortcut', 'CommandOrControl+Shift+V');
  try {
    globalShortcut.register(shortcut, () => showWindow());
  } catch (e) {
    // shortcut already taken or invalid
  }
}

// IPC handlers
ipcMain.handle('get-history', () => store.get('history', []));
ipcMain.handle('get-favorites', () => store.get('favorites', []));
ipcMain.handle('get-settings', () => store.get('settings'));

ipcMain.handle('copy-to-clipboard', (_, text) => {
  clipboard.writeText(text);
  lastClipboardContent = text;
  return true;
});

ipcMain.handle('delete-item', (_, id) => {
  let history = store.get('history', []);
  history = history.filter(item => item.id !== id);
  store.set('history', history);
  return history;
});

ipcMain.handle('clear-history', () => {
  store.set('history', []);
  return [];
});

ipcMain.handle('toggle-favorite', (_, id) => {
  let history = store.get('history', []);
  const item = history.find(h => h.id === id);
  if (item) {
    item.pinned = !item.pinned;
    store.set('history', history);
  }
  return history;
});

ipcMain.handle('update-settings', (_, settings) => {
  store.set('settings', settings);

  if (settings.startWithWindows !== undefined) {
    app.setLoginItemSettings({ openAtLogin: settings.startWithWindows });
  }

  globalShortcut.unregisterAll();
  if (settings.globalShortcut) {
    try {
      globalShortcut.register(settings.globalShortcut, () => showWindow());
    } catch (e) {}
  }

  return settings;
});

ipcMain.handle('export-history', async (_, format) => {
  const history = store.get('history', []);
  const { filePath } = await dialog.showSaveDialog(mainWindow, {
    defaultPath: `clipboard-history.${format}`,
    filters: [
      { name: format.toUpperCase(), extensions: [format] }
    ]
  });

  if (!filePath) return false;

  if (format === 'json') {
    fs.writeFileSync(filePath, JSON.stringify(history, null, 2), 'utf8');
  } else {
    const txt = history.map(item =>
      `[${new Date(item.timestamp).toLocaleString('pt-BR')}] ${item.content}`
    ).join('\n---\n');
    fs.writeFileSync(filePath, txt, 'utf8');
  }

  return true;
});

ipcMain.on('window-minimize', () => mainWindow?.minimize());
ipcMain.on('window-close', () => mainWindow?.hide());

app.whenReady().then(() => {
  createWindow();
  createTray();
  startClipboardWatcher();
  registerGlobalShortcut();
});

app.on('will-quit', () => {
  globalShortcut.unregisterAll();
  if (clipboardWatcher) clearInterval(clipboardWatcher);
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow();
});
