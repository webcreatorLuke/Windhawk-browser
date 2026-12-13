const { app, BrowserWindow, Menu, session, ipcMain } = require('electron');

const isMac = process.platform === 'darwin';
const PARTITION = 'persist:velotic';

// Basic ad and tracker list. Add more domains here.
const AD_HOSTS = ['doubleclick.net', 'googlesyndication.com', 'googleadservices.com', 'google-analytics.com', 'googletagmanager.com', 'googletagservices.com', 'adservice.google.com', 'amazon-adsystem.com', 'adnxs.com', 'adsrvr.org', 'criteo.com', 'criteo.net', 'taboola.com', 'outbrain.com', 'rubiconproject.com', 'pubmatic.com', 'openx.net', 'casalemedia.com', 'scorecardresearch.com', 'quantserve.com', 'hotjar.com', 'mixpanel.com', 'segment.io', 'connect.facebook.net', 'ads-twitter.com', 'analytics.tiktok.com', 'clarity.ms', 'moatads.com', 'adsafeprotected.com'];
const matches = (host, list) => list.some((d) => host === d || host.endsWith('.' + d));
let focus = { sites: [], until: 0 };
ipcMain.on('focus-set', (_e, f) => { focus = f; });

function createWindow() {
  const win = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 640,
    minHeight: 420,
    title: 'Windhawk',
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
        { label: 'Command Bar', accelerator: 'CmdOrCtrl+K', click: send('palette') },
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

// Links that try to open a new window become new Windhawk tabs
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

  ses.webRequest.onBeforeRequest((details, callback) => {
    let host = '';
    try { host = new URL(details.url).hostname; } catch (e) {}
    const page = details.resourceType === 'mainFrame';
    if ((page || details.resourceType === 'subFrame') && Date.now() < focus.until && matches(host, focus.sites)) return callback({ cancel: true });
    if (!page && matches(host, AD_HOSTS)) {
      BrowserWindow.getAllWindows().forEach((w) => w.webContents.send('blocked'));
      return callback({ cancel: true });
    }
    callback({});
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
