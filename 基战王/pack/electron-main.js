/* 基战王 · Electron 主进程：2D 主游戏 + 第 10 关 3D 最终战桥 */
'use strict';
const { app, BrowserWindow, Menu, ipcMain, screen } = require('electron');
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');

let win = null;

let in3D = false;
let lastBridge = { stage: 'idle' };
let warm = null;   // 后台预启动的 3D 进程
let warmTimer = null;

function createWindow() {
  win = new BrowserWindow({
    width: 1280,
    height: 720,
    useContentSize: true,
    minWidth: 640,
    minHeight: 420,
    title: '基战王',
    backgroundColor: '#141c1e',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true
    }
  });
  Menu.setApplicationMenu(null);
  win.loadFile(path.join(__dirname, 'app', 'index.html'));
}

function find3D() {
  const candidates = [];
  if (app.isPackaged) {
    candidates.push(path.join(process.resourcesPath, '3d'));
  }
  candidates.push(path.join(__dirname, '3d'));
  candidates.push(path.join(__dirname, '..', '基战王3D_Castagne'));
  for (const dir of candidates) {
    const exe = path.join(dir, 'godot', 'Godot.exe');
    if (fs.existsSync(exe) && fs.existsSync(path.join(dir, 'project.godot'))) {
      return { dir, exe };
    }
  }
  return null;
}

function startWarm() {
  if (warm && !warm.exited) return 'already';
  const game = find3D();
  if (!game) return 'fallback';
  const resultPath = path.join(app.getPath('userData'), 'stone3d_warm_result.txt');
  const wakePath = path.join(app.getPath('userData'), 'stone3d_wake');
  const shownPath = wakePath + '.shown';
  try { fs.unlinkSync(resultPath); } catch (e) {}
  try { fs.unlinkSync(wakePath); } catch (e) {}
  try { fs.unlinkSync(shownPath); } catch (e) {}

  const args = ['--path', game.dir,
    '--resolution', '1280x720',
    '--position', '-20000,-20000',
    '--', '--prewarm', '--wake-path', wakePath, '--result-path', resultPath];
  let child;
  try {
    child = spawn(game.exe, args, { cwd: game.dir, detached: false, stdio: 'ignore' });
  } catch (e) {
    return 'fallback';
  }
  let resolveExit;
  const exitPromise = new Promise((r) => { resolveExit = r; });
  const w = { child, resultPath, wakePath, shownPath, exited: false, resolveExit, promise: exitPromise };
  warm = w;
  lastBridge = Object.assign({}, lastBridge, { stage: 'warm-started', args });
  // 预启动窗口可能短暂抢前台；把键盘焦点还给 2D
  const pullBack = () => {
    if (!in3D && win && !win.isDestroyed()) {
      try { win.focus(); win.webContents.focus(); } catch (e) {}
    }
  };
  setTimeout(pullBack, 120);
  setTimeout(pullBack, 700);
  setTimeout(pullBack, 1600);
  child.on('error', () => { w.exited = true; resolveExit({ code: -1, error: true }); });
  child.on('exit', (code) => {
    w.exited = true;
    if (warmTimer) { clearTimeout(warmTimer); warmTimer = null; }
    resolveExit({ code });
  });
  if (warmTimer) clearTimeout(warmTimer);
  warmTimer = setTimeout(() => {
    if (warm && !warm.exited) { try { warm.child.kill(); } catch (e) {} }
  }, 300000);
  return 'ok';
}

function readResult(file) {
  try {
    const v = fs.readFileSync(file, 'utf8').trim();
    if (v === 'win' || v === 'lose' || v === 'test') return v === 'test' ? 'win' : v;
  } catch (e) {}
  return 'lose';
}

async function fightWithWarm() {
  if (in3D) return 'lose';
  if (!warm || warm.exited) return run3D(false);
  in3D = true;
  const w = warm;
  lastBridge = Object.assign({}, lastBridge, { stage: 'wake' });
  try { fs.writeFileSync(w.wakePath, 'go', 'utf8'); } catch (e) {
    in3D = false;
    return 'fallback';
  }
  // 等 Godot 真正全屏显示后再收起 2D，避免中间露出桌面
  await new Promise((resolve) => {
    const t0 = Date.now();
    const tick = () => {
      if (fs.existsSync(w.shownPath) || Date.now() - t0 > 12000) return resolve();
      setTimeout(tick, 80);
    };
    tick();
  });
  if (win && !win.isDestroyed()) win.hide();
  const ex = await w.promise;
  in3D = false;
  warm = null;
  const value = readResult(w.resultPath);
  lastBridge = Object.assign({}, lastBridge, { stage: 'done', result: value, exitCode: ex && ex.code });
  if (win && !win.isDestroyed()) { win.show(); win.focus(); }
  return value;
}

