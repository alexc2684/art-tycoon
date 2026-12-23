'use strict';

const { app, BrowserWindow, session } = require('electron');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

app.setName('Art Tycoon');
// Keep save data separate from Electron's default app identity and persistent
// across portable-folder replacements. This is the browser localStorage store.
app.setPath('userData', path.join(app.getPath('appData'), 'Art Tycoon'));

let mainWindow;

function isLocalFile(url) {
  try {
    return new URL(url).protocol === 'file:';
  } catch (_) {
    return false;
  }
}

function toggleFullscreen() {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.setFullScreen(!mainWindow.isFullScreen());
  }
}

function createWindow() {
  const gameRoot = path.join(__dirname, 'game');
  mainWindow = new BrowserWindow({
    title: 'Art Tycoon',
    icon: path.join(process.resourcesPath, '..', 'art-tycoon.ico'),
    width: 1440,
    height: 900,
    minWidth: 980,
    minHeight: 640,
    show: false,
    autoHideMenuBar: true,
    backgroundColor: '#f5ead2',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true,
      allowRunningInsecureContent: false,
      webviewTag: false,
      spellcheck: false
    }
  });

  mainWindow.setMenu(null);
  mainWindow.on('ready-to-show', () => mainWindow.show());
  mainWindow.on('closed', () => { mainWindow = null; });

  const contents = mainWindow.webContents;
  contents.on('before-input-event', (event, key) => {
    if (key.type !== 'keyDown' || key.isAutoRepeat) return;
    if (key.key === 'F11' || (key.control && key.shift && key.code === 'KeyF')) {
      event.preventDefault(); toggleFullscreen();
    }
    if (key.control && key.code === 'KeyQ') { event.preventDefault(); app.quit(); }
  });
  contents.setWindowOpenHandler(() => ({ action: 'deny' }));
  contents.on('will-navigate', (event, url) => {
    if (!isLocalFile(url)) event.preventDefault();
  });
  contents.on('will-attach-webview', (event) => event.preventDefault());
  contents.on('devtools-opened', () => contents.closeDevTools());

  // A local game may use file:// assets and data: media. Every network request
  // is rejected before it reaches the renderer, including redirects.
  session.defaultSession.webRequest.onBeforeRequest((details, callback) => {
    const localData = details.url.startsWith('data:image/') || details.url.startsWith('data:audio/');
    callback({ cancel: !isLocalFile(details.url) && !localData });
  });
  session.defaultSession.setPermissionRequestHandler((_wc, _permission, callback) => callback(false));
  session.defaultSession.setPermissionCheckHandler(() => false);

  mainWindow.loadURL(pathToFileURL(path.join(gameRoot, 'index.html')).href);
}

app.whenReady().then(() => {
  createWindow();
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
});

app.on('window-all-closed', () => app.quit());
