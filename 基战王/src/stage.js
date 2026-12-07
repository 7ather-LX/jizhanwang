/* 基战王 · 场景：后巷（视差三层） */
'use strict';

/* 可踩的平台：单向平台，只能从上面落下来 */
var PLATFORMS = [
  { x1: 300, x2: 462, h: 96, kind: 'crate' },
  { x1: 560, x2: 702, h: 172, kind: 'awning' },
  { x1: 820, x2: 960, h: 92, kind: 'crate' },
  { x1: 1060, x2: 1210, h: 196, kind: 'ac' },
  { x1: 1330, x2: 1472, h: 124, kind: 'awning' },
  { x1: 1540, x2: 1682, h: 248, kind: 'ac' }
];

var Plat = {
  noGround: false,    // 大乱斗虚空图：脚下没有隐形地面
  _default: null,
  setPlatforms: function (list, noGround) {
    if (!this._default) this._default = PLATFORMS.slice();
    PLATFORMS.length = 0;
    if (list) for (var i = 0; i < list.length; i++) PLATFORMS.push(list[i]);
    this.noGround = !!noGround;
  },
  restoreDefault: function () {
    if (!this._default) return;
    PLATFORMS.length = 0;
    for (var i = 0; i < this._default.length; i++) PLATFORMS.push(this._default[i]);
    this.noGround = false;
  },
  // 脚下最高的支撑面（只算不高于 y 的平台）
  supportAt: function (x, y) {
    var best = this.noGround ? -999 : 0;
    for (var i = 0; i < PLATFORMS.length; i++) {
      var p = PLATFORMS[i];
      if (x >= p.x1 - 12 && x <= p.x2 + 12 && p.h <= y + 3 && p.h > best) best = p.h;
    }
    return best;
  },
  // 这一帧是否从上方穿过平台面
  landOn: function (x, prevY, y) {
    for (var i = 0; i < PLATFORMS.length; i++) {
      var p = PLATFORMS[i];
      if (x >= p.x1 - 12 && x <= p.x2 + 12 && prevY >= p.h - 1 && y <= p.h) return p.h;
    }
    return -1;
  }
};

