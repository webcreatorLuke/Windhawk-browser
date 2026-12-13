// Windhawk extras: blocking counter, speed meter, command bar, workspaces, focus mode, split view, sleeping tabs
const WS = { School: '#3D6BFF', Work: '#1F9D66', Games: '#D9480F' };
let ws = store.get('velotic.ws', 'School'), splitId = null;
window.wsKey = '.' + ws;

document.head.insertAdjacentHTML('beforeend', `<style>
#ws { height:28px; margin:0 6px 3px 0; border:0; border-radius:8px; background:var(--signal); color:#fff; font:inherit; font-weight:600; -webkit-app-region:no-drag; }
#speed { color:var(--muted); min-width:44px; text-align:right; }
.pg.split-l { width:50%; } .pg.split-r, webview.pg.split-r { display:flex; left:50%; width:50%; border-left:3px solid var(--signal); }
iframe.pg.split-r { display:block; }
body.split .cover { right:50%; }
#pal input, #focusDlg textarea { width:100%; padding:10px; border:1px solid var(--line); border-radius:8px; background:var(--field); color:var(--text); font:inherit; }
#palList { max-height:300px; overflow:auto; margin-top:8px; }
#palList button { display:block; width:100%; text-align:left; padding:8px; border-radius:6px; }
#palList button.sel { background:var(--raise); }
</style>`);
document.body.insertAdjacentHTML('beforeend', `
<dialog id="pal"><input id="palQ" placeholder="Type a tab, bookmark or action"><div id="palList"></div></dialog>
<dialog id="focusDlg"><h3>Focus for 25 minutes</h3><textarea id="focusSites" rows="6" placeholder="One site per line"></textarea>
<p class="row"><button id="focusCancel">Cancel</button><button class="primary" id="focusStart">Start</button></p></dialog>`);
tabsEl.insertAdjacentHTML('afterbegin', '<select id="ws" aria-label="Workspace">' + Object.keys(WS).map((n) => '<option>' + n + '</option>').join('') + '</select>');
addr.insertAdjacentHTML('afterend', '<span id="speed" title="Page load time"></span><button class="nav" id="splitBtn" title="Split view">◫</button><button class="nav" id="focusBtn" title="Focus mode">◎</button>');
home.insertAdjacentHTML('beforeend', '<p id="count"></p>');

// Blocked counter
const showCount = () => { $('#count').textContent = IS_ELECTRON ? store.get('velotic.blocked', 0).toLocaleString() + ' ads and trackers blocked' : ''; };
if (IS_ELECTRON) ipcRenderer.on('blocked', () => { store.set('velotic.blocked', store.get('velotic.blocked', 0) + 1); showCount(); });

// Speed meter
const baseCreate = createView;
createView = (tab, url, yt) => {
  baseCreate(tab, url, yt);
  let start = performance.now();
  const done = () => { if (start) { tab.speed = ((performance.now() - start) / 1000).toFixed(1) + 's'; start = 0; render(); } };
  if (IS_ELECTRON) {
    tab.view.addEventListener('did-start-navigation', (e) => { if (e.isMainFrame && !e.isInPlace) { start = performance.now(); tab.speed = ''; } });
    tab.view.addEventListener('did-stop-loading', done);
  } else tab.view.addEventListener('load', done);
};

// Workspaces + split view
const baseRender = render, baseActivate = activate, baseClose = closeTab;
render = () => {
  tabs.forEach((t) => { t.ws = t.ws || ws; t.el.hidden = t.ws !== ws; });
  baseRender();
  const other = tabs.find((t) => t.id === splitId && t.ws === ws);
  const on = !!(other && other.view && splitId !== activeId);
  document.body.classList.toggle('split', on);
  tabs.forEach((t) => {
    if (!t.view) return;
    t.view.classList.toggle('split-r', on && t === other);
    t.view.classList.toggle('split-l', on && t.id === activeId);
  });
  $('#speed').textContent = (current() && current().speed) || '';
};

// Sleeping tabs
activate = (id) => {
  const old = current();
  if (old) old.used = Date.now();
  baseActivate(id);
  wake(current());
};
function wake(t) {
  if (!t || !t.asleep) return;
  t.asleep = false;
  t.el.style.opacity = '';
  navigate(t, t.url, { fromHistory: true });
}
function sleepTabs(minutes) {
  tabs.forEach((t) => {
    if (!t.view || t.id === activeId || t.id === splitId || Date.now() - (t.used || 0) < minutes * 60000) return;
    try { if (IS_ELECTRON && t.view.isCurrentlyAudible()) return; } catch (e) { return; }
    t.view.remove(); t.view = null; t.ready = false; t.loading = false; t.asleep = true;
    t.el.style.opacity = '.5';
  });
  render();
}
setInterval(() => sleepTabs(15), 60000);

function setWs(name) {
  ws = name; window.wsKey = '.' + name; splitId = null;
  store.set('velotic.ws', name);
  $('#ws').value = name;
  document.documentElement.style.setProperty('--signal', WS[name]);
  home.hidden = true; // rebuild this workspace's shortcuts
  const t = tabs.find((x) => x.ws === name);
  if (t) activate(t.id); else newTab();
}
$('#ws').onchange = (e) => setWs(e.target.value);
closeTab = (id) => {
  if (id === splitId) splitId = null;
  baseClose(id);
  if (current().ws !== ws) setWs(ws);
};
cycle = (dir) => {
  const list = tabs.filter((t) => t.ws === ws);
  activate(list[(list.indexOf(current()) + dir + list.length) % list.length].id);
};