async function run3D(smoke) {
  if (in3D) return 'lose';
  const game = find3D();
  lastBridge = { stage: 'find', game: game || null, packaged: app.isPackaged, resources: process.resourcesPath };
  if (!game) return 'fallback';

  // 2D 主窗留在后台（只把声音停掉），3D 窗口盖在上面；退出后直接回来
  const resultPath = path.join(app.getPath('userData'), 'stone3d_result.txt');
  try { fs.unlinkSync(resultPath); } catch (e) {}

  in3D = true;
  const result = await new Promise((resolve) => {
    let settled = false;
    const done = (value, extra) => {
      if (settled) return;
      settled = true;
      in3D = false;
      lastBridge = Object.assign({}, lastBridge, { stage: 'done', result: value }, extra || {});
      if (win && !win.isDestroyed()) {
        win.show();
        win.focus();
      }
      resolve(value);
    };

    let child;
    try {
      const args = ['--path', game.dir, '--fullscreen', '--', '--result-path', resultPath];
      if (smoke) args.push('--smoke');
      child = spawn(game.exe, args, {
        cwd: game.dir,
        detached: false,
        stdio: 'ignore'
      });
      lastBridge = Object.assign({}, lastBridge, { stage: 'spawned', args });
      // 3D 窗口可能在 2D 窗口后面；延迟把 2D 收起，保证玩家看到的是 3D
      setTimeout(() => { if (win && !win.isDestroyed()) win.hide(); }, 1200);
    } catch (e) {
      done('fallback', { spawnError: String(e) });
      return;
    }
    child.on('error', (err) => done('fallback', { spawnError: String(err) }));
    child.on('exit', (code) => {
      let value = 'lose';
      try {
        const v = fs.readFileSync(resultPath, 'utf8').trim();
        if (v === 'win' || v === 'lose' || v === 'test') value = v === 'test' ? 'win' : v;
      } catch (e) {
        lastBridge = Object.assign({}, lastBridge, { readError: String(e) });
      }
      done(value, { exitCode: code });
    });
  });
  return result;
}

ipcMain.handle('stone3d:preload', () => startWarm());
ipcMain.handle('stone3d:finalFight', () => fightWithWarm());

app.on('will-quit', () => {
  if (warm && !warm.exited) { try { warm.child.kill(); } catch (e) {} }
});

app.whenReady().then(() => {
  const selfTest = process.argv.includes('--self-test-3d');
  const out = path.join(app.getPath('temp'), 'jzw_bridge_test.txt');
  const writeTest = (o) => { try { fs.writeFileSync(out, JSON.stringify(o, null, 2), 'utf8'); } catch (e) {} };
  if (selfTest) writeTest({ stage: 'ready', app: app.isPackaged, resources: process.resourcesPath, find: find3D() });
  try { createWindow(); } catch (e) { writeTest({ stage: 'window-error', error: String(e) }); app.quit(); return; }
  if (selfTest) {
    let tested = false;
    const runSelfTest = async () => {
      if (tested) return;
      tested = true;
      try {
        const hasBridge = await win.webContents.executeJavaScript('typeof window.jzw3D');
        const result = await win.webContents.executeJavaScript('window.jzw3D.finalFight()');
        lastBridge = Object.assign({}, lastBridge, { hasBridge, result });
      } catch (e) {
        lastBridge = Object.assign({}, lastBridge, { testError: String(e) });
      }
      writeTest(lastBridge);
      app.quit();
    };
    setTimeout(runSelfTest, 3000);
    win.webContents.on('did-fail-load', (_e, code, desc, url) => writeTest({ stage: 'load-fail', code, desc, url }));
    win.webContents.once('did-finish-load', runSelfTest);
  }
});
app.on('window-all-closed', () => app.quit());
app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow();
});
