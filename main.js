const { app, BrowserWindow, Menu, dialog, ipcMain, shell, net } = require('electron');
const path = require('path'); const fs = require('fs');
const cfgFile = () => path.join(app.getPath('userData'), 'desktop.json');
const cfg = (() => { try { return JSON.parse(fs.readFileSync(cfgFile(), 'utf8')); } catch (e) { return {}; } })();
const saveCfg = () => { try { fs.writeFileSync(cfgFile(), JSON.stringify(cfg)); } catch (e) { } };
let win = null; let pendingOpen = null;

if (!app.requestSingleInstanceLock()) { app.quit(); }
app.on('second-instance', (_, argv) => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); const f = fileArg(argv); if (f) openPath(f); } });
function fileArg(argv) { return argv.slice(1).find(a => /\.(maps|json)$/i.test(a) && fs.existsSync(a)); }
function openPath(p) { try { const t = fs.readFileSync(p, 'utf8'); if (win && !win.webContents.isLoading()) win.webContents.send('open-path', t, p); else pendingOpen = [t, p]; } catch (e) { dialog.showErrorBox('MAPS', 'Could not open ' + p + '\n' + e.message); } }

function createWindow() {
  const b = cfg.bounds || { width: 1500, height: 940 };
  win = new BrowserWindow({ ...b, minWidth: 900, minHeight: 600, title: 'MAPS', backgroundColor: '#f4f2ec', icon: path.join(__dirname, 'build', 'icon.png'), autoHideMenuBar: false,
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, spellcheck: true } });
  if (cfg.max) win.maximize();
  win.loadFile(path.join(__dirname, 'index.html'));
  win.webContents.on('did-finish-load', () => { if (pendingOpen) { win.webContents.send('open-path', ...pendingOpen); pendingOpen = null; } });
  win.on('close', () => { cfg.max = win.isMaximized(); if (!cfg.max) cfg.bounds = win.getBounds(); saveCfg(); });
  // links: web pages open in the normal browser, MAPS viewers/print windows stay inside the app
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^https?:/i.test(url)) { shell.openExternal(url); return { action: 'deny' }; } return { action: 'allow', overrideBrowserWindowOptions: { width: 1200, height: 860, icon: path.join(__dirname, 'build', 'icon.png'), autoHideMenuBar: true } }; });
  win.webContents.on('will-navigate', (e, url) => { if (/^https?:/i.test(url)) { e.preventDefault(); shell.openExternal(url); } });
  // anything that still downloads the browser way gets a Save As dialog in the last folder used
  win.webContents.session.on('will-download', (e, item) => { item.setSaveDialogOptions({ defaultPath: path.join(cfg.lastDir || app.getPath('documents'), item.getFilename()) }); item.once('done', (ev, st) => { if (st === 'completed') { cfg.lastDir = path.dirname(item.getSavePath()); saveCfg(); } }); });
}

ipcMain.handle('save-file', async (_, o) => {
  const def = o.path || path.join(cfg.lastDir || app.getPath('documents'), o.filename || 'export');
  const r = await dialog.showSaveDialog(win, { title: 'Save ' + (o.filename || ''), defaultPath: def, filters: o.filters });
  if (r.canceled || !r.filePath) return null;
  fs.writeFileSync(r.filePath, typeof o.data === 'string' ? o.data : Buffer.from(o.data));
  cfg.lastDir = path.dirname(r.filePath); saveCfg(); return { path: r.filePath };
});
ipcMain.handle('write-file', async (_, p, data) => { const tmp = p + '.tmp'; fs.writeFileSync(tmp, data); fs.renameSync(tmp, p); return true; });
ipcMain.handle('open-files', async (_, o = {}) => {
  const r = await dialog.showOpenDialog(win, { defaultPath: cfg.lastDir || app.getPath('documents'), filters: o.filters, properties: ['openFile', ...(o.multi ? ['multiSelections'] : [])] });
  if (r.canceled) return null; cfg.lastDir = path.dirname(r.filePaths[0]); saveCfg();
  return r.filePaths.map(p => ({ path: p, name: path.basename(p), data: o.text ? fs.readFileSync(p, 'utf8') : fs.readFileSync(p) }));
});
ipcMain.handle('reveal', (_, p) => shell.showItemInFolder(p));
/* read-only fetches for the Wikipedia importer: Wikipedia and Wikimedia only */
ipcMain.handle('net-fetch', async (_, url, kind) => {
  let u; try { u = new URL(url); } catch (e) { return { ok: false, status: 0 }; }
  if (u.protocol !== 'https:' || !/(^|\.)(wikipedia|wikimedia|wikidata)\.org$/i.test(u.hostname)) return { ok: false, status: 403 };
  try { const r = await net.fetch(u.toString(), { headers: { 'User-Agent': 'MAPS/1.8 (fictional politics app; desktop)' } }); const buf = Buffer.from(await r.arrayBuffer()); return { ok: r.ok, status: r.status, type: r.headers.get('content-type') || '', body: kind === 'bin' ? buf.toString('base64') : buf.toString('utf8') }; }
  catch (e) { return { ok: false, status: 0, error: e.message }; }
});

function menu() {
  const send = a => () => win && win.webContents.send('menu', a);
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    { label: 'File', submenu: [
      { label: 'Start page', click: send('home') },
      { label: 'Open nation file…', accelerator: 'CmdOrCtrl+O', click: send('openNationFile') },
      { label: 'Save nation to file…', accelerator: 'CmdOrCtrl+Shift+S', click: send('saveNationAs') },
      { type: 'separator' },
      { label: 'Export', submenu: [
        { label: 'Complete nation (.json)…', click: send('exportProject') },
        { label: 'Nation data workbook (.xlsx)…', click: send('exportNationXlsx') },
        { label: 'All nations & versions backup…', click: send('exportAll') },
        { label: 'Encyclopedia website (.html)…', click: send('exportWebsite') } ] },
      { label: 'Import nation (into MAPS)…', click: send('importProject') },
      { type: 'separator' },
      { label: 'Open data folder', click: () => shell.openPath(app.getPath('userData')) },
      { type: 'separator' }, { role: 'quit', label: 'Exit' } ] },
    { label: 'View', submenu: [{ role: 'reload' }, { type: 'separator' }, { role: 'resetZoom' }, { role: 'zoomIn' }, { role: 'zoomOut' }, { type: 'separator' }, { role: 'togglefullscreen' }, { role: 'toggleDevTools', label: 'Developer tools' }] },
    { label: 'Help', submenu: [{ label: "What's new", click: send('whatsNew') }, { label: 'About MAPS', click: () => dialog.showMessageBox(win, { type: 'info', title: 'MAPS', message: 'MAPS — Maps Archiving Political Simulator', detail: `Desktop edition ${app.getVersion()}\nYour nations are stored in:\n${app.getPath('userData')}` }) }] }
  ]));
}
app.whenReady().then(() => { menu(); createWindow(); const f = fileArg(process.argv); if (f) openPath(f); });
app.on('window-all-closed', () => app.quit());