var Stage = (function () {

  function sky(g) {
    var grd = g.createLinearGradient(0, 0, 0, G.GY);
    grd.addColorStop(0, '#0c171d');
    grd.addColorStop(0.42, '#193034');
    grd.addColorStop(0.78, '#2d4c47');
    grd.addColorStop(1, '#3f5f55');
    g.fillStyle = grd;
    g.fillRect(0, 0, G.W, G.GY);

    // 月亮
    g.save();
    g.globalAlpha = 0.85;
    g.beginPath();
    g.arc(300, 168, 26, 0, Math.PI * 2);
    g.fillStyle = '#dfe8dd';
    g.fill();
    g.globalAlpha = 0.12;
    g.beginPath();
    g.arc(300, 168, 58, 0, Math.PI * 2);
    g.fillStyle = '#e8f2e6';
    g.fill();
    g.restore();
  }

  function farBuildings(g, camX) {
    var off = -camX * 0.16;
    g.save();
    g.translate(off, 0);
    for (var i = 0; i < 26; i++) {
      var bx = i * 128 + hash(i * 3.1) * 40;
      if (bx > G.W + 160 || bx < -220) continue;
      var bw = 92 + hash(i * 7.7) * 46;
      var bh = 150 + hash(i * 5.3) * 130;
      var by = G.GY - bh - 40;
      g.fillStyle = '#12252a';
      g.fillRect(bx, by, bw, bh + 40);
      // 窗
      for (var r = 0; r < Math.floor(bh / 34); r++) {
        for (var c = 0; c < 3; c++) {
          var lit = hash(i * 13 + r * 3 + c) > 0.62;
          if (!lit) continue;
          g.fillStyle = hash(i + r + c) > 0.7 ? 'rgba(240,161,58,.55)' : 'rgba(120,180,170,.30)';
          g.fillRect(bx + 14 + c * 26, by + 16 + r * 34, 13, 17);
        }
      }
    }
    g.restore();
  }

  function midWall(g, camX) {
    var off = -camX * 0.5;
    g.save();
    g.translate(off, 0);

    var wallY = G.GY - 210;
    // 墙基
    g.fillStyle = '#1b3f3c';
    g.fillRect(-400, wallY, G.W + 1600, 210);
    // 砖
    for (var r = 0; r < 12; r++) {
      for (var c = 0; c < 140; c++) {
        var bx = -400 + c * 42 + (r % 2 ? 21 : 0);
        if (bx > G.W + 500 || bx < -420) continue;
        var sh = hash(r * 91 + c * 7);
        g.fillStyle = sh > 0.5 ? 'rgba(44,86,80,.55)' : 'rgba(34,70,66,.55)';
        g.fillRect(bx, wallY + r * 18, 39, 15);
      }
    }
    // 墙顶压条
    g.fillStyle = '#2c5450';
    g.fillRect(-400, wallY - 10, G.W + 1600, 12);

    // 涂鸦
    var gx = 52;
    g.save();
    g.translate(gx, wallY + 118);
    g.rotate(-0.06);
    g.font = 'bold 84px "Microsoft YaHei", sans-serif';
    g.textAlign = 'center';
    g.fillStyle = 'rgba(150,58,52,.17)';
    g.fillText('基', 0, 0);
    g.font = 'bold 40px "Microsoft YaHei", sans-serif';
    g.fillStyle = 'rgba(230,200,150,.10)';
    g.fillText('王', 64, 38);
    g.restore();

    // 卷帘门
    var sx = 636;
    g.fillStyle = '#20423f';
    g.fillRect(sx, wallY + 24, 190, 176);
    g.strokeStyle = '#12292a';
    g.lineWidth = 3;
    for (var i = 0; i < 9; i++) {
      g.beginPath();
      g.moveTo(sx, wallY + 34 + i * 19);
      g.lineTo(sx + 190, wallY + 34 + i * 19);
      g.stroke();
    }
    g.strokeStyle = '#2e5a54';
    g.lineWidth = 6;
    g.strokeRect(sx, wallY + 24, 190, 176);

    // 管道
    g.strokeStyle = '#183735';
    g.lineWidth = 12;
    g.beginPath();
    g.moveTo(300, wallY + 10);
    g.lineTo(300, wallY + 92);
    g.quadraticCurveTo(300, 112, 322, 112);
    g.lineTo(430, 112);
    g.stroke();
    g.strokeStyle = '#2a5350';
    g.lineWidth = 5;
    g.stroke();

    // 墙面海报 / 配电箱
    var posters = [{ x: 208, y: 34, w: 92, h: 120, c: 'rgba(226,214,180,.20)', t: '寻猫' },
                   { x: 470, y: 52, w: 70, h: 100, c: 'rgba(200,120,90,.22)', t: '' }];
    for (var q = 0; q < posters.length; q++) {
      var ps = posters[q];
      g.fillStyle = ps.c;
      g.fillRect(ps.x, wallY + ps.y, ps.w, ps.h);
      g.strokeStyle = 'rgba(12,30,30,.5)';
      g.lineWidth = 2;
      g.strokeRect(ps.x, wallY + ps.y, ps.w, ps.h);
      if (ps.t) {
        g.save();
        g.fillStyle = 'rgba(60,40,30,.45)';
        g.font = 'bold 20px "Microsoft YaHei", sans-serif';
        g.textAlign = 'center';
        g.fillText(ps.t, ps.x + ps.w / 2, wallY + ps.y + 28);
        g.fillStyle = 'rgba(60,40,30,.28)';
        g.fillRect(ps.x + 14, wallY + ps.y + 42, ps.w - 28, 46);
        g.restore();
      }
    }
    // 配电箱
    g.fillStyle = 'rgba(30,62,58,.9)';
    g.fillRect(882, wallY + 46, 52, 70);
    g.strokeStyle = 'rgba(10,26,26,.8)';
    g.lineWidth = 3;
    g.strokeRect(882, wallY + 46, 52, 70);

    // 垃圾桶
    for (var b = 0; b < 3; b++) {
      var bx2 = 150 + b * 330;
      g.fillStyle = '#1d4442';
      g.beginPath();
      g.roundRect ? g.roundRect(bx2, G.GY - 78, 62, 78, 8) : g.rect(bx2, G.GY - 78, 62, 78);
      g.fill();
      g.strokeStyle = '#0f2b2a';
      g.lineWidth = 4;
      g.stroke();
      g.fillStyle = '#2b5852';
      g.fillRect(bx2 - 4, G.GY - 86, 70, 12);
    }

    g.restore();
  }

  function ground(g, camX) {
    var off = -camX;
    g.save();
    g.translate(off, 0);

    // 地面
    g.fillStyle = '#10302f';
    g.fillRect(-400, G.GY, G.W + 2200, G.H - G.GY);
    // 走道亮带
    g.fillStyle = 'rgba(58,104,98,.55)';
    g.fillRect(-400, G.GY, G.W + 2200, 10);
    g.fillStyle = 'rgba(40,80,76,.5)';
    g.fillRect(-400, G.GY + 10, G.W + 2200, 26);

    // 地砖缝
    g.strokeStyle = 'rgba(10,26,26,.55)';
    g.lineWidth = 2;
    for (var i = -20; i < 120; i++) {
      var x = i * 96;
      if (x > G.W + 500 || x < -420) continue;
      g.beginPath();
      g.moveTo(x, G.GY + 36);
      g.lineTo(x - 34, G.H);
      g.stroke();
    }
    for (var r = 0; r < 4; r++) {
      var y = G.GY + 44 + r * 24;
      g.globalAlpha = 0.5 - r * 0.1;
      g.beginPath();
      g.moveTo(-400, y);
      g.lineTo(G.W + 900, y);
      g.stroke();
      g.globalAlpha = 1;
    }

    // 近地面雾
    var fg = g.createLinearGradient(0, G.GY - 26, 0, G.GY + 40);
    fg.addColorStop(0, 'rgba(70,120,112,0)');
    fg.addColorStop(0.55, 'rgba(80,130,120,.20)');
    fg.addColorStop(1, 'rgba(70,120,112,0)');
    g.fillStyle = fg;
    g.fillRect(-400, G.GY - 26, G.W + 2200, 66);

    // 水洼反光
    g.fillStyle = 'rgba(140,190,180,.10)';
    g.beginPath();
    g.ellipse(760, G.GY + 66, 90, 14, 0, 0, Math.PI * 2);
    g.fill();

    // 火腿肠（序章遗物）
    g.save();
    g.translate(430, G.GY + 26);
    g.rotate(-0.12);
    g.fillStyle = '#c2553f';
    g.beginPath();
    if (g.roundRect) g.roundRect(-22, -7, 44, 14, 7); else g.rect(-22, -7, 44, 14);
    g.fill();
    g.strokeStyle = '#7d2f22';
    g.lineWidth = 2;
    g.stroke();
    g.fillStyle = '#e8c88a';
    g.fillRect(-26, -6, 6, 12);
    g.restore();

    g.restore();
  }

  function platforms(g, camX) {
    for (var i = 0; i < PLATFORMS.length; i++) {
      var p = PLATFORMS[i];
      var x = p.x1 - camX, w = p.x2 - p.x1;
      var y = G.GY - p.h;
      if (x > G.W + 60 || x + w < -60) continue;

      if (p.kind === 'crate') {
        g.fillStyle = '#6b4a2b';
        g.fillRect(x, y, w, p.h);
        g.strokeStyle = '#2a1d12';
        g.lineWidth = 4;
        g.strokeRect(x, y, w, p.h);
        g.strokeStyle = 'rgba(30,20,12,.45)';
        g.lineWidth = 3;
        for (var c = 1; c < 3; c++) {
          g.beginPath();
          g.moveTo(x, y + (p.h / 3) * c);
          g.lineTo(x + w, y + (p.h / 3) * c);
          g.stroke();
        }
        g.beginPath();
        g.moveTo(x + 8, y + 6); g.lineTo(x + w - 8, y + p.h - 6);
        g.strokeStyle = 'rgba(30,20,12,.3)';
        g.stroke();
        // 板面（顶面就是可站立面）
        g.fillStyle = '#8a6238';
        g.fillRect(x - 4, y, w + 8, 12);
        g.strokeStyle = '#2a1d12';
        g.lineWidth = 4;
        g.strokeRect(x - 4, y, w + 8, 12);
      } else if (p.kind === 'awning') {
        // 大花布棚
        g.beginPath();
        g.moveTo(x - 6, y + 26);
        g.lineTo(x + w + 6, y + 26);
        g.lineTo(x + w + 14, y);
        g.lineTo(x - 14, y);
        g.closePath();
        g.fillStyle = '#b8352c';
        g.fill();
        g.strokeStyle = '#3a1a14';
        g.lineWidth = 4;
        g.stroke();
        g.save();
        g.beginPath();
        g.moveTo(x - 14, y); g.lineTo(x + w + 14, y);
        g.lineTo(x + w + 6, y + 26); g.lineTo(x - 6, y + 26);
        g.closePath(); g.clip();
        for (var f = 0; f < 18; f++) {
          g.fillStyle = f % 2 ? '#f0c94a' : '#3f7d4f';
          g.beginPath();
          g.arc(x - 8 + (f % 6) * ((w + 16) / 6), y + 4 + Math.floor(f / 6) * 9, 4, 0, Math.PI * 2);
          g.fill();
        }
        g.restore();
        // 支杆
        g.strokeStyle = '#2a2620';
        g.lineWidth = 5;
        g.beginPath();
        g.moveTo(x + 6, y + 16); g.lineTo(x + 6, y + 46);
        g.moveTo(x + w - 6, y + 16); g.lineTo(x + w - 6, y + 46);
        g.stroke();
      } else {
        // 空调外机
        g.fillStyle = '#8d949a';
        g.fillRect(x, y + 8, w, 54);
        g.strokeStyle = '#2b3238';
        g.lineWidth = 4;
        g.strokeRect(x, y + 8, w, 54);
        g.strokeStyle = '#5c646a';
        g.lineWidth = 3;
        for (var r = 0; r < 4; r++) {
          g.beginPath();
          g.moveTo(x + 10, y + 14 + r * 11);
          g.lineTo(x + w - 10, y + 14 + r * 11);
          g.stroke();
        }
        // 支架
        g.strokeStyle = '#2a2620';
        g.lineWidth = 5;
        g.beginPath();
        g.moveTo(x + 10, y + 54); g.lineTo(x + 10, y + 86);
        g.moveTo(x + w - 10, y + 54); g.lineTo(x + w - 10, y + 86);
        g.stroke();
        // 顶面加块板方便站
        g.fillStyle = '#a7aeb4';
        g.fillRect(x - 4, y, w + 8, 10);
        g.strokeStyle = '#2b3238';
        g.lineWidth = 3;
        g.strokeRect(x - 4, y, w + 8, 10);
      }
    }
  }

  function lamps(g, camX) {
    var off = -camX;
    g.save();
    g.translate(off, 0);
    // 暖光池
    var lx = 700, ly = G.GY - 150;
    var rg = g.createRadialGradient(lx, ly, 10, lx, ly, 300);
    rg.addColorStop(0, 'rgba(240,161,58,.20)');
    rg.addColorStop(0.5, 'rgba(240,161,58,.07)');
    rg.addColorStop(1, 'rgba(240,161,58,0)');
    g.fillStyle = rg;
    g.fillRect(lx - 320, ly - 320, 640, 640);

    // 灯柱
    g.strokeStyle = '#162f2e';
    g.lineWidth = 9;
    g.beginPath();
    g.moveTo(lx - 300, G.GY);
    g.lineTo(lx - 300, G.GY - 250);
    g.quadraticCurveTo(lx - 300, G.GY - 280, lx - 268, G.GY - 280);
    g.lineTo(lx - 120, G.GY - 280);
    g.stroke();
    // 灯罩
    g.fillStyle = '#f0a13a';
    g.beginPath();
    g.ellipse(lx - 118, G.GY - 276, 16, 9, 0, 0, Math.PI * 2);
    g.fill();
    g.globalAlpha = 0.28;
    g.beginPath();
    g.ellipse(lx - 118, G.GY - 276, 34, 20, 0, 0, Math.PI * 2);
    g.fill();
    g.globalAlpha = 1;
    g.restore();
  }

  function front(g, camX) {
    // 前景只留画面底部两角的暗剪影，避免和 HUD 打架
    g.save();
    g.fillStyle = 'rgba(6,14,14,.94)';
    g.beginPath();
    g.moveTo(-10, G.H);
    g.lineTo(-10, G.H - 44);
    g.quadraticCurveTo(46, G.H - 64, 104, G.H - 26);
    g.lineTo(126, G.H);
    g.closePath();
    g.fill();
    g.beginPath();
    g.moveTo(G.W + 10, G.H);
    g.lineTo(G.W + 10, G.H - 52);
    g.quadraticCurveTo(G.W - 40, G.H - 70, G.W - 108, G.H - 24);
    g.lineTo(G.W - 128, G.H);
    g.closePath();
    g.fill();
    g.restore();
  }

  /* 梵高《星空》式夜空：旋涡笔触 + 发光星 + 弯月。camX 用来做慢速视差。 */
  function drawStarrySky(g, camX, groundY) {
    var gy = groundY == null ? 452 : groundY;
    var grd = g.createLinearGradient(0, 0, 0, gy);
    grd.addColorStop(0, '#0b1236');
    grd.addColorStop(0.42, '#1b2a63');
    grd.addColorStop(0.78, '#2c3f77');
    grd.addColorStop(1, '#42557f');
    g.fillStyle = grd;
    g.fillRect(0, 0, G.W, gy);

    var off = -(camX || 0) * 0.10;
    g.save();
    g.translate(off, 0);

    // 大弯月
    var mx = 1080, my = 118;
    var halo = g.createRadialGradient(mx, my, 10, mx, my, 190);
    halo.addColorStop(0, 'rgba(255,232,150,.55)');
    halo.addColorStop(0.35, 'rgba(255,220,130,.18)');
    halo.addColorStop(1, 'rgba(255,220,130,0)');
    g.fillStyle = halo;
    g.fillRect(mx - 200, my - 200, 400, 400);
    g.fillStyle = '#f7e28c';
    g.beginPath(); g.arc(mx, my, 58, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#e8c96a';
    g.beginPath(); g.arc(mx + 26, my - 12, 50, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#1b2a63';
    g.beginPath(); g.arc(mx + 46, my - 18, 46, 0, Math.PI * 2); g.fill();

    // 星星（同心旋涡晕）
    var stars = [
      [130, 84, 10], [320, 150, 7], [520, 70, 12], [700, 190, 8],
      [910, 110, 9], [1240, 170, 7], [1450, 90, 11], [1680, 200, 8],
      [220, 240, 6], [640, 280, 7], [1080, 250, 6], [1520, 300, 7]
    ];
    for (var i = 0; i < stars.length; i++) {
      var sx = stars[i][0], sy = stars[i][1], sr = stars[i][2];
      for (var r = 3; r >= 1; r--) {
        g.beginPath();
        g.arc(sx, sy, sr + r * sr * 0.9, 0, Math.PI * 2);
        g.fillStyle = 'rgba(255,226,140,' + (0.10 * r / 3).toFixed(3) + ')';
        g.fill();
      }
      g.beginPath(); g.arc(sx, sy, sr * 0.72, 0, Math.PI * 2);
      g.fillStyle = '#ffe9a8'; g.fill();
      // 旋涡笔触
      g.strokeStyle = 'rgba(160,190,255,.30)';
      g.lineWidth = 3;
      for (var k = 0; k < 3; k++) {
        g.beginPath();
        g.arc(sx, sy, sr * (1.8 + k * 1.15), i * 0.7 + k * 1.2, i * 0.7 + k * 1.2 + 2.2);
        g.stroke();
      }
    }

    // 大旋涡云流
    g.lineWidth = 7;
    var swirls = [
      { x: 380, y: 150, r: 120, a0: 0.4, a1: 4.2, c: 'rgba(120,160,255,.30)' },
      { x: 380, y: 150, r: 78, a0: 1.2, a1: 5.0, c: 'rgba(240,220,160,.22)' },
      { x: 860, y: 230, r: 96, a0: 2.2, a1: 6.0, c: 'rgba(130,170,255,.26)' },
      { x: 1320, y: 140, r: 130, a0: 0.2, a1: 3.8, c: 'rgba(120,160,255,.24)' },
      { x: 1320, y: 140, r: 82, a0: 1.6, a1: 5.2, c: 'rgba(250,228,168,.18)' }
    ];
    for (var s = 0; s < swirls.length; s++) {
      var w = swirls[s];
      g.strokeStyle = w.c;
      g.beginPath(); g.arc(w.x, w.y, w.r, w.a0, w.a1); g.stroke();
      g.beginPath(); g.arc(w.x, w.y, w.r * 0.72, w.a0 + 0.5, w.a1 + 0.3); g.stroke();
    }
    g.restore();

    // 远山剪影（视差更慢）
    var hoff = -(camX || 0) * 0.22;
    g.save();
    g.translate(hoff, 0);
    g.fillStyle = '#141d46';
    g.beginPath();
    g.moveTo(-200, gy);
    g.lineTo(-200, gy - 120);
    for (var hx = -200; hx <= G.W + 420; hx += 160) {
      var hy = gy - 120 - Math.sin(hx * 0.013) * 46 - Math.cos(hx * 0.021) * 30;
      g.lineTo(hx + 80, hy);
    }
    g.lineTo(G.W + 420, gy);
    g.closePath();
    g.fill();
    g.fillStyle = 'rgba(30,44,96,.85)';
    g.beginPath();
    g.moveTo(-200, gy);
    g.lineTo(-200, gy - 64);
    for (var hx2 = -200; hx2 <= G.W + 420; hx2 += 120) {
      var hy2 = gy - 64 - Math.sin(hx2 * 0.017 + 2) * 26;
      g.lineTo(hx2 + 60, hy2);
    }
    g.lineTo(G.W + 420, gy);
    g.closePath();
    g.fill();
    g.restore();
  }

  function draw(g, camX, tint, scene) {
    if (scene === 'wild') {
      drawStarrySky(g, camX, G.GY);
      // 旷野地面：地面线贴住脚下（G.GY），角色不悬空
      var gg = g.createLinearGradient(0, G.GY - 4, 0, G.H);
      gg.addColorStop(0, '#2a3a26');
      gg.addColorStop(0.18, '#1d2b1c');
      gg.addColorStop(1, '#0d1410');
      g.fillStyle = gg;
      g.fillRect(0, G.GY - 4, G.W, G.H - G.GY + 4);
      // 草梗（从地面向上长，不飘在脚下）
      g.strokeStyle = 'rgba(120,170,90,.5)';
      g.lineWidth = 2;
      for (var t = 0; t < 46; t++) {
        var gx = ((t * 149 + 40) % (G.W + 120)) - 60 - (camX * 0.9 % 120);
        var gh = 10 + (t * 37 % 16);
        g.beginPath();
        g.moveTo(gx, G.GY + 2);
        g.quadraticCurveTo(gx + 4, G.GY + 2 - gh * 0.6, gx + (t % 2 ? 8 : -8), G.GY + 2 - gh);
        g.stroke();
      }
      platforms(g, camX);
    } else {
      sky(g);
      farBuildings(g, camX);
      midWall(g, camX);
      ground(g, camX);
      platforms(g, camX);
      lamps(g, camX);
      front(g, camX);
    }
    // 关卡色调（占位手段：同一套后巷，用色温区分不同场地）
    if (tint) {
      g.save();
      g.fillStyle = tint;
      g.fillRect(0, 0, G.W, G.H);
      g.restore();
    }
  }

  return { draw: draw, drawStarrySky: drawStarrySky };
})();
