/* 暂存游戏文件到 pack/app/（electron-builder 只打包 app 根内的文件）
   同时把 3D 最终战工程拷到 pack/3d/，作为 extraResources 一起发行。 */
'use strict';
const fs = require('fs');
const path = require('path');

const SRC = path.join(__dirname, '..');
const APP = path.join(__dirname, 'app');
const GAME3D = path.join(SRC, '..', '基战王3D_Castagne');
const OUT3D = path.join(__dirname, '3d');
const SKIP = new Set(['.godot', 'tools', '_validation.png', '_validation_2p.png', '启动3D原型.bat', '启动3D原型_双人.bat', '验证3D原型.bat']);

function copyDir(from, to) {
  fs.mkdirSync(to, { recursive: true });
  for (const name of fs.readdirSync(from)) {
    if (SKIP.has(name)) continue;
    const f = path.join(from, name);
    const t = path.join(to, name);
    if (fs.statSync(f).isDirectory()) copyDir(f, t);
    else fs.copyFileSync(f, t);
  }
}

fs.rmSync(APP, { recursive: true, force: true });
fs.mkdirSync(APP, { recursive: true });
fs.copyFileSync(path.join(SRC, 'index.html'), path.join(APP, 'index.html'));
copyDir(path.join(SRC, 'src'), path.join(APP, 'src'));
if (fs.existsSync(path.join(SRC, 'assets'))) copyDir(path.join(SRC, 'assets'), path.join(APP, 'assets'));
console.log('staged ->', APP);

fs.rmSync(OUT3D, { recursive: true, force: true });
if (fs.existsSync(GAME3D)) {
  copyDir(GAME3D, OUT3D);
  console.log('staged 3D ->', OUT3D);
}
