const { app, BrowserWindow, Tray, Menu, ipcMain, nativeImage, screen } = require('electron');
const fs = require('node:fs');
const path = require('node:path');

const WIDTH = 372;
const HEIGHT = 762;
const statePath = () => path.join(app.getPath('userData'), 'window-state.json');

let win;
let tray;

function readWindowState() {
  try {
    return JSON.parse(fs.readFileSync(statePath(), 'utf8'));
  } catch (err) {
    if (err.code !== 'ENOENT') console.warn('Ignoring unreadable window state:', err.message);
    return {};
  }
}

function writeWindowState(patch) {
  const next = { ...readWindowState(), ...patch };
  fs.writeFileSync(statePath(), JSON.stringify(next));
}

function defaultPosition() {
  const { workArea } = screen.getPrimaryDisplay();
  return { x: workArea.x + workArea.width - WIDTH - 24, y: workArea.y + 24 };
}

// A saved position can point at a monitor that has since been unplugged.
function isOnScreen(x, y) {
  return screen.getAllDisplays().some(({ workArea: a }) =>
    x >= a.x - 40 && y >= a.y - 40 && x < a.x + a.width - 80 && y < a.y + a.height - 80);
}

function createWindow() {
  const saved = readWindowState();
  const pos = Number.isFinite(saved.x) && isOnScreen(saved.x, saved.y) ? saved : defaultPosition();

  win = new BrowserWindow({
    width: WIDTH,
    height: HEIGHT,
    x: pos.x,
    y: pos.y,
    frame: false,
    transparent: true,
    resizable: false,
    maximizable: false,
    skipTaskbar: true,
    alwaysOnTop: Boolean(saved.pinned),
    backgroundColor: '#00000000',
    hasShadow: false,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      sandbox: true,
      // The end-of-block chime must fire on time while the widget sits hidden in the tray.
      backgroundThrottling: false,
    },
  });

  win.loadFile(path.join(__dirname, 'src', 'index.html'));
  win.once('ready-to-show', () => win.show());
  win.on('moved', () => {
    const [x, y] = win.getPosition();
    writeWindowState({ x, y });
  });
}

function toggleVisible() {
  if (win.isVisible()) win.hide();
  else win.show();
}

function setPinned(pinned) {
  win.setAlwaysOnTop(pinned);
  writeWindowState({ pinned });
  win.webContents.send('pinned-changed', pinned);
  buildTrayMenu();
}

function buildTrayMenu() {
  const startsWithWindows = app.getLoginItemSettings().openAtLogin;
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: 'Show / hide', click: toggleVisible },
    { label: 'Keep on top', type: 'checkbox', checked: win.isAlwaysOnTop(), click: (item) => setPinned(item.checked) },
    {
      label: 'Start with Windows',
      type: 'checkbox',
      checked: startsWithWindows,
      click: (item) => {
        // Unpackaged runs launch electron.exe, which needs the app folder as an argument.
        const args = app.isPackaged ? [] : [path.resolve(__dirname)];
        app.setLoginItemSettings({ openAtLogin: item.checked, path: process.execPath, args });
      },
    },
    { label: 'Reset position', click: () => { const p = defaultPosition(); win.setPosition(p.x, p.y); win.show(); } },
    { type: 'separator' },
    { label: 'Quit', click: () => app.quit() },
  ]));
}

function createTray() {
  const icon = nativeImage.createFromPath(path.join(__dirname, 'assets', 'tray.png'));
  tray = new Tray(icon);
  tray.setToolTip('Focus widget');
  tray.on('click', toggleVisible);
  buildTrayMenu();
}

ipcMain.handle('get-pinned', () => win.isAlwaysOnTop());
ipcMain.on('set-pinned', (_event, pinned) => setPinned(Boolean(pinned)));
ipcMain.on('hide-window', () => win.hide());

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => win?.show());
  app.whenReady().then(() => {
    app.setAppUserModelId('FocusWidget');
    createWindow();
    createTray();
  });
}
