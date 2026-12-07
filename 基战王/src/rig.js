/* 基战王 · 角色骨架：程序化矢量猫（仿《基米斗》扁平+粗描边风格） */
'use strict';

var CatRig = (function () {

  var OUT = 6; // 描边粗细

  function limb(g, x0, y0, x1, y1, w, fill, outline, bend, pawCol) {
    var mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
    var dx = x1 - x0, dy = y1 - y0;
    var len = Math.sqrt(dx * dx + dy * dy) || 1;
    var nx = -dy / len, ny = dx / len;
    var cx = mx + nx * bend, cy = my + ny * bend;

    g.beginPath();
    g.moveTo(x0, y0);
    g.quadraticCurveTo(cx, cy, x1, y1);
    g.lineCap = 'round';
    g.lineJoin = 'round';
    g.lineWidth = w + OUT;
    g.strokeStyle = outline;
    g.stroke();
    g.lineWidth = w;
    g.strokeStyle = fill;
    g.stroke();

    // 爪
    g.beginPath();
    g.arc(x1, y1, w * 0.58, 0, Math.PI * 2);
    g.fillStyle = pawCol || fill;
    g.fill();
    g.lineWidth = OUT * 0.85;
    g.strokeStyle = outline;
    g.stroke();
  }

  function tri(g, x1, y1, x2, y2, x3, y3, fill, outline, ow) {
    g.beginPath();
    g.moveTo(x1, y1); g.lineTo(x2, y2); g.lineTo(x3, y3);
    g.closePath();
    if (fill) { g.fillStyle = fill; g.fill(); }
    if (outline) { g.lineWidth = ow || OUT; g.lineJoin = 'round'; g.strokeStyle = outline; g.stroke(); }
  }

  /* ---------- 姿势 ---------- */
  function buildPose(o) {
    var t = o.t || 0;
    var ph = o.phase || 0;
    var p = {
      bob: 0, lean: 0, crouch: 0, rot: 0,
      hb: 0, hn: 0, fb: 0, fn: 0,
      armX: 0, armY: 0,
      head: 0, tail: 0, earBack: 0, mouth: 0, eyeOpen: 1
    };

    switch (o.state) {
      case 'idle':
        p.bob = Math.sin(t * 2.6) * 2.2;
        p.tail = Math.sin(t * 1.9) * 0.3;
        p.head = Math.sin(t * 2.6 + 0.6) * 0.03;
        break;

      case 'walk':
        var w = t * 11;
        p.bob = Math.abs(Math.cos(w)) * 2.4;
        p.hb = Math.sin(w) * 24;
        p.hn = Math.sin(w + Math.PI) * 20;
        p.fb = Math.sin(w + Math.PI) * 22;
        p.fn = Math.sin(w) * 20;
        p.tail = Math.sin(t * 3.4) * 0.38;
        p.lean = 0.04;
        break;

      case 'jump':
        p.crouch = -4;
        p.hb = 18; p.hn = 24; p.fb = -16; p.fn = -20;
        p.tail = -0.4;
        p.lean = -0.05;
        break;

      case 'fall':
        p.hb = -12; p.hn = -18; p.fb = 12; p.fn = 16;
        p.tail = 0.35;
        break;

      case 'attack':
        var a = Math.sin(Math.min(1, ph * 1.5) * Math.PI);
        p.armX = 4 + 56 * a;
        p.armY = -47 * a;
        p.lean = 0.10 * a;
        p.bob = -2 * a;
        p.head = 0.05 * a;
        p.mouth = a;
        p.tail = 0.5 * a;
        p.hb = a * 10; p.hn = a * 14;
        break;

      case 'up':
        var uu = Math.sin(Math.min(1, ph * 1.5) * Math.PI);
        p.armX = 10 + 6 * uu;
        p.armY = -96 * uu;
        p.lean = -0.06 * uu;
        p.head = -0.10 * uu;
        p.mouth = 0.7 * uu;
        p.tail = 0.3 * uu;
        p.bob = -4 * uu;
        p.hb = 8 * uu; p.hn = 10 * uu;
        break;

      case 'dash':
        p.lean = 0.24;
        p.bob = -3;
        p.hb = -26; p.hn = -30;
        p.fb = 26; p.fn = 30;
        p.tail = -0.85;
        p.head = 0.08;
        p.earBack = 1;
        p.eyeOpen = 0.85;
        break;

      case 'ranged':
        var rr = Math.sin(Math.min(1, ph * 2.2) * Math.PI);
        p.mouth = 1;
        p.lean = 0.08 * rr;
        p.head = 0.06 * rr;
        p.bob = -rr * 2;
        p.tail = -0.3 * rr;
        p.armX = 4; p.armY = -10;
        break;

      case 'heavy':
        var h = Math.sin(Math.min(1, ph * 1.3) * Math.PI);
        p.rot = -0.08 - 0.16 * h;
        p.crouch = 6 * h;
        p.armX = 22 * h; p.armY = -30 * h;
        p.hb = -22 * h; p.hn = -28 * h;
        p.fb = 24 * h; p.fn = 28 * h;
        p.head = -0.10 * h;
        p.tail = -0.6 * h;
        p.eyeOpen = 0.65;
        break;

      case 'block':
        p.crouch = 9;
        p.lean = -0.12;
        p.armX = 8; p.armY = -57;
        p.head = -0.06;
        p.earBack = 1;
        p.eyeOpen = 0.5;
        p.tail = -0.2;
        break;

      case 'hurt':
        p.lean = -0.16;
        p.head = -0.18;
        p.earBack = 1;
        p.eyeOpen = 0.15;
        p.mouth = 1;
        p.bob = -2;
        p.hb = -8; p.hn = -10;
        p.tail = -0.7;
        break;

      case 'down':
        p.rot = -1.30;
        p.crouch = -8;
        p.eyeOpen = 0;
        p.mouth = 0.6;
        p.tail = -0.3;
        break;

      case 'win':
        p.bob = -3 + Math.sin(t * 4) * 3;
        p.head = -0.1;
        p.mouth = 0.7;
        p.tail = Math.sin(t * 6) * 0.5;
        p.armX = 12; p.armY = -61;
        p.eyeOpen = 0.75;
        break;

      case 'special':
        p.bob = Math.sin(t * 40) * 2;
        p.armX = 68; p.armY = -56;
        p.lean = 0.14;
        p.mouth = 1;
        p.tail = 0.8;
        break;

      case 'hiss':
        p.crouch = 6;
        p.head = 0.1;
        p.mouth = 1;
        p.earBack = 1;
        p.lean = 0.05;
        p.tail = 0.6;
        p.bob = -1;
        break;
    }

    // 眨眼
    if (Math.sin(t * 1.7) > 0.996) p.eyeOpen *= 0.08;
    return p;
  }

  /* ---------- 主绘制 ---------- */
  function draw(g, look, o) {
    var s = o.scale || 1;
    var sx = (o.squashX || 1);
    var sy = (o.squashY || 1);
    var p = buildPose(o);

    g.save();
    g.globalAlpha = (o.alpha == null ? 1 : o.alpha);

    // 影子
    g.save();
    g.translate(o.x, o.y);
    g.fillStyle = 'rgba(8,16,16,.34)';
    g.beginPath();
    g.ellipse(0, 0, 42 * s * (o.shadowScale || 1), 7.5 * s, 0, 0, Math.PI * 2);
    g.fill();
    g.restore();

    g.translate(o.x, o.y);
    g.scale(o.dir * s * sx, s * sy);
    if (p.rot) {
      g.translate(0, -10);
      g.rotate(p.rot);
      g.translate(0, 10);
    }

    var bob = p.bob - p.crouch;
    var outline = look.outline;

    // ---- 尾巴 ----
    g.beginPath();
    g.moveTo(-36, -58 + bob);
    var tw = p.tail;
    g.bezierCurveTo(
      -70, -57 + bob + tw * 10,
      -92, -86 + bob + tw * 20,
      -74 - tw * 16, -118 + bob + tw * 26
    );
    g.lineCap = 'round';
    g.lineJoin = 'round';
    g.lineWidth = 13;
    g.strokeStyle = outline;
    g.stroke();
    g.lineWidth = 9;
    g.strokeStyle = look.fur;
    g.stroke();
    // 尾巴尖
    g.beginPath();
    g.arc(-74 - tw * 16, -118 + bob + tw * 26, 5.5, 0, Math.PI * 2);
    g.fillStyle = look.tailTip || look.furDark;
    g.fill();
    g.lineWidth = OUT * 0.8;
    g.strokeStyle = outline;
    g.stroke();

    // ---- 后腿（远）----
    limb(g, -16, -56 + bob, -34 + p.hb, -5, 14, look.furDark, outline, 9, look.pawDark || look.furDark);
    // ---- 前腿（远）----
    limb(g, 30, -58 + bob, 44 + p.fb, -5, 13, look.furDark, outline, 7, look.pawDark || look.furDark);

    // ---- 身体 ----
    g.save();
    g.rotate(p.lean);
    g.beginPath();
    g.ellipse(0, -66 + bob, 45, 35, -0.04, 0, Math.PI * 2);
    g.fillStyle = look.fur;
    g.fill();
    g.lineWidth = OUT;
    g.strokeStyle = outline;
    g.stroke();

    // 背部花纹（clip 在身体里）
    if (look.patch) {
      g.save();
      g.beginPath();
      g.ellipse(0, -66 + bob, 45, 35, -0.04, 0, Math.PI * 2);
      g.clip();
      g.beginPath();
      g.ellipse(-10, -86 + bob, 25, 14, 0.22, 0, Math.PI * 2);
      g.fillStyle = look.patch;
      g.fill();
      g.restore();
    }
    // 肚皮
    if (look.belly) {
      g.beginPath();
      g.ellipse(12, -48 + bob, 26, 15, -0.05, 0, Math.PI * 2);
      g.fillStyle = look.belly;
      g.fill();
    }
    g.restore();

    // ---- 脖子 ----
    g.beginPath();
    g.ellipse(28, -92 + bob, 16, 17, -0.2, 0, Math.PI * 2);
    g.fillStyle = look.fur;
    g.fill();
    g.lineWidth = OUT * 0.7;
    g.strokeStyle = outline;
    g.lineWidth = 0;
    g.stroke();

    // ---- 红绳 ----
    if (look.ribbon) {
      g.beginPath();
      g.moveTo(20, -86 + bob);
      g.quadraticCurveTo(34, -80 + bob, 36, -70 + bob);
      g.lineWidth = 9;
      g.lineCap = 'round';
      g.strokeStyle = outline;
      g.stroke();
      g.lineWidth = 6;
      g.strokeStyle = look.ribbon;
      g.stroke();
    }

    // ---- 头 ----
    g.save();
    g.translate(40, -108 + bob);
    g.rotate(p.head + p.lean * 0.5);

    var eb = -p.earBack * 9;
    // 耳后
    tri(g, -18, -13, -27 + eb, -47, 1, -26, look.fur, outline, OUT);
    // 耳前
    tri(g, 8, -22, 21 + eb, -51, 27, -15, look.fur, outline, OUT);
    // 耳内
    tri(g, 12, -22, 20 + eb, -43, 24, -19, look.inner, null, 0);

    // 头
    g.beginPath();
    g.ellipse(0, 0, 28, 26, 0, 0, Math.PI * 2);
    g.fillStyle = look.fur;
    g.fill();
    g.lineWidth = OUT;
    g.strokeStyle = outline;
    g.stroke();

    // 口鼻
    g.beginPath();
    g.ellipse(15, 9, 13, 9, 0.06, 0, Math.PI * 2);
    g.fillStyle = look.muzzle || look.belly || look.fur;
    g.fill();

    // 嘴
    if (p.mouth > 0.15) {
      g.beginPath();
      g.ellipse(17, 14, 5.5, 2.5 + 4.5 * p.mouth, 0, 0, Math.PI * 2);
      g.fillStyle = look.mouth || '#7a3030';
      g.fill();
      g.lineWidth = 2;
      g.strokeStyle = outline;
      g.stroke();
    } else {
      g.beginPath();
      g.moveTo(21, 12);
      g.quadraticCurveTo(26, 15, 24, 18);
      g.lineWidth = 2.4;
      g.lineCap = 'round';
      g.strokeStyle = outline;
      g.stroke();
    }

    // 鼻
    g.beginPath();
    g.moveTo(25, 3); g.lineTo(31, 6); g.lineTo(25, 8.5);
    g.closePath();
    g.fillStyle = look.nose || '#c96f6f';
    g.fill();

    // 眼
    var eo = p.eyeOpen;
    if (eo < 0.2) {
      g.beginPath();
      g.moveTo(-4, -9); g.lineTo(8, -7);
      g.lineWidth = 3; g.lineCap = 'round';
      g.strokeStyle = outline; g.stroke();
    } else {
      g.beginPath();
      g.ellipse(2, -7, 6.6, 7.6 * eo, 0, 0, Math.PI * 2);
      g.fillStyle = look.eye;
      g.fill();
      g.lineWidth = 2.6;
      g.strokeStyle = outline;
      g.stroke();
      g.beginPath();
      if (look.slit) {
        g.ellipse(3, -7, 2, 6.4 * eo, 0, 0, Math.PI * 2);
      } else {
        g.ellipse(3.4, -7, 3, 4.2 * eo, 0, 0, Math.PI * 2);
      }
      g.fillStyle = '#11131a';
      g.fill();
      g.beginPath();
      g.arc(0.4, -10, 1.9, 0, Math.PI * 2);
      g.fillStyle = 'rgba(255,255,255,.92)';
      g.fill();
    }

    // 胡须
    g.strokeStyle = 'rgba(40,36,30,.5)';
    g.lineWidth = 1.3;
    for (var i = 0; i < 3; i++) {
      g.beginPath();
      g.moveTo(24, 4 + i * 4);
      g.lineTo(44, -1 + i * 6.5);
      g.stroke();
    }

    // 怒眉
    if (p.earBack > 0.5 || o.state === 'attack' || o.state === 'heavy') {
      g.beginPath();
      g.moveTo(-6, -17); g.lineTo(8, -13);
      g.lineWidth = 3.2; g.lineCap = 'round';
      g.strokeStyle = outline;
      g.stroke();
    }
    g.restore();

    // ---- 前腿（近，当手用）----
    var ax0 = 34, ay0 = -60 + bob;
    limb(g, ax0, ay0, ax0 + 14 + p.armX + p.fn * 0.45, -6 + p.armY * 1.15, 15, look.fur, outline, 6, look.paw || look.fur);

    // ---- 后腿（近）----
    limb(g, -6, -56 + bob, -26 + p.hn, -5, 15, look.fur, outline, 9, look.paw || look.fur);

    g.restore();
  }

  return { draw: draw, buildPose: buildPose };
})();

