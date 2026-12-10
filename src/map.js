/* 基战王 · 沈阳大街（选关大地图）
   线性解锁：通关第 N 关才开第 N+1 关；已通关的可以重打，但不放剧情。
*/
'use strict';

/* ---------- 通关进度（localStorage） ----------
   0-3 沈阳大街四关 · 4 大运 · 5-9 旷野五关 */
var Progress = {
  KEY: 'jzw_progress_v1',
  cleared: [false, false, false, false, false, false, false, false, false, false],
  perfect: 0,
  perfectStages: [false, false, false, false, false, false, false, false, false, false],
  skins: { jiniang: false, maodie_chan: false },
  smashWins: { chars: {}, maps: {} },   // 大乱斗：赢过的角色 / 地图
  titleSkin: false,                     // 终极奖励：标题界面换背景
  load: function () {
    try {
      var raw = window.localStorage.getItem(this.KEY);
      if (raw) {
        var data = JSON.parse(raw);
        if (Object.prototype.toString.call(data) === '[object Array]') {
          // 旧存档只有 cleared 数组，保住老进度
          for (var i = 0; i < this.cleared.length; i++) this.cleared[i] = !!data[i];
        } else {
          var arr = data.cleared || [];
          for (var j = 0; j < this.cleared.length; j++) this.cleared[j] = !!arr[j];
          this.perfect = Math.max(0, data.perfect | 0);
          var ps = data.perfectStages || [];
          for (var k = 0; k < this.perfectStages.length; k++) this.perfectStages[k] = !!ps[k];
          this.skins.jiniang = !!(data.skins && data.skins.jiniang);
          this.skins.maodie_chan = !!(data.skins && data.skins.maodie_chan);
          this.titleSkin = !!data.titleSkin;
          var sw = data.smashWins || {};
          this.smashWins.chars = sw.chars || {};
          this.smashWins.maps = sw.maps || {};
        }
      }
    } catch (e) {}
  },
  save: function () {
    try {
      window.localStorage.setItem(this.KEY, JSON.stringify({
        cleared: this.cleared,
        perfect: this.perfect,
        perfectStages: this.perfectStages,
        skins: this.skins,
        smashWins: this.smashWins,
        titleSkin: this.titleSkin
      }));
    } catch (e) {}
  },
  mark: function (i) {
    this.cleared[i] = true;
    this.save();
  },
  markPerfect: function (i) {
    this.perfect++;
    if (i != null && i >= 0 && i < this.perfectStages.length) this.perfectStages[i] = true;
    this.save();
  },
  allPerfect: function () {
    // 必输的剧本战（如弗利撒第一战）不参与判定
    var list = (typeof STAGES !== 'undefined' && STAGES) ? STAGES : null;
    var total = 0;
    for (var i = 0; i < this.perfectStages.length; i++) {
      if (list && list[i] && list[i].noPerfect) continue;
      total++;
      if (!this.perfectStages[i]) return false;
    }
    return total > 0;
  },
  perfectTotal: function () {
    var list = (typeof STAGES !== 'undefined' && STAGES) ? STAGES : null;
    var total = 0;
    for (var i = 0; i < this.perfectStages.length; i++) {
      if (list && list[i] && list[i].noPerfect) continue;
      total++;
    }
    return total;
  },

  /* ---- 大乱斗全清：每张地图 + 每个可选角色都赢过 ---- */
  markSmashWin: function (mapIdx, charKey) {
    if (mapIdx != null) this.smashWins.maps[mapIdx] = true;
    if (charKey) this.smashWins.chars[charKey] = true;
    this.save();
  },
  allSmashCleared: function () {
    var maps = (typeof Smash !== 'undefined' && Smash.MAPS) ? Smash.MAPS : [];
    var roster = (typeof MULTI_ROSTER !== 'undefined' && MULTI_ROSTER) ? MULTI_ROSTER : [];
    if (!maps.length || !roster.length) return false;
    for (var i = 0; i < maps.length; i++) if (!this.smashWins.maps[i]) return false;
    for (var j = 0; j < roster.length; j++) if (!this.smashWins.chars[roster[j].key]) return false;
    return true;
  },
  smashProgress: function () {
    var maps = (typeof Smash !== 'undefined' && Smash.MAPS) ? Smash.MAPS : [];
    var roster = (typeof MULTI_ROSTER !== 'undefined' && MULTI_ROSTER) ? MULTI_ROSTER : [];
    var m = 0, c = 0;
    for (var i = 0; i < maps.length; i++) if (this.smashWins.maps[i]) m++;
    for (var j = 0; j < roster.length; j++) if (this.smashWins.chars[roster[j].key]) c++;
    return { mapDone: m, mapTotal: maps.length, charDone: c, charTotal: roster.length };
  },
  // 终极奖励：全关卡 Perfect + 大乱斗全地图全角色各赢一场
  checkTitleSkin: function () {
    if (this.titleSkin) return false;
    if (!this.allPerfect() || !this.allSmashCleared()) return false;
    this.titleSkin = true;
    this.save();
    return true;
  },

  unlocked: function (i) { return i === 0 || this.cleared[i - 1]; },
  all: function () {
    for (var i = 0; i < this.cleared.length; i++) if (!this.cleared[i]) return false;
    return true;
  },
  reset: function () {
    this.cleared = [false, false, false, false, false, false, false, false, false, false];
    this.perfect = 0;
    this.perfectStages = [false, false, false, false, false, false, false, false, false, false];
    this.skins = { jiniang: false, maodie_chan: false };
    this.smashWins = { chars: {}, maps: {} };
    this.titleSkin = false;
    this.save();
  }
};