function split() {
  if (splitId) { splitId = null; render(); return; }
  const t = current();
  if (!t.view) return; // open a page first
  splitId = t.id;
  const next = tabs.find((x) => x !== t && x.ws === ws);
  if (next) activate(next.id); else newTab();
}
$('#splitBtn').onclick = split;

// Focus mode
let focus = store.get('velotic.focus', { sites: ['youtube.com', 'reddit.com', 'tiktok.com'], until: 0 });
const sendFocus = () => { store.set('velotic.focus', focus); if (IS_ELECTRON) ipcRenderer.send('focus-set', focus); };
function toggleFocus() {
  if (!IS_ELECTRON) { $('#focusBtn').title = 'Focus mode needs the desktop app'; return; }
  if (focus.until > Date.now()) {
    if (confirm('End focus mode early?')) { focus.until = 0; sendFocus(); tick(); }
    return;
  }
  $('#focusSites').value = focus.sites.join('\n');
  $('#focusDlg').showModal();
}
$('#focusBtn').onclick = toggleFocus;
$('#focusCancel').onclick = () => $('#focusDlg').close();
$('#focusStart').onclick = () => {
  focus = { sites: $('#focusSites').value.split('\n').map((s) => hostOf(normalize(s))).filter(Boolean), until: Date.now() + 25 * 60000 };
  sendFocus(); tick(); $('#focusDlg').close();
  tabs.forEach((t) => {
    const h = hostOf(t.url);
    if (t.view && focus.sites.some((s) => h === s || h.endsWith('.' + s))) t.view.reload();
  });
};
function tick() {
  const s = Math.ceil((focus.until - Date.now()) / 1000);
  $('#focusBtn').textContent = s > 0 ? Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0') : '◎';
  $('#focusBtn').style.width = s > 0 ? '52px' : '';
}
setInterval(tick, 1000);

// Command bar
let found = [], sel = 0;
function commands() {
  return [
    ...tabs.map((t) => ['Tab: ' + t.title + ' (' + t.ws + ')', () => { if (t.ws !== ws) setWs(t.ws); activate(t.id); }]),
    ...store.get('velotic.bookmarks', []).map((b) => ['Bookmark: ' + b.title, () => navigate(current(), b.url)]),
    ...getShortcuts().map((s) => ['Open: ' + s.title, () => navigate(current(), s.url)]),
    ['New tab', () => newTab()], ['Close tab', () => closeTab(activeId)],
    ['Split view on/off', split], ['Focus mode', toggleFocus], ['Sleep other tabs', () => sleepTabs(0)],
    ...Object.keys(WS).map((n) => ['Workspace: ' + n, () => setWs(n)]),
  ];
}
function draw() {
  const q = $('#palQ').value.toLowerCase();
  found = commands().filter((c) => c[0].toLowerCase().includes(q));
  sel = Math.max(0, Math.min(sel, found.length - 1));
  $('#palList').innerHTML = found.map((c, i) => '<button data-i="' + i + '" class="' + (i === sel ? 'sel' : '') + '">' + esc(c[0]) + '</button>').join('');
  const el = $('#palList .sel'); if (el) el.scrollIntoView({ block: 'nearest' });
}
const run = (i) => { $('#pal').close(); if (found[i]) found[i][1](); };
function palette() {
  if ($('#pal').open) { $('#pal').close(); return; }
  $('#palQ').value = ''; sel = 0; draw();
  $('#pal').showModal(); $('#palQ').focus();
}
$('#palQ').oninput = () => { sel = 0; draw(); };
$('#palQ').onkeydown = (e) => {
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); sel += e.key === 'ArrowDown' ? 1 : -1; draw(); }
  else if (e.key === 'Enter') { e.preventDefault(); run(sel); }
};
$('#palList').onclick = (e) => { const b = e.target.closest('button'); if (b) run(+b.dataset.i); };
if (IS_ELECTRON) ipcRenderer.on('cmd', (_e, name) => { if (name === 'palette') palette(); });
else document.addEventListener('keydown', (e) => { if ((e.metaKey || e.ctrlKey) && e.code === 'KeyK') { e.preventDefault(); palette(); } });

showCount(); sendFocus(); render();
setWs(ws);

// Google blocks sign-in inside embedded browsers, so offer the user's own browser instead
if (IS_ELECTRON) {
  let lastSite = 'https://www.google.com';
  $('#views').insertAdjacentHTML('beforebegin', '<div id="gbar" hidden style="padding:8px 14px;background:var(--raise)">Google sign-in doesn’t work in Windhawk. You can use that site in your own browser instead. You’ll be signed in there, not here. <button class="primary" id="gopen">Open in my browser</button></div>');
  $('#gopen').onclick = () => require('electron').shell.openExternal(lastSite);
  const plainRender = render;
  render = () => {
    plainRender();
    const url = (current() && current().url) || '';
    const signIn = hostOf(url) === 'accounts.google.com';
    if (!signIn && /^https?:/.test(url)) lastSite = url;
    $('#gbar').hidden = !signIn;
  };
}
