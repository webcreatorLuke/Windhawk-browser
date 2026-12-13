const { app, BrowserWindow, Menu, session } = require('electron');

const isMac = process.platform === 'darwin';
const PARTITION = 'persist:velotic';

function createWindow() {
  const win = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 640,
    minHeight: 420,
    title: 'Velotic',
    backgroundColor: '#12141B',
    titleBarStyle: isMac ? 'hiddenInset' : 'default',
    webPreferences: {
      webviewTag: true,
      nodeIntegration: true, // only our own local index.html runs here
      contextIsolation: false,
    },
  });
  win.loadFile('index.html');
}

// Send a command to the browser UI (used by menu shortcuts)
const send = (...args) => (item, win) => {
  const w = win || BrowserWindow.getFocusedWindow();
  if (w) w.webContents.send('cmd', ...args);
};

function buildMenu() {
  const template = [
    ...(isMac ? [{ role: 'appMenu' }] : []),
    {
      label: 'File',
      submenu: [
        { label: 'New Tab', accelerator: 'CmdOrCtrl+T', click: send('newtab') },
        { label: 'Close Tab', accelerator: 'CmdOrCtrl+W', click: send('closetab') },
        ...(isMac ? [] : [{ type: 'separator' }, { role: 'quit' }]),
      ],
    },
    { role: 'editMenu' },
    {
      label: 'Navigate',
      submenu: [
        { label: 'Focus Address Bar', accelerator: 'CmdOrCtrl+L', click: send('focus') },
        { label: 'Back', accelerator: isMac ? 'Cmd+Left' : 'Alt+Left', click: send('back') },
        { label: 'Forward', accelerator: isMac ? 'Cmd+Right' : 'Alt+Right', click: send('forward') },
        { label: 'Reload', accelerator: 'CmdOrCtrl+R', click: send('reload') },
        { label: 'Reload (F5)', accelerator: 'F5', visible: false, click: send('reload') },
        { type: 'separator' },
        { label: 'Next Tab', accelerator: 'Ctrl+Tab', click: send('next') },
        { label: 'Previous Tab', accelerator: 'Ctrl+Shift+Tab', click: send('prev') },
      ],
    },
    {
      label: 'View',
      submenu: [
        { label: 'Developer Tools', accelerator: 'CmdOrCtrl+Alt+I', click: send('devtools') },
        { role: 'togglefullscreen' },
      ],
    },
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

// Links that try to open a new window become new Velotic tabs
app.on('web-contents-created', (_event, contents) => {
  if (contents.getType() === 'webview') {
    contents.setWindowOpenHandler(({ url }) => {
      const host = contents.hostWebContents;
      if (host && !host.isDestroyed()) host.send('cmd', 'open-url', url);
      return { action: 'deny' };
    });
  }
});

app.whenReady().then(() => {
  const ses = session.fromPartition(PARTITION);

  // Present a normal Chrome-style user agent so sites don't reject the browser
  const ua = app.userAgentFallback
    .replace(/\s*Electron\/\S+/, '')
    .replace(new RegExp('\\s*' + app.getName() + '\\/\\S+'), '');
  ses.setUserAgent(ua);

  // Deny camera, mic, location and notification prompts by default
  ses.setPermissionRequestHandler((_wc, permission, callback) => {
    callback(['fullscreen', 'clipboard-sanitized-write', 'pointerLock'].includes(permission));
  });

  buildMenu();
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (!isMac) app.quit();
});
