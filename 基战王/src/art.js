/* 基战王 · 高精度角色绘制（按实拍参考重制）
   与 CatRig 共用同一套姿势参数，保证动画逻辑不变，只换画法。 */
'use strict';

var Art = (function () {

  var P = null;      // 当前角色调色板
  var SQUINT = false; // 眯眼
  var C = {
    fur: '#f8f5ed',
    furMid: '#e6e0d2',
    furShade: '#d3ccba',
    patch: '#8d8378',
    patchDark: '#736a60',
    patchLight: '#a49a8d',
    outline: '#241f1c',
    iris1: '#d8cf6a',
    iris2: '#a2953a',
    nose: '#e8a3a3',
    noseDark: '#c97e80',
    mouthIn: '#63262f',
    tongue: '#d9798a',
    innerEar: '#e7a9a4'
  };

  function line(g, pts, w, col) {
    g.beginPath();
    g.moveTo(pts[0], pts[1]);
    for (var i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]);
    g.lineWidth = w;
    g.lineCap = 'round';
    g.lineJoin = 'round';
    g.strokeStyle = col;
    g.stroke();
  }

  function taperLimb(g, x0, y0, x1, y1, w, bend, fill, outline, pawFill) {
    var mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
    var dx = x1 - x0, dy = y1 - y0;
    var len = Math.sqrt(dx * dx + dy * dy) || 1;
    var nx = -dy / len, ny = dx / len;
    var cx = mx + nx * bend, cy = my + ny * bend;
    g.beginPath();
    g.moveTo(x0, y0);
    g.quadraticCurveTo(cx, cy, x1, y1);
    g.lineCap = 'round';
    g.lineWidth = w + 7;
    g.strokeStyle = outline;
    g.stroke();
    g.lineWidth = w;
    g.strokeStyle = fill;
    g.stroke();
    // 爪：扁一点的椭圆，像踩在地上
    g.beginPath();
    g.ellipse(x1 + 3, y1 + 1, w * 0.62, w * 0.46, 0, 0, Math.PI * 2);
    g.fillStyle = pawFill || fill;
    g.fill();
    g.lineWidth = 4.5;
    g.strokeStyle = outline;
    g.stroke();
  }

  function bodyPath(g, bob) {
    g.beginPath();
    g.moveTo(-50, -60 + bob);
    g.bezierCurveTo(-56, -92 + bob, -24, -106 + bob, 4, -104 + bob);
    g.bezierCurveTo(34, -102 + bob, 52, -90 + bob, 53, -66 + bob);
    g.bezierCurveTo(54, -42 + bob, 38, -25 + bob, 10, -22 + bob);
    g.bezierCurveTo(-20, -19 + bob, -48, -33 + bob, -50, -60 + bob);
    g.closePath();
  }

  function headPath(g) {
    g.beginPath();
    g.ellipse(0, 0, 44, 43, 0, 0, Math.PI * 2);
  }

  /* ---------- 基米 ---------- */
  function drawJimi(g, look, o) {
    P = look.c || C;
    SQUINT = !!look.squint;
    var p = CatRig.buildPose(o);
    var s = o.scale || 1;
    var sx = o.squashX || 1, sy = o.squashY || 1;
    var bob = p.bob - p.crouch;
    var O = P.outline;

    g.save();
    g.globalAlpha = (o.alpha == null ? 1 : o.alpha);

    // 影子
    g.save();
    g.translate(o.x, o.y);
    g.scale(o.dir * s * sx, s * sy);
    if (p.rot) {
      g.translate(0, -10); g.rotate(p.rot); g.translate(0, 10);
    }

    /* ---- 尾巴（深色虎斑，粗，末端向上卷）---- */
    var tw = p.tail;
    var tipX = -92 - tw * 13, tipY = -116 + bob + tw * 22;
    g.beginPath();
    g.moveTo(-26, -54 + bob);
    g.bezierCurveTo(-72, -40 + bob + tw * 8, -106, -76 + bob + tw * 18, tipX, tipY);
    g.lineCap = 'round';
    g.lineWidth = 27;
    g.strokeStyle = O;
    g.stroke();
    g.lineWidth = 19;
    g.strokeStyle = P.patch;
    g.stroke();
    // 尾尖浅色
    g.beginPath();
    g.arc(tipX, tipY, 8.5, 0, Math.PI * 2);
    g.fillStyle = P.patchDark;
    g.fill();

    /* ---- 远侧两条腿 ---- */
    taperLimb(g, -18, -40 + bob, -34 + p.hb, -4, 17, 9, P.furShade, O, P.furMid);
    taperLimb(g, 26, -42 + bob, 34 + p.fb, -4, 15, 7, P.furShade, O, P.furMid);

    /* ---- 身体 ---- */
    bodyPath(g, bob);
    g.fillStyle = P.fur;
    g.fill();

    g.save();
    bodyPath(g, bob);
    g.clip();

    // 背上的虎斑
    g.save();
    g.rotate(-0.06);
    g.beginPath();
    g.ellipse(-14, -94 + bob, 37, 22, 0.12, 0, Math.PI * 2);
    g.fillStyle = P.patch;
    g.fill();
    g.beginPath();
    g.ellipse(-50, -70 + bob, 17, 22, -0.2, 0, Math.PI * 2);
    g.fillStyle = P.patchDark;
    g.fill();
    // 斑纹边缘的碎块
    g.beginPath();
    g.ellipse(-6, -104 + bob, 18, 10, 0.3, 0, Math.PI * 2);
    g.fillStyle = P.patch;
    g.fill();
    g.restore();

    // 肚皮亮面
    g.beginPath();
    g.ellipse(6, -44 + bob, 40, 24, -0.05, 0, Math.PI * 2);
    g.fillStyle = P.fur;
    g.fill();
    // 底部暗面
    g.beginPath();
    g.ellipse(0, -16 + bob, 62, 30, 0, 0, Math.PI * 2);
    g.fillStyle = 'rgba(196,187,170,.55)';
    g.fill();
    // 背部高光
    g.beginPath();
    g.ellipse(-10, -98 + bob, 30, 9, 0.06, 0, Math.PI * 2);
    g.fillStyle = 'rgba(255,255,255,.5)';
    g.fill();
    g.restore();

    bodyPath(g, bob);
    g.lineWidth = 7;
    g.strokeStyle = O;
    g.stroke();

    /* ---- 近侧后腿 ---- */
    taperLimb(g, -4, -38 + bob, -20 + p.hn, -4, 18, 9, P.fur, O, P.fur);

    /* ---- 头 ---- */
    g.save();
    g.translate(26, -130 + bob);
    g.rotate(p.head * 0.8 + p.lean * 0.5);

    var eb = -p.earBack * 10;
    // 后耳
    g.beginPath();
    g.moveTo(-30, -24); g.lineTo(-36 + eb, -68); g.lineTo(2, -40);
    g.closePath();
    g.fillStyle = P.fur; g.fill();
    g.lineWidth = 7; g.strokeStyle = O; g.stroke();
    g.beginPath();
    g.moveTo(-24, -30); g.lineTo(-29 + eb, -58); g.lineTo(-2, -40);
    g.closePath();
    g.fillStyle = P.innerEar; g.fill();

    // 前耳
    g.beginPath();
    g.moveTo(8, -42); g.lineTo(26 + eb, -76); g.lineTo(38, -26);
    g.closePath();
    g.fillStyle = P.fur; g.fill();
    g.lineWidth = 7; g.strokeStyle = O; g.stroke();
    g.beginPath();
    g.moveTo(15, -40); g.lineTo(26 + eb, -65); g.lineTo(33, -30);
    g.closePath();
    g.fillStyle = P.innerEar; g.fill();

    // 头
    headPath(g);
    g.fillStyle = P.fur;
    g.fill();

    g.save();
    headPath(g);
    g.clip();
    // 头顶虎斑（压到眉心的那撮）
    g.save();
    g.rotate(-0.1);
    g.beginPath();
    g.ellipse(-6, -40, 44, 26, 0, 0, Math.PI * 2);
    g.fillStyle = P.patch;
    g.fill();
    g.restore();
    // 额头竖纹
    g.beginPath();
    g.moveTo(-2, -66); g.lineTo(6, -30); g.lineTo(14, -32); g.lineTo(8, -66);
    g.closePath();
    g.fillStyle = P.patchDark;
    g.fill();
    // 脸颊暗面
    g.beginPath();
    g.ellipse(-22, 14, 30, 26, 0.2, 0, Math.PI * 2);
    g.fillStyle = 'rgba(205,196,178,.5)';
    g.fill();
    // 下巴亮
    g.beginPath();
    g.ellipse(14, 34, 26, 14, 0, 0, Math.PI * 2);
    g.fillStyle = P.fur;
    g.fill();
    g.restore();

    // 只描上半圈：下方与身体相接处不画线，避免"戴项圈"
    g.beginPath();
    g.arc(0, 0, 44, Math.PI * 0.80, Math.PI * 2.20);
    g.lineWidth = 7;
    g.lineCap = 'round';
    g.strokeStyle = O;
    g.stroke();

    // 口鼻（浅色块）
    g.beginPath();
    g.ellipse(14, 22, 26, 17, 0.04, 0, Math.PI * 2);
    g.fillStyle = P.fur;
    g.fill();
    g.beginPath();
    g.ellipse(14, 22, 26, 17, 0.04, 0, Math.PI * 2);
    g.lineWidth = 2.2;
    g.strokeStyle = 'rgba(60,50,44,.25)';
    g.stroke();

    // 鼻
    g.beginPath();
    g.moveTo(8, 8); g.quadraticCurveTo(14, 4, 20, 8);
    g.quadraticCurveTo(20, 14, 14, 15);
    g.quadraticCurveTo(8, 14, 8, 8);
    g.closePath();
    g.fillStyle = P.nose;
    g.fill();
    g.lineWidth = 2.4; g.strokeStyle = P.noseDark; g.stroke();
    g.beginPath();
    g.ellipse(12, 10, 3, 2, 0, 0, Math.PI * 2);
    g.fillStyle = 'rgba(255,255,255,.6)';
    g.fill();

    // 嘴
    if (p.mouth > 0.2) {
      var m = p.mouth;
      g.beginPath();
      g.moveTo(14, 16);
      g.bezierCurveTo(2, 20, -2, 34 + m * 8, 12, 40 + m * 8);
      g.bezierCurveTo(28, 40 + m * 8, 30, 22, 14, 16);
      g.closePath();
      g.fillStyle = P.mouthIn;
      g.fill();
      g.lineWidth = 4;
      g.strokeStyle = O;
      g.stroke();
      // 舌头
      g.beginPath();
      g.ellipse(13, 34 + m * 6, 8, 5 + m * 3, 0, 0, Math.PI * 2);
      g.fillStyle = P.tongue;
      g.fill();
      // 上牙
      g.beginPath();
      g.moveTo(4, 20); g.lineTo(8, 25); g.lineTo(11, 20);
      g.moveTo(17, 20); g.lineTo(20, 25); g.lineTo(23, 19);
      g.fillStyle = '#fff';
      g.fill();
    } else {
      // 抿嘴（W 形）
      g.beginPath();
      g.moveTo(14, 16);
      g.lineTo(14, 20);
      g.moveTo(14, 20);
      g.quadraticCurveTo(8, 25, 4, 21);
      g.moveTo(14, 20);
      g.quadraticCurveTo(20, 25, 24, 21);
      g.lineWidth = 2.6;
      g.lineCap = 'round';
      g.strokeStyle = O;
      g.stroke();
    }

    /* ---- 眼睛（3/4 视角，两只都画）---- */
    drawEye(g, -4, -14, 9.5, 12.5, p.eyeOpen, 0.82);
    drawEye(g, 24, -16, 11, 14, p.eyeOpen, 1);

    // 眉（不爽的时候压下来）
    if (p.earBack > 0.4 || o.state === 'attack' || o.state === 'heavy' || o.state === 'smash' || o.state === 'airdive') {
      g.beginPath();
      g.moveTo(-15, -30); g.lineTo(1, -23);
      g.moveTo(15, -26); g.lineTo(29, -32);
      g.lineWidth = 4;
      g.lineCap = 'round';
      g.strokeStyle = O;
      g.stroke();
    }

    // 胡须
    g.strokeStyle = 'rgba(60,52,44,.45)';
    g.lineWidth = 1.6;
    var ws = [[30, 14, 62, 6], [31, 20, 64, 20], [29, 26, 58, 34]];
    for (var i = 0; i < ws.length; i++) {
      g.beginPath();
      g.moveTo(ws[i][0], ws[i][1]);
      g.quadraticCurveTo((ws[i][0] + ws[i][2]) / 2, ws[i][1] - 2, ws[i][2], ws[i][3]);
      g.stroke();
    }

    g.restore();

    // 头顶问号（耄耋老师的招牌）
    if (look.mark === '?') {
      var qy = -196 + Math.sin(o.t * 2.4) * 5;
      g.save();
      g.font = 'bold 54px "Microsoft YaHei", sans-serif';
      g.textAlign = 'center';
      g.lineWidth = 10;
      g.strokeStyle = P.outline;
      g.strokeText('?', 46, qy);
      g.fillStyle = '#fdfaf2';
      g.fillText('?', 46, qy);
      g.restore();
    }

    /* ---- 近侧前腿（当手用）---- */
    var px = 46 + p.armX + p.fn * 0.4;
    var py = -6 + p.armY * 1.12;
    taperLimb(g, 34, -44 + bob, px, py, 16, 6, P.fur, O, P.fur);
    // 爪尖
    if (p.armX > 24) {
      g.save();
      g.strokeStyle = '#fffdf6';
      g.lineWidth = 3.4;
      g.lineCap = 'round';
      for (var c = 0; c < 3; c++) {
        g.beginPath();
        g.moveTo(px + 2 + c * 1.5, py - 6 + c * 6);
        g.lineTo(px + 16 + c * 2, py - 12 + c * 7);
        g.stroke();
      }
      g.restore();
    }

    g.restore();
  }

  function drawEye(g, x, y, rx, ry, open, dim) {
    if (open < 0.18) {
      g.beginPath();
      g.moveTo(x - rx, y);
      g.quadraticCurveTo(x, y + 3, x + rx, y);
      g.lineWidth = 3.4;
      g.lineCap = 'round';
      g.strokeStyle = P.outline;
      g.stroke();
      return;
    }
    var r = ry * open * (SQUINT ? 0.55 : 1);
    g.save();
    g.translate(x, y);
    g.rotate(-0.07);

    // 眼白
    g.beginPath();
    g.ellipse(0, 0, rx, r, 0, 0, Math.PI * 2);
    g.fillStyle = '#fdfaf2';
    g.fill();
    // 虹膜（略小于眼白）
    var irx = rx * 0.88, iry = r * 0.9;
    var grd = g.createLinearGradient(0, -iry, 0, iry);
    grd.addColorStop(0, P.iris1);
    grd.addColorStop(1, P.iris2);
    g.beginPath();
    g.ellipse(0, 0, irx, iry, 0, 0, Math.PI * 2);
    g.fillStyle = grd;
    g.fill();
    // 瞳孔
    g.beginPath();
    g.ellipse(0.5, 0, irx * 0.36, iry * 0.8, 0, 0, Math.PI * 2);
    g.fillStyle = '#17140f';
    g.fill();
    // 高光
    g.beginPath();
    g.arc(-irx * 0.34, -iry * 0.4, irx * 0.32, 0, Math.PI * 2);
    g.fillStyle = 'rgba(255,255,255,.95)';
    g.fill();
    g.beginPath();
    g.arc(irx * 0.36, iry * 0.36, irx * 0.15, 0, Math.PI * 2);
    g.fillStyle = 'rgba(255,255,255,.6)';
    g.fill();
    // 上眼睑（压下来一点，显得有点困）
    g.beginPath();
    g.ellipse(0, -r * 1.02, rx * 1.02, r * 0.44, 0, 0, Math.PI * 2);
    g.fillStyle = P.fur;
    g.fill();
    g.restore();

    // 眼线
    g.beginPath();
    g.ellipse(x, y, rx + 1.2, r + 1.2, 0, 0, Math.PI * 2);
    g.lineWidth = 3.4;
    g.strokeStyle = P.outline;
    g.stroke();
  }

  /* ---------- 调度 ---------- */
  function draw(g, look, o) {
    if (!look) return;               // 没有程序化定义的角色（如纯贴图新角色）直接跳过
    if (o.character === 'jimi' || o.character === 'maodie') return drawJimi(g, look, o);
    return CatRig.draw(g, look, o);
  }

  return { draw: draw, jimi: drawJimi };
})();