/* ---------- 角色外观表 ---------- */
var LOOKS = {
  // 主角：奶牛猫（白底黑斑）
  jimi: {
    fur: '#f8f5ed', furDark: '#d6d0c2', belly: '#fffdf6', muzzle: '#fffdf6',
    patch: '#35322e', outline: '#1d1a18', eye: '#c9c05a', inner: '#d98d8d',
    nose: '#e8a3a3', mouth: '#6b2c36', ribbon: '#c0392b', tailTip: '#232120',
    paw: '#fffdf6', pawDark: '#cfc9bb',
    c: {
      fur: '#f8f5ed', furMid: '#e4dfd1', furShade: '#d2ccbc',
      patch: '#33302c', patchDark: '#211f1d',
      outline: '#1d1a18',
      iris1: '#d8cf6a', iris2: '#a2953a',
      nose: '#e8a3a3', noseDark: '#c97e80',
      mouthIn: '#63262f', tongue: '#d9798a', innerEar: '#e7a9a4'
    }
  },
  // 1 耄耋老师：橘猫
  maodie: {
    fur: '#efb463', furDark: '#d18d3c', belly: '#fae3bd', muzzle: '#fae3bd',
    patch: '#c97a28', outline: '#3a2a18', eye: '#c9b23a', inner: '#d98d8d',
    nose: '#e0918f', mouth: '#7d3a3a', tailTip: '#a95f1d', ribbon: null,
    paw: '#f7d9a8', pawDark: '#c98d3f', slit: true,
    squint: true, mark: '?',
    c: {
      fur: '#f2ba6c', furMid: '#e3a354', furShade: '#cf8c3c',
      patch: '#c9772a', patchDark: '#a95f1d',
      outline: '#3a2a18',
      iris1: '#e8da8c', iris2: '#b39c37',
      nose: '#e0918f', noseDark: '#c07576',
      mouthIn: '#5f2420', tongue: '#d9798a', innerEar: '#e0a09a'
    }
  },
  // 2 叮咚鸡（占位：白鸡）
  dingdongji: {
    fur: '#f7f3e8', furDark: '#ddd7c6', belly: '#fffdf6', muzzle: '#fffdf6',
    patch: null, outline: '#2e2a24', eye: '#1c1c22', inner: '#e0a09a',
    nose: '#e8a3a3', mouth: '#7d3a3a', tailTip: '#e6e0d0', ribbon: '#c8402f',
    paw: '#fffdf6', pawDark: '#ddd7c6'
  },
  // 3 溺捞鼠（占位：黑白鼠）
  nilao: {
    fur: '#2b2b31', furDark: '#191920', belly: '#e9e6dd', muzzle: '#e9e6dd',
    patch: '#e9e6dd', outline: '#121216', eye: '#e8e4d8', inner: '#8a6b6b',
    nose: '#c9736f', mouth: '#5f2424', tailTip: '#e9e6dd', ribbon: null,
    paw: '#e9e6dd', pawDark: '#b9b6ac', slit: false
  },
  // 4 大狗嚼（占位：中华田园犬）
  dagoujiao: {
    fur: '#dcb56b', furDark: '#bb9247', belly: '#f4e4bf', muzzle: '#f4e4bf',
    patch: null, outline: '#3a2c1a', eye: '#3a2a18', inner: '#c98d84',
    nose: '#c9736f', mouth: '#6b2c2c', tailTip: '#bb9247', ribbon: null,
    paw: '#f0d9a8', pawDark: '#c9a35c'
  },
  // 10 讲解石（占位：蜂窝岩石音箱）
  jiangjieshi: {
    fur: '#666b76', furDark: '#3d424d', belly: '#7d828c', muzzle: '#7d828c',
    patch: '#252932', outline: '#171a21', eye: '#c59aff', inner: '#6e4aa5',
    nose: '#8e68c9', mouth: '#2a2038', tailTip: '#4d5360', ribbon: null,
    paw: '#555b66', pawDark: '#343943'
  },
  // 5 大运（占位：红色重卡）
  dayun: {
    fur: '#b6302a', furDark: '#8d221e', belly: '#d9534a', muzzle: '#d9534a',
    patch: '#7d1c18', outline: '#2a1210', eye: '#f2c14a', inner: '#8a4a44',
    nose: '#c9736f', mouth: '#5f1b18', tailTip: '#7d1c18', ribbon: null,
    paw: '#a82a24', pawDark: '#7d1c18'
  }
};