/* ---------- 大街 / 旷野（两张选关大地图） ---------- */
var WorldMap = (function () {

  var W = 1760;                       // 街长（含决斗场 + 旷野入口）
  var NODE_X = [200, 520, 840, 1160];
  var ARENA_X = 1430;                 // 决斗场入口
  var GATE_X = 1668;                  // 旷野入口（打完大运后开启）
  var SPOTS = NODE_X.concat([ARENA_X]);   // 0-3 关卡招牌，4 决斗场
  var GROUND = 446;                   // 人行道
  var WALK_Y = 462;

  // 旷野（第二张图）：梵高星空下的荒原
  var WW = 1900;
  var WILD_X = [240, 580, 920, 1260, 1640]; // 对应 STAGES[5..9]
  var WILD_GATE_X = 96;                   // 返回大街的路口
  var WILD_GALLERY_X = 1450;              // 画廊入口（星空）
  var REFIGHT_STREET_X = 50;              // 通关后「再战」石碑（大街最左）
  var REFIGHT_WILD_X = 1812;              // 通关后「再战」石碑（旷野最右）
  var WILD_GROUND = 452;
  var WILD_WALK = 468;

  var area = 'street';                // 'street' | 'wild'
  var me = { x: NODE_X[0] - 96, dir: 1, t: 0, speed: 210 };
  var camX = 0;
  var sel = 0;
  var toast = null;
  var refightArmed = 0;

  function mapW() { return area === 'street' ? W : WW; }
  function mapGround() { return area === 'street' ? GROUND : WILD_GROUND; }
  function mapWalkY() { return area === 'street' ? WALK_Y : WILD_WALK; }
  function refightX() { return area === 'street' ? REFIGHT_STREET_X : REFIGHT_WILD_X; }
  function refightVisible() { return Progress.all(); }
  function spots() {
    var base = area === 'street' ? SPOTS : WILD_X;
    return refightVisible() ? base.concat([refightX()]) : base;
  }
  function stageIdxOf(i) { return area === 'street' ? i : i + 5; }

  function debugWarp(x) { me.x = x; camX = Math.max(0, x - 460); }
  function debugWild(x) {
    area = 'wild';
    me.x = x || WILD_X[0];
    camX = clamp(me.x - 460, 0, WW - G.W);
    sel = 0;
  }

  function reset() {
    VO.stopAll(); SFX.stopAll();   // 离开关卡回大地图：截断长配音/音效
    Progress.load();
    if (typeof refreshMultiRoster === 'function') refreshMultiRoster();
    var list = (area === 'street') ? NODE_X : WILD_X;
    var first = 0;
    for (var i = 0; i < list.length; i++) {
      if (!Progress.cleared[stageIdxOf(i)]) { first = i; break; }
    }
    me.x = clamp(list[first], 70, mapW() - 70);
    me.dir = 1;
    sel = first;
    camX = clamp(me.x - 460, 0, mapW() - G.W);
    toast = null;
  }

  function setArea(a) { area = a; }
  function warp(x) { me.x = clamp(x, 70, mapW() - 70); camX = clamp(me.x - 460, 0, mapW() - G.W); }
  function warpArena() {
    area = 'street';
    me.x = ARENA_X;
    me.dir = 1;
    sel = SPOTS.length - 1;
    camX = clamp(me.x - 460, 0, W - G.W);
    toast = { text: '决斗场 · 多人对战', t: 2.2 };
  }
  /* 大运篇落幕：直接落位大街最右端（旷野路口旁），继续往右走就进下一个地图 */
  function arriveGate() {
    area = 'street';
    me.x = GATE_X - 56;
    me.dir = 1;
    sel = 4;
    camX = clamp(me.x - 460, 0, W - G.W);
    toast = { text: '往右走，就是旷野了', t: 2.2 };
  }

  /* ---------- 背景 ---------- */
  function sky(g, cx) {
    var grd = g.createLinearGradient(0, 0, 0, GROUND);
    grd.addColorStop(0, '#0b1624');
    grd.addColorStop(0.45, '#1b2f45');
    grd.addColorStop(0.78, '#3b4453');
    grd.addColorStop(1, '#6b5546');
    g.fillStyle = grd;
    g.fillRect(0, 0, G.W, GROUND);

    // 彩电塔剪影
    var tx = 760 - cx * 0.12;
    if (tx > -120 && tx < G.W + 120) {
      g.fillStyle = 'rgba(18,28,40,.9)';
      g.fillRect(tx - 6, 120, 12, 210);
      g.beginPath();
      g.moveTo(tx - 26, 168);
      g.lineTo(tx + 26, 168);
      g.lineTo(tx + 9, 128);
      g.lineTo(tx - 9, 128);
      g.closePath();
      g.fill();
      g.beginPath();
      g.ellipse(tx, 128, 30, 14, 0, 0, Math.PI * 2);
      g.fill();
      g.fillRect(tx - 1.5, 78, 3, 52);
    }

    // 烟囱 + 烟
    var sx = 200 - cx * 0.12;
    g.fillStyle = 'rgba(16,26,38,.92)';
    g.fillRect(sx, 200, 26, 190);
    g.fillRect(sx - 4, 194, 34, 10);
    g.save();
    g.globalAlpha = 0.10;
    g.fillStyle = '#cfd8dd';
    for (var i = 0; i < 4; i++) {
      g.beginPath();
      g.arc(sx + 13 + i * 14, 176 - i * 22, 16 + i * 8, 0, Math.PI * 2);
      g.fill();
    }
    g.restore();
  }

  function buildings(g, cx) {
    var off = -cx * 0.55;
    g.save();
    g.translate(off, 0);

    var blocks = [
      { x: -60, w: 300, h: 250, c: '#7a4436' },
      { x: 262, w: 250, h: 286, c: '#834a39' },
      { x: 534, w: 320, h: 236, c: '#6f3d31' },
      { x: 876, w: 280, h: 268, c: '#7d4737' },
      { x: 1178, w: 300, h: 244, c: '#744235' },
      { x: 1500, w: 280, h: 260, c: '#7a4436' }
    ];
    for (var i = 0; i < blocks.length; i++) {
      var b = blocks[i];
      var top = GROUND - b.h - 40;
      // 楼体
      g.fillStyle = b.c;
      g.fillRect(b.x, top, b.w, b.h + 40);
      // 砖缝
      g.strokeStyle = 'rgba(40,20,16,.28)';
      g.lineWidth = 2;
      for (var r = 0; r < b.h / 16; r++) {
        g.beginPath();
        g.moveTo(b.x, top + r * 16);
        g.lineTo(b.x + b.w, top + r * 16);
        g.stroke();
      }
      // 窗
      for (var wy = 0; wy < Math.floor(b.h / 54); wy++) {
        for (var wx = 0; wx < Math.floor(b.w / 62); wx++) {
          var lx = b.x + 18 + wx * 62;
          var ly = top + 20 + wy * 54;
          var lit = hash(i * 31 + wy * 7 + wx) > 0.45;
          g.fillStyle = lit ? '#f2c46a' : '#2a2b2f';
          g.fillRect(lx, ly, 34, 26);
          if (lit) {
            g.fillStyle = 'rgba(242,196,106,.18)';
            g.fillRect(lx - 4, ly - 4, 42, 34);
          }
          g.strokeStyle = 'rgba(20,12,10,.5)';
          g.lineWidth = 2;
          g.strokeRect(lx, ly, 34, 26);
          // 封窗的十字框
          g.beginPath();
          g.moveTo(lx + 17, ly); g.lineTo(lx + 17, ly + 26);
          g.stroke();
        }
      }
      // 楼顶女儿墙
      g.fillStyle = 'rgba(30,16,14,.5)';
      g.fillRect(b.x, top - 8, b.w, 10);
    }
    g.restore();
  }

  function shops(g, cx) {
    var off = -cx;
    g.save();
    g.translate(off, 0);

    // 一排店招（东北味）
    var signs = [
      { x: 96, y: GROUND - 282, w: 168, h: 48, bg: '#b8352c', fg: '#ffe9a8', t: '老四季抻面' },
      { x: 372, y: GROUND - 276, w: 138, h: 44, bg: '#1f6b52', fg: '#f2f6e8', t: '洗  浴' },
      { x: 648, y: GROUND - 286, w: 170, h: 50, bg: '#c9a227', fg: '#3a2410', t: '铁 锅 炖' },
      { x: 928, y: GROUND - 278, w: 150, h: 46, bg: '#2b3a6b', fg: '#ffe9a8', t: '鸡  架' },
      { x: 1204, y: GROUND - 284, w: 160, h: 48, bg: '#8c2f26', fg: '#ffe9a8', t: '烧  烤' }
    ];
    for (var i = 0; i < signs.length; i++) {
      var s = signs[i];
      // 灯箱底
      g.fillStyle = 'rgba(0,0,0,.35)';
      if (g.roundRect) { g.beginPath(); g.roundRect(s.x + 4, s.y + 5, s.w, s.h, 6); g.fill(); }
      if (g.roundRect) { g.beginPath(); g.roundRect(s.x, s.y, s.w, s.h, 6); }
      else g.rect(s.x, s.y, s.w, s.h);
      g.fillStyle = s.bg;
      g.fill();
      g.strokeStyle = 'rgba(20,12,10,.75)';
      g.lineWidth = 3;
      g.stroke();
      // 光晕
      g.save();
      g.globalAlpha = 0.16;
      g.fillStyle = s.fg;
      if (g.roundRect) { g.beginPath(); g.roundRect(s.x - 8, s.y - 8, s.w + 16, s.h + 16, 10); g.fill(); }
      g.restore();
      g.font = 'bold ' + Math.round(s.h * 0.52) + 'px "Microsoft YaHei", sans-serif';
      g.textAlign = 'center';
      g.fillStyle = s.fg;
      g.fillText(s.t, s.x + s.w / 2, s.y + s.h * 0.7);
    }

    // 大花布遮阳棚
    var awn = [{ x: 300, y: GROUND - 150, w: 150 }, { x: 1100, y: GROUND - 156, w: 160 }];
    for (var a = 0; a < awn.length; a++) {
      var A = awn[a];
      g.save();
      g.beginPath();
      g.moveTo(A.x, A.y);
      g.lineTo(A.x + A.w, A.y);
      g.lineTo(A.x + A.w - 10, A.y + 44);
      g.lineTo(A.x + 10, A.y + 44);
      g.closePath();
      g.fillStyle = '#c0392b';
      g.fill();
      g.strokeStyle = 'rgba(24,12,10,.7)';
      g.lineWidth = 3;
      g.stroke();
      // 花
      g.save();
      g.beginPath();
      g.moveTo(A.x, A.y);
      g.lineTo(A.x + A.w, A.y);
      g.lineTo(A.x + A.w - 10, A.y + 44);
      g.lineTo(A.x + 10, A.y + 44);
      g.closePath();
      g.clip();
      for (var f = 0; f < 14; f++) {
        var fx = A.x + 10 + (f % 5) * (A.w / 5.2);
        var fy = A.y + 10 + Math.floor(f / 5) * 14;
        g.fillStyle = f % 2 ? '#f0c94a' : '#3f7d4f';
        g.beginPath();
        g.arc(fx, fy, 5, 0, Math.PI * 2);
        g.fill();
      }
      g.restore();
      g.restore();
    }

    // 电线杆 + 电线
    var poles = [180, 620, 1060, 1480];
    for (var p = 0; p < poles.length; p++) {
      g.fillStyle = '#3b3330';
      g.fillRect(poles[p], GROUND - 250, 10, 250);
      g.fillRect(poles[p] - 26, GROUND - 236, 62, 8);
    }
    g.strokeStyle = 'rgba(20,20,24,.55)';
    g.lineWidth = 2;
    for (var q = 0; q < poles.length - 1; q++) {
      for (var k = 0; k < 3; k++) {
        g.beginPath();
        g.moveTo(poles[q] + 5, GROUND - 232 + k * 8);
        g.quadraticCurveTo((poles[q] + poles[q + 1]) / 2, GROUND - 196 + k * 10, poles[q + 1] + 5, GROUND - 232 + k * 8);
        g.stroke();
      }
    }

    g.restore();
  }

  function street(g, cx) {
    var off = -cx;
    g.save();
    g.translate(off, 0);

    // 人行道
    g.fillStyle = '#4a4d52';
    g.fillRect(-20, GROUND, W + 60, 26);
    g.fillStyle = '#3a3d42';
    g.fillRect(-20, GROUND + 26, W + 60, 6);
    // 路面
    var rg = g.createLinearGradient(0, GROUND + 32, 0, G.H);
    rg.addColorStop(0, '#25282d');
    rg.addColorStop(1, '#171a1e');
    g.fillStyle = rg;
    g.fillRect(-20, GROUND + 32, W + 60, G.H - GROUND);
    // 车道虚线
    g.fillStyle = 'rgba(220,210,180,.30)';
    for (var d = 0; d < 22; d++) g.fillRect(d * 90, GROUND + 68, 46, 4);

    // 雪堆
    for (var s = 0; s < 12; s++) {
      var sx = 60 + s * 140 + hash(s) * 40;
      g.fillStyle = 'rgba(226,236,240,.85)';
      g.beginPath();
      g.ellipse(sx, GROUND - 2, 34 + hash(s * 3) * 18, 8, 0, Math.PI, 0);
      g.fill();
    }
    // 井盖
    g.fillStyle = '#2b2e33';
    g.beginPath();
    g.ellipse(330, GROUND + 52, 18, 6, 0, 0, Math.PI * 2);
    g.fill();

    g.restore();
  }

  /* ---------- 关卡招牌 ---------- */
  function board(g, i, active) {
    var st = STAGES[i];
    var nx = NODE_X[i] - camX;
    var y = 296;
    var up = active ? 7 : 0;
    y -= up;

    var locked = !Progress.unlocked(i);
    var done = Progress.cleared[i];

    // 牌
    var w = 132, h = 78;
    g.save();
    g.translate(nx, y);
    if (active) {
      g.shadowColor = 'rgba(240,161,58,.75)';
      g.shadowBlur = 18;
    }
    if (g.roundRect) { g.beginPath(); g.roundRect(-w / 2, -h, w, h, 8); }
    else g.rect(-w / 2, -h, w, h);
    g.fillStyle = locked ? '#3a352f' : '#2a1f18';
    g.fill();
    g.lineWidth = active ? 4 : 3;
    g.strokeStyle = active ? '#f0a13a' : (locked ? '#4a453e' : '#8a5a2a');
    g.stroke();
    g.restore();

    g.textAlign = 'center';
    // 关号
    g.font = 'bold 15px "Microsoft YaHei", sans-serif';
    g.fillStyle = locked ? '#6b645b' : '#f0a13a';
    g.fillText('第 ' + st.id + ' 关', nx, y - h + 22);

    // 对手名
    g.font = 'bold 21px "Microsoft YaHei", sans-serif';
    g.fillStyle = locked ? '#6b645b' : '#ffe9c8';
    g.fillText(st.foe.name, nx, y - h + 50);

    // 状态
    if (done) {
      // 右上角一枚小圆印，不压字
      g.save();
      g.translate(nx + 48, y - h + 16);
      g.beginPath();
      g.arc(0, 0, 13, 0, Math.PI * 2);
      g.fillStyle = 'rgba(226,80,63,.92)';
      g.fill();
      g.lineWidth = 2;
      g.strokeStyle = 'rgba(255,220,200,.85)';
      g.stroke();
      g.font = 'bold 14px "Microsoft YaHei", sans-serif';
      g.textAlign = 'center';
      g.fillStyle = '#fff2ea';
      g.fillText('通', 0, 5);
      g.restore();
    } else if (locked) {
      g.font = 'bold 13px "Microsoft YaHei", sans-serif';
      g.fillStyle = '#5a544b';
      g.fillText('未解锁', nx, y - 10);
    }


  }

  /* ---------- 画廊：路边画架 ---------- */
  function galleryEasel(g, x, baseY0, active) {
    var nx = x - camX;
    if (nx < -160 || nx > G.W + 160) return;
    var baseY = baseY0;
    var up = active ? -4 : 0;
    g.save();
    g.translate(nx, baseY + up);
    if (active) { g.shadowColor = 'rgba(120,180,255,.65)'; g.shadowBlur = 18; }
    // 高展架：立柱 + 两条斜腿
    g.strokeStyle = '#7a5330'; g.lineWidth = 6; g.lineCap = 'round';
    g.beginPath(); g.moveTo(-30, 0); g.lineTo(-8, -120); g.stroke();
    g.beginPath(); g.moveTo(30, 0); g.lineTo(8, -120); g.stroke();
    g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -204); g.stroke();
    // 横撑
    g.lineWidth = 4;
    g.beginPath(); g.moveTo(-14, -60); g.lineTo(14, -60); g.stroke();
    // 画板（举到头顶以上）
    g.fillStyle = '#2a1c14';
    g.fillRect(-46, -204, 92, 74);
    g.fillStyle = active ? '#fdf6e3' : '#e8dfc8';
    g.fillRect(-41, -199, 82, 64);
    g.fillStyle = '#d1442f'; g.fillRect(-34, -191, 24, 18);
    g.fillStyle = '#4a6fa8'; g.fillRect(-5, -187, 22, 11);
    g.fillStyle = '#f0a13a'; g.fillRect(-21, -168, 34, 15);
    g.fillStyle = '#8fae7a'; g.fillRect(15, -174, 17, 24);
    g.strokeStyle = 'rgba(60,40,24,.55)'; g.lineWidth = 2;
    g.strokeRect(-41, -199, 82, 64);
    if (active) {
      g.fillStyle = 'rgba(150,200,255,.8)';
      g.beginPath(); g.arc(0, -214, 4, 0, Math.PI * 2); g.fill();
    }
    g.restore();
    // 小招牌（画板下方）
    g.save();
    g.globalAlpha = active ? 1 : 0.82;
    UI.panel(g, nx - 44, baseY - 250 + up, 88, 28, 7,
      active ? 'rgba(20,40,70,.92)' : 'rgba(16,18,26,.84)',
      active ? '#8fc4ff' : 'rgba(150,180,220,.35)', active ? 2 : 1);
    UI.txt(g, '画 廊', nx, baseY - 230 + up, 16, active ? '#dbeaff' : 'rgba(200,215,235,.88)', 'center');
    g.restore();
  }

  /* ---------- 决斗场标识 ---------- */
  function arenaMark(g, active) {
    var nx = ARENA_X - camX;
    if (nx < -260 || nx > G.W + 260) return;
    var y = 296;
    var up = active ? 7 : 0;
    y -= up;

    // 擂台围栏底座
    g.save();
    g.translate(nx, y);
    if (active) {
      g.shadowColor = 'rgba(226,80,63,.8)';
      g.shadowBlur = 22;
    }
    var w = 168, h = 96;
    if (g.roundRect) { g.beginPath(); g.roundRect(-w / 2, -h, w, h, 10); }
    else g.rect(-w / 2, -h, w, h);
    g.fillStyle = '#2a1416';
    g.fill();
    g.lineWidth = active ? 4 : 3;
    g.strokeStyle = active ? '#e8503f' : '#7a3228';
    g.stroke();
    g.restore();

    // 围绳
    g.save();
    g.translate(nx, y);
    g.strokeStyle = 'rgba(232,80,63,.75)';
    g.lineWidth = 3;
    for (var r = 0; r < 3; r++) {
      g.beginPath();
      g.moveTo(-w / 2 + 10, -h + 26 + r * 22);
      g.lineTo(w / 2 - 10, -h + 26 + r * 22);
      g.stroke();
    }
    // 两根角柱
    g.fillStyle = '#e8503f';
    g.fillRect(-w / 2 + 2, -h + 10, 8, h - 18);
    g.fillRect(w / 2 - 10, -h + 10, 8, h - 18);
    g.restore();

    g.textAlign = 'center';
    g.font = 'bold 15px "Microsoft YaHei", sans-serif';
    g.fillStyle = '#e8503f';
    g.fillText('DUEL', nx, y - h + 22);
    g.font = 'bold 24px "Microsoft YaHei", sans-serif';
    g.fillStyle = active ? '#ffe9c8' : '#f0c8b8';
    g.fillText('决斗场', nx, y - h + 54);
    g.font = 'bold 13px "Microsoft YaHei", sans-serif';
    g.fillStyle = active ? '#e8503f' : '#8a6258';
    g.fillText('本地双人', nx, y - 12);
  }

  function lamps(g, cx) {
    var L = [330, 900, 1400];
    for (var i = 0; i < L.length; i++) {
      var lx = L[i] - cx;
      if (lx < -200 || lx > G.W + 200) continue;
      var grd = g.createRadialGradient(lx, GROUND - 150, 10, lx, GROUND - 150, 220);
      grd.addColorStop(0, 'rgba(255,196,110,.22)');
      grd.addColorStop(1, 'rgba(255,196,110,0)');
      g.fillStyle = grd;
      g.fillRect(lx - 220, GROUND - 370, 440, 440);
      g.fillStyle = '#2a2620';
      g.fillRect(lx - 4, GROUND - 210, 8, 210);
      g.fillStyle = '#ffd98a';
      g.beginPath();
      g.ellipse(lx, GROUND - 212, 10, 6, 0, 0, Math.PI * 2);
      g.fill();
    }
  }

  /* ---------- 主循环 ---------- */
  function update(dt) {
    me.t += dt;
    var moving = false;
    if (G.down('KeyA') || G.down('ArrowLeft')) { me.x -= me.speed * dt; me.dir = -1; moving = true; }
    if (G.down('KeyD') || G.down('ArrowRight')) { me.x += me.speed * dt; me.dir = 1; moving = true; }
    me.x = clamp(me.x, 70, mapW() - 70);

    // 走出大街右端 = 直接进旷野（打完大运后），不用按键
    if (area === 'street' && Progress.cleared[4] && me.x > GATE_X + 14) {
      SFX.unlock();
      area = 'wild';
      reset();
      return;
    }
    // 走动计时：起步从第一帧迈步开始
    me.stime = moving ? (me.stime || 0) + dt : 0;
    me.state = moving ? 'walk' : 'idle';

    camX = lerp(camX, clamp(me.x - 460, 0, mapW() - G.W), Math.min(1, dt * 5));

    // 选中最近的招牌（含决斗场 / 旷野关卡点）
    var list = spots();
    var best = 0, bd = 1e9;
    for (var i = 0; i < list.length; i++) {
      var d = Math.abs(me.x - list[i]);
      if (d < bd) { bd = d; best = i; }
    }
    sel = best;

    if (toast) { toast.t -= dt; if (toast.t <= 0) toast = null; }
    if (refightArmed > 0) refightArmed -= dt;
    var rsList = spots();
    var refIdx = refightVisible() ? rsList.length - 1 : -1;
    var nearRefight = refIdx >= 0 && sel === refIdx && Math.abs(me.x - refightX()) < 105;
    if (!nearRefight && refightArmed > 0) refightArmed = 0;

    // 「再战」：第一次按 J 进入确认，第二次才真正清档
    if (nearRefight && (G.hit('KeyJ') || G.hit('Enter') || G.hit('Numpad1'))) {
      SFX.unlock();
      if (refightArmed > 0) {
        Progress.reset();
        refightArmed = 0;
        area = 'street';
        reset();
        toast = { text: '剧情已回到最初 —— 从第一关重新开始', t: 2.6 };
      } else {
        refightArmed = 2.4;
        toast = null;
      }
      return;
    }

    // —— 两图之间的路口（大街右端 ↔ 旷野左端）
    if (area === 'street') {
      if (Math.abs(me.x - GATE_X) < 120 && (G.hit('KeyJ') || G.hit('Enter') || G.hit('Numpad1'))) {
        if (!Progress.cleared[4]) {
          toast = { text: '夜里的旷野太危险 —— 先打败大运', t: 1.6 };
          SFX.ui();
        } else {
          SFX.unlock();
          area = 'wild';
          reset();
          return;
        }
      }
    } else {
      if (Math.abs(me.x - WILD_GATE_X) < 120 && (G.hit('KeyJ') || G.hit('Enter') || G.hit('Numpad1'))) {
        SFX.unlock();
        area = 'street';
        me.x = GATE_X - 150;
        sel = 3;
        camX = clamp(me.x - 460, 0, W - G.W);
        return;
      }
    }

    if (G.hit('KeyJ') || G.hit('Enter') || G.hit('Numpad1')) {
      if (area === 'wild' && Math.abs(me.x - WILD_GALLERY_X) < 96) {
        SFX.ui();
        Game.enterGallery();
        return;
      }
      if (bd > 140) {
        toast = { text: '走近招牌再按 J', t: 1.2 };
      } else if (area === 'street' && sel === SPOTS.length - 1) {
        // 决斗场：大乱斗（选图选模式），随时可进
        SFX.ui();
        Game.enterDuelMenu();
        return;
      } else if (!Progress.unlocked(stageIdxOf(sel))) {
        toast = { text: '先把前一关打下来', t: 1.4 };
        SFX.ui();
      } else {
        SFX.ui();
        Game.enterStage(stageIdxOf(sel));
        return;
      }
    }
  }

  /* ---------- 走图小人（两图共用） ---------- */
  function walker(g, walkY) {
    var sx = me.x - camX;
    g.save();
    g.globalAlpha = 0.34;
    g.fillStyle = '#08100f';
    g.beginPath();
    g.ellipse(sx, walkY, 44, 8, 0, 0, Math.PI * 2);
    g.fill();
    g.restore();
    var drew = Sprites.draw(g, 'jimi', {
      x: sx, y: walkY, dir: me.dir, scale: 0.82,
      t: me.t, state: me.state || 'idle', phase: 0, stime: me.stime || 0
    });
    if (!drew) {
      Art.draw(g, LOOKS.jimi, {
        character: 'jimi',
        x: sx, y: walkY, dir: me.dir, scale: 0.82,
        t: me.t, state: 'idle', phase: 0
      });
    }
  }

  /* ---------- 两图之间的路口牌 ---------- */
  function gateSign(g, wx, label, sub, open, hot) {
    var x = wx - camX;
    if (x < -160 || x > G.W + 160) return;
    var y = 300;
    g.save();
    g.translate(x, y);
    if (hot) { g.shadowColor = 'rgba(120,210,255,.8)'; g.shadowBlur = 20; }
    // 立柱
    g.fillStyle = '#20262e';
    g.fillRect(-7, -8, 14, 156);
    // 牌面
    if (g.roundRect) { g.beginPath(); g.roundRect(-92, -108, 184, 92, 10); }
    else g.rect(-92, -108, 184, 92);
    g.fillStyle = open ? 'rgba(22,40,58,.95)' : 'rgba(28,28,32,.92)';
    g.fill();
    g.lineWidth = hot ? 4 : 3;
    g.strokeStyle = open ? (hot ? '#7fd8ff' : '#4a86b8') : '#4a4a52';
    g.stroke();
    g.shadowBlur = 0;
    g.textAlign = 'center';
    g.font = 'bold 26px "Microsoft YaHei", sans-serif';
    g.fillStyle = open ? '#cfeaff' : '#7a7a82';
    g.fillText(label, 0, -68);
    g.font = '13px "Microsoft YaHei", sans-serif';
    g.fillStyle = open ? 'rgba(180,220,255,.85)' : 'rgba(150,150,160,.7)';
    g.fillText(sub, 0, -38);
    g.restore();
  }

  /* ---------- 通关后「再战」石碑 ---------- */
  function refightMark(g, wx, ground, active) {
    var x = wx - camX;
    if (x < -180 || x > G.W + 180) return;
    var y = ground + 2;
    g.save();
    g.translate(x, y);
    if (active) {
      var aura = g.createRadialGradient(0, -62, 8, 0, -62, 130);
      aura.addColorStop(0, 'rgba(255,90,80,.18)');
      aura.addColorStop(1, 'rgba(255,90,80,0)');
      g.fillStyle = aura; g.fillRect(-130, -190, 260, 200);
      g.shadowColor = 'rgba(255,120,100,.9)'; g.shadowBlur = 22;
    }
    // 黑石碑
    g.beginPath();
    g.moveTo(-46, 0); g.lineTo(-40, -196); g.lineTo(40, -196); g.lineTo(46, 0); g.closePath();
    g.fillStyle = '#1b1116'; g.fill();
    g.strokeStyle = active ? '#ff9a88' : '#5e3438'; g.lineWidth = active ? 3 : 2; g.stroke();
    g.shadowBlur = 0;
    // 红色裂纹
    g.strokeStyle = active ? 'rgba(255,120,100,.95)' : 'rgba(150,60,60,.65)';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(-22, -180); g.lineTo(-8, -148); g.lineTo(-18, -116); g.lineTo(-2, -84); g.lineTo(-12, -42); g.lineTo(-4, -12);
    g.moveTo(20, -178); g.lineTo(10, -142); g.lineTo(24, -106); g.lineTo(12, -68);
    g.stroke();
    g.textAlign = 'center';
    g.font = 'bold 26px "Microsoft YaHei", sans-serif';
    g.fillStyle = active ? '#ffd0c4' : '#d8a8a0';
    g.fillText('再 战', 0, -136);
    g.font = '12px "Microsoft YaHei", sans-serif';
    g.fillStyle = active ? 'rgba(255,210,195,.9)' : 'rgba(190,140,135,.7)';
    g.fillText('回到最初', 0, -106);
    g.restore();
  }

  function drawRefightHint(g) {
    if (!refightVisible() || Math.abs(me.x - refightX()) >= 105) return;
    var armed = refightArmed > 0;
    UI.panel(g, G.W / 2 - 320, G.H - 192, 640, 180, 12, 'rgba(26,8,12,.94)', 'rgba(255,120,100,.62)', 2);
    UI.txtOut(g, '再 战', G.W / 2, G.H - 158, 30, '#ffb0a0', 'rgba(25,6,8,.95)', 5, 'center');
    UI.txt(g, '清空全部通关记录，剧情回到最初完全没打的阶段。', G.W / 2, G.H - 122, 15, 'rgba(255,230,215,.94)', 'center');
    UI.txt(g, '关卡解锁、绝育改名、结局与 3D 进度都会重置；此操作不可撤销。', G.W / 2, G.H - 96, 13, 'rgba(230,190,180,.82)', 'center');
    UI.txt(g, armed ? '再按一次 J 确认' : '按 J 再战', G.W / 2, G.H - 58, 16,
      armed ? '#ff9a88' : '#ffd0b0', 'center');
  }

  /* ---------- 旷野：石碑关卡点（坐在地面上，不悬空） ---------- */
  function wildBoard(g, i, active) {
    var st = STAGES[5 + i];
    var nx = WILD_X[i] - camX;
    if (nx < -180 || nx > G.W + 180) return;
    var y = WILD_GROUND + 4;        // 基座压进地面
    var up = active ? 7 : 0;
    y -= up;
    var locked = !Progress.unlocked(5 + i);
    var done = Progress.cleared[5 + i];

    var w = 136, h = 92;
    g.save();
    g.translate(nx, y);
    if (active) { g.shadowColor = 'rgba(130,200,255,.8)'; g.shadowBlur = 20; }
    // 碑体
    g.beginPath();
    g.moveTo(-w / 2, 0);
    g.lineTo(-w / 2 + 6, -h);
    g.lineTo(w / 2 - 6, -h);
    g.lineTo(w / 2, 0);
    g.closePath();
    g.fillStyle = locked ? '#2c2c38' : '#2e3450';
    g.fill();
    g.lineWidth = active ? 4 : 3;
    g.strokeStyle = active ? '#7fd8ff' : (locked ? '#42424e' : '#5a6a9a');
    g.stroke();
    g.shadowBlur = 0;

    g.textAlign = 'center';
    g.font = 'bold 14px "Microsoft YaHei", sans-serif';
    g.fillStyle = locked ? '#5c5c68' : '#9fc4ff';
    g.fillText('第 ' + st.id + ' 关', 0, -h + 22);
    g.font = 'bold 20px "Microsoft YaHei", sans-serif';
    g.fillStyle = locked ? '#5c5c68' : '#e6eeff';
    g.fillText(st.foe.name, 0, -h + 50);
    // 状态印
    if (done) {
      g.save();
      g.translate(42, -h + 16);
      g.rotate(-0.35);
      g.fillStyle = 'rgba(120,200,255,.85)';
      g.fillRect(-22, -11, 44, 22);
      g.font = 'bold 13px "Microsoft YaHei", sans-serif';
      g.fillStyle = '#12203a';
      g.fillText('已过', 0, 5);
      g.restore();
    } else if (locked) {
      g.font = '12px "Microsoft YaHei", sans-serif';
      g.fillStyle = '#6b6b78';
      g.fillText('未解锁', 0, -16);
    }
    g.restore();
  }

  /* ---------- 旷野大地图（星空） ---------- */
  function drawWild(g) {
    Stage.drawStarrySky(g, camX, WILD_GROUND);

    // 旷野地面
    var gg = g.createLinearGradient(0, WILD_GROUND - 12, 0, G.H);
    gg.addColorStop(0, '#26301f');
    gg.addColorStop(0.16, '#1a241a');
    gg.addColorStop(1, '#0b120e');
    g.fillStyle = gg;
    g.fillRect(0, WILD_GROUND - 12, G.W, G.H - WILD_GROUND + 12);

    // 草与石块
    g.strokeStyle = 'rgba(110,160,90,.45)';
    g.lineWidth = 2;
    for (var t = 0; t < 42; t++) {
      var gx = ((t * 173 + 60) % (WW + 160)) - 80 - camX * 0.92;
      if (gx < -30 || gx > G.W + 30) continue;
      var gh = 12 + (t * 29 % 18);
      g.beginPath();
      g.moveTo(gx, WILD_GROUND + 2);
      g.quadraticCurveTo(gx + 5, WILD_GROUND - gh * 0.6, gx + (t % 2 ? 10 : -10), WILD_GROUND - gh);
      g.stroke();
    }
    for (var r = 0; r < 10; r++) {
      var rx = ((r * 261 + 120) % (WW + 100)) - 50 - camX * 0.92;
      if (rx < -60 || rx > G.W + 60) continue;
      g.fillStyle = 'rgba(70,80,96,.85)';
      g.beginPath();
      g.ellipse(rx, WILD_GROUND + 6, 26 + (r * 13 % 22), 10 + (r * 7 % 8), 0, 0, Math.PI * 2);
      g.fill();
    }
    // 远处枯树剪影
    for (var tr = 0; tr < 6; tr++) {
      var tx = ((tr * 397 + 240) % (WW + 200)) - 100 - camX * 0.55;
      if (tx < -80 || tx > G.W + 80) continue;
      g.strokeStyle = 'rgba(14,18,36,.9)';
      g.lineWidth = 7;
      g.beginPath();
      g.moveTo(tx, WILD_GROUND - 10);
      g.lineTo(tx + 4, WILD_GROUND - 96 - (tr * 17 % 30));
      g.stroke();
      g.lineWidth = 4;
      g.beginPath();
      g.moveTo(tx + 4, WILD_GROUND - 84);
      g.lineTo(tx + 38, WILD_GROUND - 116);
      g.moveTo(tx + 4, WILD_GROUND - 70);
      g.lineTo(tx - 30, WILD_GROUND - 100);
      g.stroke();
    }

    // 石碑关卡点
    for (var i = 0; i < WILD_X.length; i++) {
      wildBoard(g, i, i === sel && Math.abs(me.x - WILD_X[i]) < 140);
    }
    // 画廊入口（星空下的画架）
    galleryEasel(g, WILD_GALLERY_X, WILD_GROUND - 6, Math.abs(me.x - WILD_GALLERY_X) < 96);
    // 返回大街的路口
    gateSign(g, WILD_GATE_X, '沈阳大街', '← 走回去', true, Math.abs(me.x - WILD_GATE_X) < 120);
    if (refightVisible()) refightMark(g, REFIGHT_WILD_X, WILD_GROUND,
      sel === spots().length - 1 && Math.abs(me.x - REFIGHT_WILD_X) < 105);

    walker(g, WILD_WALK);

    // 顶部标题
    g.save();
    g.textAlign = 'left';
    UI.txtOut(g, '旷 野 · 星 夜', 40, 62, 40, '#cfe3ff', 'rgba(8,12,28,.85)', 9, 'left');
    UI.txt(g, '第二阶段 · A/D 走 · J 挑战', 42, 86, 14, 'rgba(170,200,255,.75)', 'left');
    g.restore();

    // 左右压边
    var lg = g.createLinearGradient(0, 0, 110, 0);
    lg.addColorStop(0, 'rgba(6,10,24,.75)');
    lg.addColorStop(1, 'rgba(6,10,24,0)');
    g.fillStyle = lg;
    g.fillRect(0, 0, 110, G.H);
    var rg2 = g.createLinearGradient(G.W, 0, G.W - 110, 0);
    rg2.addColorStop(0, 'rgba(6,10,24,.75)');
    rg2.addColorStop(1, 'rgba(6,10,24,0)');
    g.fillStyle = rg2;
    g.fillRect(G.W - 110, 0, 110, G.H);

    // 底部提示
    if (Math.abs(me.x - WILD_GALLERY_X) < 96) {
      UI.txt(g, '按 J 进入「画廊」—— 美术设定集', G.W / 2, G.H - 34, 17, 'rgba(255,226,170,.95)', 'center');
    } else if (Math.abs(me.x - WILD_GATE_X) < 120) {
      UI.txt(g, '按 J 返回「沈阳大街」', G.W / 2, G.H - 34, 17, 'rgba(170,210,255,.95)', 'center');
    } else if (Math.abs(me.x - WILD_X[sel]) < 140) {
      var nm = STAGES[5 + sel].foe.name;
      var lockd = !Progress.unlocked(5 + sel);
      var hint = lockd ? ('「' + nm + '」还没解锁 —— 先把前一关打下来')
                       : (Progress.cleared[5 + sel] ? ('按 J 重打「' + nm + '」（无剧情）')
                                                    : ('按 J 进入「' + nm + '」'));
      UI.txt(g, hint, G.W / 2, G.H - 34, 17, lockd ? 'rgba(180,160,200,.9)' : 'rgba(190,220,255,.95)', 'center');
    } else {
      UI.txt(g, '走近一块石碑', G.W / 2, G.H - 34, 15, 'rgba(180,190,210,.5)', 'center');
    }

    var n = 0;
    for (var k = 0; k < WILD_X.length; k++) if (Progress.cleared[5 + k]) n++;
    UI.txt(g, '通关 ' + n + ' / ' + WILD_X.length, G.W - 40, 52, 15, 'rgba(170,200,255,.8)', 'right');

    drawTheEndBanner(g);
    drawRefightHint(g);
    drawToast(g);
  }

  function drawTheEndBanner(g) {
    if (!Progress.all()) return;
    var a = 0.65 + Math.sin(G.t * 3) * 0.3;
    g.save();
    g.globalAlpha = 0.9;
    UI.panel(g, G.W / 2 - 132, 96, 264, 52, 10, 'rgba(24,14,10,.72)', 'rgba(240,200,140,.5)', 2);
    UI.txtOut(g, '全 剧 终', G.W / 2, 134, 34, 'rgba(255,230,170,' + a.toFixed(2) + ')', 'rgba(20,10,8,.85)', 7, 'center');
    g.restore();
  }

  function drawToast(g) {
    if (!toast) return;
    g.save();
    UI.panel(g, G.W / 2 - 160, G.H - 120, 320, 44, 10, 'rgba(12,16,18,.9)', '#f0a13a', 2);
    UI.txt(g, toast.text, G.W / 2, G.H - 92, 16, '#ffe0b0', 'center');
    g.restore();
  }

  function draw(g) {
    if (area === 'wild') { drawWild(g); return; }

    sky(g, camX);
    buildings(g, camX);
    shops(g, camX);
    street(g, camX);
    lamps(g, camX);

    // 招牌（按 x 排序，远的先画）
    for (var i = 0; i < NODE_X.length; i++) board(g, i, i === sel && Math.abs(me.x - NODE_X[i]) < 140);
    // 决斗场标识
    arenaMark(g, sel === SPOTS.length - 1 && Math.abs(me.x - ARENA_X) < 140);
    // 旷野入口（打完大运后亮起）
    gateSign(g, GATE_X, '旷 野', Progress.cleared[4] ? '通往下一阶段' : '夜路 · 未开放',
             Progress.cleared[4], Math.abs(me.x - GATE_X) < 120);
    if (refightVisible()) refightMark(g, REFIGHT_STREET_X, GROUND,
      sel === spots().length - 1 && Math.abs(me.x - REFIGHT_STREET_X) < 105);

    walker(g, WALK_Y);

    // 顶部标题
    g.save();
    g.textAlign = 'left';
    UI.txtOut(g, '沈 阳 大 街', 40, 62, 40, '#ffe9c8', 'rgba(20,14,10,.85)', 9, 'left');
    UI.txt(g, '选关 · A/D 走 · J 进门', 42, 86, 14, 'rgba(240,200,150,.75)', 'left');
    g.restore();

    // 左右压边
    var lg = g.createLinearGradient(0, 0, 110, 0);
    lg.addColorStop(0, 'rgba(6,10,14,.75)');
    lg.addColorStop(1, 'rgba(6,10,14,0)');
    g.fillStyle = lg;
    g.fillRect(0, 0, 110, G.H);
    var rg2 = g.createLinearGradient(G.W, 0, G.W - 110, 0);
    rg2.addColorStop(0, 'rgba(6,10,14,.75)');
    rg2.addColorStop(1, 'rgba(6,10,14,0)');
    g.fillStyle = rg2;
    g.fillRect(G.W - 110, 0, 110, G.H);

    // 底部操作提示
    if (Math.abs(me.x - GATE_X) < 120) {
      UI.txt(g, Progress.cleared[4] ? '按 J 前往「旷野」—— 第二阶段' : '夜里的旷野太危险 —— 先打败大运',
        G.W / 2, G.H - 34, 17, 'rgba(255,226,170,.95)', 'center');
    } else if (sel === SPOTS.length - 1 && Math.abs(me.x - ARENA_X) < 140) {
      UI.txt(g, '按 J 进入「决斗场」—— 大乱斗（1V1 / 1V1v1v1）', G.W / 2, G.H - 34, 17, 'rgba(255,226,170,.95)', 'center');
    } else if (sel < NODE_X.length && Math.abs(me.x - NODE_X[sel]) < 140) {
      var nm = STAGES[sel].foe.name;
      var lockd = !Progress.unlocked(sel);
      var hint = lockd ? ('「' + nm + '」还没解锁 —— 先把前一关打下来')
                       : (Progress.cleared[sel] ? ('按 J 重打「' + nm + '」（无剧情）')
                                                : ('按 J 进入「' + nm + '」'));
      UI.txt(g, hint, G.W / 2, G.H - 34, 17, lockd ? 'rgba(200,150,120,.9)' : 'rgba(255,226,170,.95)', 'center');
    } else {
      UI.txt(g, '走近一块招牌', G.W / 2, G.H - 34, 15, 'rgba(200,200,190,.5)', 'center');
    }

    // 已通关印章进度（整部游戏 9 关）
    var n = 0;
    for (var k = 0; k < Progress.cleared.length; k++) if (Progress.cleared[k]) n++;
    UI.txt(g, '通关 ' + n + ' / ' + Progress.cleared.length, G.W - 40, 52, 15, 'rgba(240,200,150,.8)', 'right');

    drawTheEndBanner(g);
    drawRefightHint(g);
    drawToast(g);
  }

  return {
    reset: reset,
    debugWarp: debugWarp,
    debugWild: debugWild, update: update, draw: draw, NODE_X: NODE_X,
    setArea: setArea, warp: warp, warpArena: warpArena, arriveGate: arriveGate,
    getX: function () { return me.x; },
    hasRefight: refightVisible, getArea: function () { return area; }
  };
})();
