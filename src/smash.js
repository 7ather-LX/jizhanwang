/* 基战王 · 决斗场「大乱斗」模式
   规则对齐任天堂明星大乱斗：无血条、纯击飞百分比（0~200%）、
   掉出虚空判负、道具空投当装备、地图巨大、相机拉远。
   和主线剧情战斗做出大区分：机动超强、场地超大、缩放比例不同。 */
'use strict';

var Smash = {
  /* ---------- 地图：全部有虚空，掉下去就出局 ---------- */
  MAPS: [
    {
      id: 'sky', name: '空岛', sub: '云海之上 · 岛链',
      killY: -520, halfW: 1500, zoom: 0.60,
      platforms: [
        { x1: -430, x2: 430, h: 0, kind: 'island' },
        { x1: -960, x2: -640, h: 150, kind: 'island' },
        { x1: 640, x2: 960, h: 150, kind: 'island' },
        { x1: -210, x2: 210, h: 330, kind: 'island' },
        { x1: -1420, x2: -1120, h: 280, kind: 'island' },
        { x1: 1120, x2: 1420, h: 280, kind: 'island' },
        { x1: -560, x2: -360, h: 250, kind: 'island' },
        { x1: 360, x2: 560, h: 250, kind: 'island' }
      ],
      spawn: [[-200, 0], [200, 0], [-760, 150], [760, 150]]
    },
    {
      id: 'plane', name: '云上飞机', sub: '万米高空 · 大客机与伴飞编队',
      killY: -520, halfW: 1500, zoom: 0.46,
      platforms: [
        { x1: -520, x2: 520, h: 0, kind: 'airliner' },
        { x1: -1160, x2: -880, h: 120, kind: 'fighter', dir: 1 },
        { x1: 880, x2: 1160, h: 120, kind: 'fighter', dir: 1 },
        { x1: -850, x2: -610, h: 260, kind: 'fighter', dir: 1 },
        { x1: 620, x2: 900, h: 320, kind: 'fighter', dir: -1 }
      ],
      spawn: [[-200, 0], [200, 0], [-1020, 120], [1020, 120]]
    },
    {
      id: 'city', name: '摩天楼群', sub: '夜色天台 · 无底街谷',
      killY: -640, halfW: 1700, zoom: 0.58,
      platforms: [
        { x1: -150, x2: 150, h: 400, kind: 'roof' },
        { x1: -420, x2: 420, h: 60, kind: 'roof' },
        { x1: -1020, x2: -620, h: 200, kind: 'roof' },
        { x1: 620, x2: 1020, h: 200, kind: 'roof' },
        { x1: -1560, x2: -1180, h: 0, kind: 'roof' },
        { x1: 1180, x2: 1560, h: 0, kind: 'roof' },
        { x1: -390, x2: -220, h: 310, kind: 'ledge' },
        { x1: 220, x2: 390, h: 310, kind: 'ledge' }
      ],
      spawn: [[-200, 60], [200, 60], [-820, 200], [820, 200]]
    }
  ],

  /* ---------- 道具：远程枪炮 / 近战刀锤 / 炸弹 ---------- */
  ITEMS: {
    gun:    { name: '光线枪', kind: 'ranged', uses: 12, col: '#7fe0ff',
              shot: { dmg: 5, speed: 760, r: 10, col: '#7fe0ff', col2: '#2a7a9c', kb: 260 } },
    cannon: { name: '哈气炮', kind: 'ranged', uses: 5, col: '#c89aff',
              shot: { dmg: 12, speed: 520, r: 22, col: '#c89aff', col2: '#5a3a9c', kb: 520, big: true } },
    sword:  { name: '大剑', kind: 'melee', uses: 12, col: '#dfe8f2',
              dmg: 13, kb: 430, range: 250 },
    hammer: { name: '巨锤', kind: 'melee', uses: 6, col: '#e8b06a',
              dmg: 22, kb: 640, range: 210 },
    bomb:   { name: '炸弹', kind: 'throw', uses: 1, col: '#ff7a5a',
              shot: { dmg: 16, speed: 430, r: 14, col: '#ff7a5a', col2: '#8c2a18', kb: 720, arc: true } }
  },
  ITEM_KEYS: ['gun', 'cannon', 'sword', 'hammer', 'bomb'],

  items: [],
  itemT: 5,          // 首个道具来得快
  itemSeq: 0,

  reset: function () {
    this.items.length = 0;
    this.itemT = 5;
    this.itemSeq = 0;
  },

  /* 空投：落在随机平台顶上，上下浮动 */
  updateItems: function (dt, map, fighters) {
    this.itemT -= dt;
    if (this.itemT <= 0 && this.items.length < 3) {
      this.itemT = rnd(7.5, 11);
      var ps = map.platforms;
      var p = ps[Math.floor(Math.random() * ps.length)];
      var key = this.ITEM_KEYS[this.itemSeq++ % this.ITEM_KEYS.length];
      var x = rnd(p.x1 + 60, p.x2 - 60);
      this.items.push({ x: x, y: p.h + 46, type: key, t: 0 });
      FX.text(x, G.GY - p.h - 120, '空投 ' + this.ITEMS[key].name, '#ffe9a8');
    }
    for (var i = this.items.length - 1; i >= 0; i--) {
      var it = this.items[i];
      it.t += dt;
      // 拾取：走近就自动拿（手里没道具时）
      for (var f = 0; f < fighters.length; f++) {
        var fg = fighters[f];
        if (!fg.alive || fg.item) continue;
        if (Math.abs(fg.x - it.x) < 62 && Math.abs((fg.y + 60) - it.y) < 110) {
          fg.item = { type: it.type, uses: this.ITEMS[it.type].uses };
          FX.text(fg.x, G.GY - fg.y - 150, this.ITEMS[it.type].name + '!', '#a8ffd0');
          SFX.unlock();
          this.items.splice(i, 1);
          break;
        }
      }
    }
  },

  drawItems: function (g) {
    for (var i = 0; i < this.items.length; i++) {
      var it = this.items[i];
      var def = this.ITEMS[it.type];
      var sy = G.GY - it.y + Math.sin(it.t * 2.4) * 6;
      g.save();
      var halo = g.createRadialGradient(it.x, sy, 2, it.x, sy, 34);
      halo.addColorStop(0, 'rgba(255,230,150,.5)');
      halo.addColorStop(1, 'rgba(255,230,150,0)');
      g.fillStyle = halo;
      g.fillRect(it.x - 36, sy - 36, 72, 72);
      g.translate(it.x, sy);
      g.rotate(Math.sin(it.t * 1.4) * 0.25);
      g.fillStyle = def.col;
      g.strokeStyle = 'rgba(20,20,30,.85)';
      g.lineWidth = 3;
      if (def.kind === 'ranged') {
        g.fillRect(-16, -6, 32, 12);
        g.strokeRect(-16, -6, 32, 12);
        g.fillRect(10, -3, 12, 6);
      } else if (def.kind === 'melee') {
        g.fillRect(-4, -26, 8, 52);
        g.strokeRect(-4, -26, 8, 52);
        g.fillRect(-14, 18, 28, 8);
      } else {
        g.beginPath(); g.arc(0, 0, 13, 0, Math.PI * 2); g.fill(); g.stroke();
      }
      g.restore();
    }
  },

  /* 道具攻击（J）：近战挥击 / 远程开火 / 掷弹 */
  useItem: function (f) {
    if (!f.item) return false;
    var def = this.ITEMS[f.item.type];
    if (!def) { f.item = null; return false; }
    if (def.kind === 'ranged') {
      Shots.fireCustom(f, def.shot);
      f.shotCd = 0.12;
    } else if (def.kind === 'melee') {
      Combat.startAttack(f, 'claw', 0);
      // 借普攻动作，换上道具的打击参数
      f.move = {
        name: def.name, startup: 0.10, active: 0.13, recover: 0.28,
        dmg: def.dmg, range: def.range, kb: def.kb, hs: 0.12, shake: 12, sfx: 'heavy'
      };
    } else {
      Shots.fireCustom(f, def.shot);
    }
    f.item.uses--;
    if (f.item.uses <= 0) {
      FX.text(f.x, G.GY - f.y - 140, def.name + ' 用完', '#cfcfcf');
      f.item = null;
    }
    return true;
  },

  /* ---------- 相机：把全部角色框进取景，缩放明显区别于剧情战 ---------- */
  updateCam: function (cam, fighters, dt) {
    var minX = 1e9, maxX = -1e9, minH = 1e9, maxH = -1e9, n = 0;
    for (var i = 0; i < fighters.length; i++) {
      var f = fighters[i];
      if (!f.alive) continue;
      n++;
      if (f.x < minX) minX = f.x;
      if (f.x > maxX) maxX = f.x;
      if (f.y < minH) minH = f.y;
      if (f.y > maxH) maxH = f.y;
    }
    if (!n) return;
    var cx = (minX + maxX) / 2;
    var ch = (minH + maxH) / 2 + 90;
    var spanX = Math.max(1100, maxX - minX + 620);
    var spanH = Math.max(620, maxH - minH + 520);
    var z = Math.min(G.W / spanX, G.H / spanH);
    // 镜头拉远：角色显得小、地图显得大（和剧情战做出区分）
    z = clamp(z, 0.30, 0.62);
    var k = Math.min(1, dt * 2.6);
    cam.zoom += (z - cam.zoom) * k;
    cam.x += (cx - cam.x) * k;
    cam.h += (ch - cam.h) * k;
  },

  /* ---------- AI 悬崖意识（原版疯狂小人乱斗的 bot 行为） ----------
     1) 前方没有可落脚的地面就不往那边走/冲；
     2) 掉出台面就朝最近的平台方向跳回去。 */
  navCtrl: function (f, c, opp, map) {
    if (!f || !f.alive || !map) return c;
    var ps = map.platforms || [];
    var cur = -1, curP = null, i;
    for (i = 0; i < ps.length; i++) {
      var cp = ps[i];
      if (f.x >= cp.x1 - 14 && f.x <= cp.x2 + 14 && f.y >= cp.h - 8 && f.y <= cp.h + 14) {
        cur = i; curP = cp; break;
      }
    }
    // 空中：按既定落点持续修正，而不是取消动作原地跳
    if (cur < 0) {
      var nav = f.__nav;
      if (!nav || !nav.plat) {
        // 被击飞或意外离台：空中也选最近平台自救，不是原地等死
        var bestP = null, bd = 1e9;
        for (i = 0; i < ps.length; i++) {
          var bp0 = ps[i];
          var edge = clamp(f.x, bp0.x1 + 20, bp0.x2 - 20);
          var dd = Math.abs(edge - f.x) + Math.abs(bp0.h - f.y) * 0.18;
          if (dd < bd) { bd = dd; bestP = bp0; }
        }
        if (!bestP) return c;
        nav = f.__nav = { phase: 'air', to: -1, plat: bestP, airTarget: clamp(f.x, bestP.x1 + 24, bestP.x2 - 24) };
      }
      var tp = nav.plat;
      var tx = clamp(nav.airTarget != null ? nav.airTarget : (opp ? opp.x : (tp.x1 + tp.x2) / 2),
        tp.x1 + 24, tp.x2 - 24);
      if (f.x < tx - 18) { c.left = false; c.right = true; }
      else if (f.x > tx + 18) { c.right = false; c.left = true; }
      else { c.left = false; c.right = false; }
      // 掉得比目标台面还低时用多段跳找回来
      if (f.y < tp.h - 8 && f.vy < 120 && f.airJumps > 0) { c.jump = true; c.up = true; }
      // 冲过头就空冲修正
      if (f.x > tp.x2 + 20 && f.vx > 0 && f.airDashLeft > 0) { c.dash = true; c.right = false; c.left = true; }
      if (f.x < tp.x1 - 20 && f.vx < 0 && f.airDashLeft > 0) { c.dash = true; c.left = false; c.right = true; }
      if (f.y >= tp.h - 4 && f.x >= tp.x1 && f.x <= tp.x2) f.__nav = null;
      return c;
    }

    // 目标所在平台
    var tgt = -1;
    if (opp) {
      for (i = 0; i < ps.length; i++) {
        var op = ps[i];
        if (opp.x >= op.x1 - 10 && opp.x <= op.x2 + 10 && Math.abs(opp.y - op.h) < 90) { tgt = i; break; }
      }
    }
    if (tgt < 0) return this.guardCtrl(f, c, map);
    if (tgt === cur) { f.__nav = null; return this.guardCtrl(f, c, map); }

    var nav2 = f.__nav;
    if (nav2 && nav2.to === tgt && nav2.takeoff != null) {
      if (nav2.dir > 0) c.right = true; else c.left = true;
      var atEdge = nav2.dir > 0 ? f.x >= curP.x2 - 26 : f.x <= curP.x1 + 26;
      if (Math.abs(f.x - nav2.takeoff) < 38 || atEdge) {
        c.jump = true; c.up = true;
        c.left = nav2.dir < 0; c.right = nav2.dir > 0;
        f.__nav = { phase: 'air', to: tgt, plat: ps[tgt], airTarget: nav2.airTarget };
      }
      return c;
    }

    // 物理估算：从当前平台跳到候选平台的最大水平位移
    function jumpReach(dh) {
      var v = (f.def.jump || 900) * 1.26;
      var g = (typeof PHYS !== 'undefined' ? PHYS.GRAVITY : 1600) * 0.88;
      var disc = v * v - 2 * g * dh;
      if (disc <= 0) return 0;
      var t = (v + Math.sqrt(disc)) / g;
      var speed = (f.def.speed || 380) * 1.34;
      var reach = speed * t * 0.82;
      if (f.airJumps > 0) reach *= 1.45;
      return reach;
    }
    var toCenter = (ps[tgt].x1 + ps[tgt].x2) / 2;
    var curCenter = (curP.x1 + curP.x2) / 2;
    var dir = toCenter >= curCenter ? 1 : -1;
    var best = -1, bestScore = 1e9;
    for (i = 0; i < ps.length; i++) {
      var q = ps[i];
      if (i === cur) continue;
      var qdir = ((q.x1 + q.x2) / 2) >= curCenter ? 1 : -1;
      if (qdir !== dir) continue;
      var gap = dir > 0 ? q.x1 - curP.x2 : curP.x1 - q.x2;
      if (gap < -20) continue;
      var reach = jumpReach(q.h - curP.h);
      if (gap > reach * 0.92) continue;
      var score = Math.abs(((q.x1 + q.x2) / 2) - toCenter) + Math.abs(q.h - curP.h) * 0.2;
      if (score < bestScore) { bestScore = score; best = i; }
    }
    if (best < 0) {
      // 没有物理可达路线：不跳，留在当前平台打/放远程
      f.__nav = null;
      return this.guardCtrl(f, c, map);
    }
    var bp = ps[best];
    var reach2 = jumpReach(bp.h - curP.h);
    var airTarget = clamp(opp ? opp.x : (bp.x1 + bp.x2) / 2, bp.x1 + 26, bp.x2 - 26);
    var takeoff = clamp(airTarget - dir * reach2 * 0.58, curP.x1 + 22, curP.x2 - 22);
    f.__nav = { phase: 'takeoff', to: best, dir: dir, airTarget: airTarget, takeoff: takeoff };
    if (dir > 0) c.right = true; else c.left = true;
    return c;
  },

  guardCtrl: function (f, c, map) {
    if (!f || !f.alive) return c;
    function groundY(x) {
      var s = Plat.supportAt(x, f.y + 6);
      return s > -100 ? s : -999;
    }
    function hasLanding(dir, maxD) {
      // 只有整段位移都有地面才允许：不允许跨虚空赌落点
      for (var d = 0; d <= maxD; d += 38) {
        if (groundY(f.x + dir * d) < -100) return false;
      }
      return true;
    }
    var here = groundY(f.x);
    if (here > -100) {
      var probe = 92;
      var aheadR1 = groundY(f.x + probe);
      var aheadR2 = groundY(f.x + probe * 2);
      var aheadL1 = groundY(f.x - probe);
      var aheadL2 = groundY(f.x - probe * 2);
      if (c.right && (aheadR1 < -100 || aheadR2 < -100)) { c.right = false; c.left = true; }
      if (c.left && (aheadL1 < -100 || aheadL2 < -100)) { c.left = false; c.right = true; }
      var jd = c.right ? 1 : (c.left ? -1 : 0);
      if (jd !== 0) {
        if (c.jump && !hasLanding(jd, 460)) {
          // 先尝试反方向；两边都不够长就原地跳，至少保留跳跃欲望但不跳崖
          if (hasLanding(-jd, 460)) {
            if (jd > 0) { c.right = false; c.left = true; }
            else { c.left = false; c.right = true; }
          } else {
            // 原地跳：清掉上一帧残余水平速度，避免“垂直起跳但继续滑出平台”
            c.left = false; c.right = false; c.jump = true; f.vx = 0;
          }
        }
        var dd = c.right ? 1 : (c.left ? -1 : f.dir);
        if (c.dash && !hasLanding(dd, 460)) {
          c.dash = false; f.dashBuf = 0;
          if (dd > 0) { c.right = false; c.left = true; }
          else { c.left = false; c.right = true; }
        }
        // 必杀/重击也有突进，边缘处先确认有落点再放
        if (c.special && !hasLanding(dd, 460)) {
          c.special = false;
          if (dd > 0) { c.right = false; c.left = true; }
          else { c.left = false; c.right = true; }
        }
        if ((c.heavy || c.smash) && !hasLanding(dd, 320)) {
          c.heavy = false; c.smash = false;
          if (dd > 0) { c.right = false; c.left = true; }
          else { c.left = false; c.right = true; }
        }
      }
    }
    // 掉出平台：只在贴近平台边缘时自救一次，避免连续空中乱跳自杀
    f.aiRecoverLock = Math.max(0, (f.aiRecoverLock || 0) - 0.016);
    if (here < -100 && f.y < 80) {
      var list = (map && map.platforms) || [];
      var best = null, bestEdge = 0, bd = 1e9;
      for (var i = 0; i < list.length; i++) {
        var lp = list[i];
        var edge = f.x < lp.x1 ? lp.x1 : (f.x > lp.x2 ? lp.x2 : f.x);
        var d2 = Math.abs(edge - f.x) + Math.abs(lp.h - f.y) * 0.4;
        if (d2 < bd) { bd = d2; best = lp; bestEdge = edge; }
      }
      if (best !== null) {
        if (bestEdge > f.x + 12) { c.right = true; c.left = false; }
        else if (bestEdge < f.x - 12) { c.left = true; c.right = false; }
        var reachable = Math.abs(bestEdge - f.x) < 120 && f.y > best.h - 240;
        if (reachable && f.aiRecoverLock <= 0 && f.vy < 140 && f.airJumps > 0) {
          c.jump = true; c.up = true;
          f.aiRecoverLock = 1.0;
        }
      }
    }
    return c;
  },

  _seed: function (i) {
    var x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
    return x - Math.floor(x);
  },

  _cloud: function (g, x, y, s, a) {
    g.save();
    g.globalAlpha = a;
    g.fillStyle = '#ffffff';
    g.beginPath();
    g.ellipse(x, y, 92 * s, 24 * s, 0, 0, Math.PI * 2);
    g.ellipse(x - 54 * s, y + 6 * s, 54 * s, 18 * s, 0, 0, Math.PI * 2);
    g.ellipse(x + 58 * s, y + 4 * s, 66 * s, 20 * s, 0, 0, Math.PI * 2);
    g.fill();
    g.restore();
  },

  _windowGrid: function (g, x, y, w, h, cols, rows, seed, warm) {
    var cw = w / cols, ch = h / rows;
    for (var r = 0; r < rows; r++) {
      for (var c = 0; c < cols; c++) {
        var lit = this._seed(seed + r * 17 + c * 31) > 0.43;
        g.fillStyle = lit ? (warm || 'rgba(255,205,120,.82)') : 'rgba(8,14,26,.86)';
        g.fillRect(x + c * cw + cw * 0.23, y + r * ch + ch * 0.25, cw * 0.52, ch * 0.46);
      }
    }
  },

  drawMap: function (g, map) {
    if (map.id === 'sky') this.drawSky(g, map);
    else if (map.id === 'plane') this.drawPlane(g, map);
    else this.drawCity(g, map);
    this.drawPlatforms(g, map);
    if (map.id === 'city') this.drawCitySigns(g, map);
    if (map.id === 'sky') this.drawSkyFront(g, map);
    if (map.id === 'plane') this.drawPlaneFront(g, map);
    if (map.id === 'city') this.drawCityFront(g, map);
    // 虚空雾（往下渐隐提示）
    var vg = g.createLinearGradient(0, G.GY + 260, 0, G.GY + 760);
    vg.addColorStop(0, 'rgba(12,16,30,0)');
    vg.addColorStop(1, 'rgba(8,10,22,.9)');
    g.fillStyle = vg;
    g.fillRect(-4000, G.GY + 260, 8000, 520);
  },

  drawPlatforms: function (g, map) {
    for (var i = 0; i < map.platforms.length; i++) {
      var p = map.platforms[i];
      if (p.kind === 'island') this.drawIsland(g, p, i);
      else if (p.kind === 'roof') this.drawSkyscraper(g, p, i);
      else if (p.kind === 'ledge') this.drawLedge(g, p, i);
      else if (p.kind === 'airliner') this.drawAirliner(g, p, i);
      else this.drawFighter(g, p, i);
      if (p.kind === 'roof' || p.kind === 'ledge') {
        var py = G.GY - p.h;
        g.fillStyle = 'rgba(255,206,134,.98)';
        g.fillRect(p.x1 - 5, py - 5, p.x2 - p.x1 + 10, 5);
        var blink = 0.5 + 0.5 * Math.sin(G.t * 3 + p.x1 * 0.01);
        g.fillStyle = 'rgba(255,170,85,' + (0.5 + blink * 0.45).toFixed(2) + ')';
        g.beginPath(); g.arc(p.x1 + 9, py - 30, 3, 0, Math.PI * 2); g.fill();
        g.beginPath(); g.arc(p.x2 - 9, py - 30, 3, 0, Math.PI * 2); g.fill();
        g.fillStyle = 'rgba(32,20,16,.52)';
        g.fillRect(p.x1, py + 5, p.x2 - p.x1, 18);
        g.fillStyle = 'rgba(255,184,100,.14)';
        g.fillRect(p.x1, py + 6, p.x2 - p.x1, 34);
      }
    }
  },

  /* ---------- 摩天楼群 ---------- */
  drawCity: function (g, map) {
    var sky = g.createLinearGradient(0, -1150, 0, G.GY + 500);
    sky.addColorStop(0, '#080d24');
    sky.addColorStop(0.38, '#1d2450');
    sky.addColorStop(0.66, '#573a56');
    sky.addColorStop(0.84, '#b9655c');
    sky.addColorStop(1, '#efad72');
    g.fillStyle = sky;
    g.fillRect(-5200, -1400, 10400, 2500);

    // 夕阳与霾
    var sg = g.createRadialGradient(-1250, -430, 20, -1250, -430, 620);
    sg.addColorStop(0, 'rgba(255,218,150,.55)');
    sg.addColorStop(0.35, 'rgba(255,150,95,.18)');
    sg.addColorStop(1, 'rgba(255,120,90,0)');
    g.fillStyle = sg;
    g.fillRect(-3000, -1200, 5000, 2200);
    g.fillStyle = '#ffd59e';
    g.beginPath(); g.arc(-1250, -430, 72, 0, Math.PI * 2); g.fill();

    // 高空薄云
    for (var ci = 0; ci < 12; ci++) {
      this._cloud(g, -2600 + ci * 430, -730 + (ci % 3) * 55, 1.7, 0.10);
    }

    // 远景天际线：两层塔楼
    g.globalAlpha = 0.28;
    for (var f = 0; f < 34; f++) {
      var fx = -3200 + f * 190 + (f % 4) * 22;
      var fw = 92 + this._seed(f) * 90;
      var fh = 280 + this._seed(f + 9) * 520;
      var fb = G.GY + 300;
      g.fillStyle = f % 3 === 0 ? 'rgba(28,34,67,.92)' : 'rgba(22,28,56,.94)';
      g.fillRect(fx, fb - fh, fw, fh + 760);
      if (f % 5 === 0) {
        g.fillStyle = '#171d38';
        g.fillRect(fx + fw * 0.42, fb - fh - 40, 8, 40);
        g.beginPath(); g.arc(fx + fw * 0.46, fb - fh - 44, 4, 0, Math.PI * 2); g.fill();
      }
      g.globalAlpha = 0.5;
      this._windowGrid(g, fx + 10, fb - fh + 24, fw - 20, Math.min(520, fh - 40), 3, 8, f * 3 + 1, 'rgba(120,155,195,.26)');
      g.globalAlpha = 0.28;
    }
    g.globalAlpha = 0.45;

    // 中景楼群，带屋顶水塔和霓虹招牌
    for (var m = 0; m < 21; m++) {
      var mx = -2900 + m * 285;
      var mw = 142 + this._seed(m + 40) * 80;
      var mh = 300 + this._seed(m + 50) * 460;
      var mb = G.GY + 330;
      var mg = g.createLinearGradient(0, mb - mh, 0, mb + 620);
      mg.addColorStop(0, m % 2 ? '#30344f' : '#3b334c');
      mg.addColorStop(1, '#121728');
      g.fillStyle = mg;
      g.fillRect(mx, mb - mh, mw, mh + 620);
      g.fillStyle = 'rgba(255,255,255,.16)';
      g.fillRect(mx, mb - mh, mw, 6);
      this._windowGrid(g, mx + 12, mb - mh + 20, mw - 24, Math.min(420, mh - 34), 4, 9, m * 5 + 3, 'rgba(150,175,205,.34)');
      if (m % 3 === 0) {
        g.fillStyle = 'rgba(255,92,120,.75)';
        g.fillRect(mx + mw - 34, mb - mh + 98, 22, 62);
        g.fillStyle = 'rgba(255,230,180,.35)';
        g.fillRect(mx + mw - 30, mb - mh + 106, 14, 4);
      }
      if (m % 4 === 1) {
        g.fillStyle = '#20243b';
        g.fillRect(mx + mw * 0.55, mb - mh - 28, 40, 28);
        g.fillStyle = '#3b405a';
        g.fillRect(mx + mw * 0.57, mb - mh - 42, 26, 14);
      }
    }

    // 高空飞艇/无人机，给天际线加尺度参照
    for (var ac = 0; ac < 3; ac++) {
      var ax = -1700 + ac * 1450;
      var ay = -420 - (ac % 2) * 190;
      g.fillStyle = 'rgba(28,34,58,.75)';
      g.beginPath(); g.ellipse(ax, ay, 78, 20, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = 'rgba(255,214,150,.55)';
      g.fillRect(ax - 30, ay - 3, 60, 4);
      g.strokeStyle = 'rgba(28,34,58,.5)'; g.lineWidth = 2;
      g.beginPath(); g.moveTo(ax + 74, ay + 2); g.lineTo(ax + 92, ay + 12); g.stroke();
    }

    g.globalAlpha = 1;

    // 楼谷深处：让背景楼沉下去，前景可站立的楼顶才跳出来
    var voidg = g.createLinearGradient(0, G.GY - 100, 0, G.GY + 980);
    voidg.addColorStop(0, 'rgba(4,6,14,0)');
    voidg.addColorStop(0.08, 'rgba(4,6,14,.74)');
    voidg.addColorStop(0.45, 'rgba(4,6,14,.91)');
    voidg.addColorStop(1, 'rgba(2,3,9,.98)');
    g.fillStyle = voidg;
    g.fillRect(-4200, G.GY - 100, 8400, 1080);

    // 地平线暖光
    var haze = g.createLinearGradient(0, G.GY - 40, 0, G.GY + 380);
    haze.addColorStop(0, 'rgba(240,150,110,0)');
    haze.addColorStop(0.55, 'rgba(220,120,92,.16)');
    haze.addColorStop(1, 'rgba(12,14,26,.35)');
    g.fillStyle = haze;
    g.fillRect(-4200, G.GY - 40, 8400, 440);

    // 下方街道：车道灯带与车流
    g.fillStyle = '#090c16';
    g.fillRect(-4200, G.GY + 470, 8400, 900);
    g.fillStyle = '#1a2030';
    g.fillRect(-4200, G.GY + 470, 8400, 14);
    for (var lane = 0; lane < 3; lane++) {
      var ly = G.GY + 560 + lane * 92;
      for (var ld = -4000; ld < 4000; ld += 120) {
        g.fillStyle = 'rgba(235,190,110,.22)';
        g.fillRect(ld, ly, 58, 3);
      }
      for (var car = 0; car < 14; car++) {
        var cx2 = -3400 + car * 520 + this._seed(car + lane * 20) * 90;
        g.fillStyle = lane % 2 ? 'rgba(255,90,90,.7)' : 'rgba(255,225,170,.75)';
        g.fillRect(cx2, ly - 4, 16, 5);
      }
    }
  },

  drawSkyscraper: function (g, p, idx) {
    var y = G.GY - p.h;
    var w = p.x2 - p.x1;
    var pal = [
      ['#4c5470', '#2a3049', '#141a2d'],
      ['#5a465f', '#33283f', '#19131f'],
      ['#405a66', '#243743', '#101d28']
    ][idx % 3];
    var bottom = G.GY + 980;
    // 前景楼体与背景楼群之间的暗边，明确这是可站立的独立平台
    g.fillStyle = 'rgba(2,4,10,.46)';
    g.fillRect(p.x1 - 18, y - 8, w + 36, bottom - y + 18);
    var bg = g.createLinearGradient(0, y, 0, bottom);
    bg.addColorStop(0, pal[0]);
    bg.addColorStop(0.28, pal[1]);
    bg.addColorStop(1, pal[2]);
    g.fillStyle = bg;
    g.fillRect(p.x1, y + 4, w, bottom - y);
    g.fillStyle = 'rgba(255,255,255,.16)';
    g.fillRect(p.x1, y, w, 5);

    // 中央宽天台：加一道连续的前檐和屋顶设备，视觉上明确是一整块平顶
    if (p.h <= 60 && w > 700) {
      g.fillStyle = '#616a7d';
      g.fillRect(p.x1 - 2, y + 6, w + 4, 22);
      g.fillStyle = 'rgba(255,255,255,.14)';
      g.fillRect(p.x1 - 2, y + 6, w + 4, 4);
      g.fillStyle = 'rgba(255,204,135,.55)';
      g.fillRect(p.x1 + 8, y + 26, w - 16, 3);
      // 天台上的检修口/通风箱，落在边缘不挡战斗
      g.fillStyle = '#29303e';
      g.fillRect(p.x1 + 54, y - 18, 58, 18);
      g.fillRect(p.x2 - 112, y - 16, 48, 16);
      g.fillStyle = '#4b5568';
      g.fillRect(p.x1 + 60, y - 13, 46, 5);
      g.fillRect(p.x2 - 106, y - 12, 36, 5);
    }

    // 退台与立面凹凸：不是一块直筒
    if (w > 260) {
      g.fillStyle = 'rgba(255,255,255,.055)';
      g.fillRect(p.x1 + w * 0.14, y + 68, w * 0.10, bottom - y - 80);
      g.fillRect(p.x2 - w * 0.24, y + 122, w * 0.08, bottom - y - 134);
      g.fillStyle = 'rgba(0,0,0,.16)';
      g.fillRect(p.x1 + w * 0.24, y + 68, w * 0.06, bottom - y - 80);
    }
    // 楼层横向腰线
    g.fillStyle = 'rgba(190,200,220,.13)';
    for (var b = 0; b < 5; b++) {
      g.fillRect(p.x1 + 8, y + 96 + b * 92, w - 16, 3);
    }

    // 立面窗与楼层线
    var rows = Math.min(20, Math.max(4, Math.floor((bottom - y - 40) / 54)));
    var cols = Math.max(3, Math.floor(w / 38));
    this._windowGrid(g, p.x1 + 14, y + 28, w - 28, rows * 54, cols, rows, idx * 11 + 7, 'rgba(255,199,116,.85)');
    g.strokeStyle = 'rgba(8,12,22,.24)';
    g.lineWidth = 2;
    for (var r = 1; r < rows; r++) {
      g.beginPath(); g.moveTo(p.x1 + 8, y + 28 + r * 54); g.lineTo(p.x2 - 8, y + 28 + r * 54); g.stroke();
    }

    // 楼体竖向霓虹
    g.fillStyle = idx % 2 ? 'rgba(120,210,255,.34)' : 'rgba(255,150,110,.34)';
    g.fillRect(p.x1 + 3, y + 18, 4, Math.min(420, bottom - y - 30));
    g.fillRect(p.x2 - 7, y + 18, 4, Math.min(420, bottom - y - 30));

    // 屋顶压顶与护栏
    g.fillStyle = '#69718a';
    g.fillRect(p.x1 - 6, y - 5, w + 12, 12);
    g.fillStyle = 'rgba(255,255,255,.22)';
    g.fillRect(p.x1 - 6, y - 5, w + 12, 3);
    g.strokeStyle = 'rgba(210,220,240,.32)';
    g.lineWidth = 2;
    for (var rp = 0; rp < 5; rp++) {
      var px = p.x1 + 14 + rp * (w - 28) / 4;
      g.beginPath(); g.moveTo(px, y - 5); g.lineTo(px, y - 26); g.stroke();
    }
    // 天台护栏：进一步标出可站立屋顶
    g.strokeStyle = 'rgba(255,220,170,.42)'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(p.x1 + 6, y - 26); g.lineTo(p.x2 - 6, y - 26); g.stroke();
    g.fillStyle = 'rgba(255,220,170,.55)';
    for (var rl = 0; rl < 8; rl++) g.fillRect(p.x1 + 8 + rl * (w - 16) / 7, y - 29, 2, 5);

    // 屋顶设备：空调、水塔、天线
    if (w > 180) {
      g.fillStyle = '#2a3040';
      g.fillRect(p.x1 + 22, y - 36, 48, 30);
      g.fillStyle = '#495268';
      g.fillRect(p.x1 + 28, y - 31, 36, 8);
      g.fillStyle = 'rgba(255,220,140,.45)';
      g.fillRect(p.x1 + 32, y - 44, 28, 5);
    }
    if (idx % 2 === 0 && w > 240) {
      var tx = p.x2 - 72;
      g.fillStyle = '#3e4656';
      g.fillRect(tx, y - 48, 34, 44);
      g.fillStyle = '#5c6578';
      g.beginPath(); g.ellipse(tx + 17, y - 50, 20, 8, 0, 0, Math.PI * 2); g.fill();
      g.strokeStyle = '#252c3a'; g.lineWidth = 3;
      g.beginPath(); g.moveTo(tx + 6, y - 4); g.lineTo(tx + 6, y); g.moveTo(tx + 28, y - 4); g.lineTo(tx + 28, y); g.stroke();
    }
    if (idx % 3 === 1) {
      g.strokeStyle = '#76809a'; g.lineWidth = 2;
      g.beginPath(); g.moveTo(p.x2 - 28, y - 5); g.lineTo(p.x2 - 28, y - 100); g.stroke();
      g.fillStyle = '#ff6f72';
      g.beginPath(); g.arc(p.x2 - 28, y - 103, 4, 0, Math.PI * 2); g.fill();
    }

    // 屋顶冠部：不同楼型有不同天际线
    if (idx % 3 === 0 && w > 220) {
      g.strokeStyle = '#7a849c'; g.lineWidth = 4;
      g.beginPath(); g.moveTo(p.x1 + w * 0.25, y - 4); g.lineTo(p.x1 + w * 0.25, y - 82); g.stroke();
      g.beginPath(); g.moveTo(p.x2 - w * 0.25, y - 4); g.lineTo(p.x2 - w * 0.25, y - 82); g.stroke();
      g.fillStyle = 'rgba(255,120,120,.8)';
      g.beginPath(); g.arc(p.x1 + w * 0.25, y - 85, 4, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.arc(p.x2 - w * 0.25, y - 85, 4, 0, Math.PI * 2); g.fill();
    } else if (idx % 3 === 1 && w > 260) {
      g.fillStyle = 'rgba(255,196,120,.55)';
      g.strokeStyle = 'rgba(255,196,120,.55)'; g.lineWidth = 3;
      g.beginPath(); g.moveTo(p.x1 + w * 0.5 - 54, y - 4); g.lineTo(p.x1 + w * 0.5, y - 72); g.lineTo(p.x1 + w * 0.5 + 54, y - 4); g.closePath(); g.stroke();
      g.fillStyle = 'rgba(255,196,120,.35)';
      g.beginPath(); g.arc(p.x1 + w * 0.5, y - 78, 5, 0, Math.PI * 2); g.fill();
    }

    // 中央塔楼停机坪
    if (p.h > 360 && w > 250) {
      g.strokeStyle = 'rgba(255,240,190,.65)'; g.lineWidth = 3;
      g.beginPath(); g.ellipse(p.x1 + w / 2, y + 8, Math.min(74, w * 0.22), 18, 0, 0, Math.PI * 2); g.stroke();
      g.strokeStyle = 'rgba(255,240,190,.45)'; g.lineWidth = 2;
      g.beginPath(); g.moveTo(p.x1 + w / 2 - 14, y - 1); g.lineTo(p.x1 + w / 2 - 14, y + 17); g.moveTo(p.x1 + w / 2 + 14, y - 1); g.lineTo(p.x1 + w / 2 + 14, y + 17); g.stroke();
    }

  },

  drawLedge: function (g, p, idx) {
    var y = G.GY - p.h;
    var w = p.x2 - p.x1;
    // 连接主楼的钢架
    g.strokeStyle = 'rgba(120,130,150,.45)'; g.lineWidth = 7;
    g.beginPath(); g.moveTo(p.x1, y + 4); g.lineTo(p.x2, y + 4); g.stroke();
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(p.x1 + 12, y + 4); g.lineTo(p.x1 + 38, y + 96);
    g.moveTo(p.x2 - 12, y + 4); g.lineTo(p.x2 - 38, y + 96);
    g.stroke();
    g.fillStyle = '#4a5268';
    g.fillRect(p.x1, y, w, 14);
    g.fillStyle = 'rgba(255,255,255,.25)';
    g.fillRect(p.x1, y, w, 4);
    // 空调外机与警示条
    g.fillStyle = '#29303e';
    g.fillRect(p.x1 + 18, y - 28, 46, 26);
    g.fillStyle = '#596274';
    g.fillRect(p.x1 + 24, y - 23, 34, 7);
    g.fillStyle = 'rgba(255,190,90,.7)';
    g.fillRect(p.x2 - 38, y + 2, 22, 4);
    g.strokeStyle = 'rgba(255,220,170,.55)'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(p.x1 + 6, y - 22); g.lineTo(p.x2 - 6, y - 22); g.stroke();
    g.fillStyle = 'rgba(255,220,170,.55)';
    for (var rr = 0; rr < 5; rr++) g.fillRect(p.x1 + 8 + rr * (w - 16) / 4, y - 25, 2, 5);
    g.fillStyle = 'rgba(20,24,34,.9)';
    g.fillRect(p.x2 - 46, y - 42, 28, 36);
  },

  drawCityGap: function (g, map) {
    // 两栋窄天台之间的中央断口：下面是雾化的无底街谷
    var l = -218, r = 218, top = G.GY - 70;
    var vg = g.createLinearGradient(0, top, 0, G.GY + 900);
    vg.addColorStop(0, 'rgba(3,5,12,0)');
    vg.addColorStop(0.16, 'rgba(3,5,12,.48)');
    vg.addColorStop(0.55, 'rgba(2,3,9,.78)');
    vg.addColorStop(1, 'rgba(1,2,7,.92)');
    g.fillStyle = vg;
    g.fillRect(l, top, r - l, G.GY + 900 - top);
    // 断口内部的远处街灯与车流：有深度，不是一块纯黑矩形
    for (var i = 0; i < 7; i++) {
      var gy = G.GY + 170 + i * 92;
      g.fillStyle = 'rgba(255,190,120,' + (0.10 + i * 0.018).toFixed(3) + ')';
      g.fillRect(l + 24 + (i % 3) * 56, gy, 34, 2);
    }
    for (var k = 0; k < 4; k++) {
      g.fillStyle = 'rgba(130,155,190,' + (0.045 + k * 0.012).toFixed(3) + ')';
      g.beginPath(); g.ellipse(-100 + k * 78, G.GY + 220 + k * 58, 130, 20, 0, 0, Math.PI * 2); g.fill();
    }
    // 断口两侧的竖向雾，软掉硬边
    var lf = g.createLinearGradient(l, 0, l + 56, 0);
    lf.addColorStop(0, 'rgba(3,5,12,.8)'); lf.addColorStop(1, 'rgba(3,5,12,0)');
    g.fillStyle = lf; g.fillRect(l - 6, top, 62, G.GY + 900 - top);
    var rf = g.createLinearGradient(r, 0, r - 56, 0);
    rf.addColorStop(0, 'rgba(3,5,12,.8)'); rf.addColorStop(1, 'rgba(3,5,12,0)');
    g.fillStyle = rf; g.fillRect(r - 56, top, 62, G.GY + 900 - top);
    // 上沿薄雾
    for (var m = 0; m < 4; m++) {
      g.fillStyle = 'rgba(180,195,220,' + (0.04 + m * 0.012).toFixed(3) + ')';
      g.beginPath();
      g.ellipse(-95 + m * 72, top + 26 + (m % 2) * 24, 110, 14, 0, 0, Math.PI * 2);
      g.fill();
    }
  },

  drawCitySigns: function (g, map) {
    var labels = ['夜城', '基战', '不夜', '天台'];
    for (var i = 0; i < map.platforms.length; i++) {
      var p = map.platforms[i];
      if (p.kind !== 'roof' || p.h < 100) continue;
      var w = p.x2 - p.x1;
      var y = G.GY - p.h;
      var sw = Math.min(142, Math.max(96, w * 0.30));
      var sh = 68;
      var sx = p.x1 + (w - sw) * 0.50;
      if (sx + sw > p.x2 - 14) sx = p.x2 - 14 - sw;
      if (sx < p.x1 + 14) sx = p.x1 + 14;
      // 只画完整落在当前镜头内的牌子，避免屏幕边缘裁切
      if (typeof Game !== 'undefined' && Game.smashCam) {
        var z = Game.smashCam.zoom || 0.6;
        var half = (G.W / 2) / z;
        var vl = Game.smashCam.x - half, vr = Game.smashCam.x + half;
        if (sx < vl + 10 || sx + sw > vr - 10) continue;
      }
      var col = i % 2 ? '#ffb15f' : '#65d6ff';
      var txt = p.h > 300 ? '夜城' : labels[i % labels.length];
      g.save();
      g.beginPath();
      g.rect(p.x1 + 6, y + 10, w - 12, Math.min(300, G.GY + 900 - y));
      g.clip();
      g.fillStyle = 'rgba(8,12,20,.92)';
      g.fillRect(sx, y + 72, sw, sh);
      g.strokeStyle = col; g.lineWidth = 3;
      g.strokeRect(sx, y + 72, sw, sh);
      g.fillStyle = 'rgba(255,255,255,.10)';
      g.fillRect(sx + 8, y + 78, sw - 16, 4);
      g.fillStyle = col;
      g.font = 'bold 22px "Microsoft YaHei", sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(txt, sx + sw / 2, y + 72 + sh / 2);
      g.fillStyle = 'rgba(110,125,145,.8)';
      g.fillRect(sx + 12, y + 68, 10, 4);
      g.fillRect(sx + sw - 22, y + 68, 10, 4);
      g.restore();
    }
  },

  drawCityFront: function (g, map) {
    // 画面底部的前景楼角，压住街谷，制造纵深
    g.fillStyle = 'rgba(5,8,16,.78)';
    g.beginPath();
    g.moveTo(-1900, G.GY + 760); g.lineTo(-1560, G.GY + 760); g.lineTo(-1470, G.GY + 280); g.lineTo(-1600, G.GY + 280); g.closePath(); g.fill();
    g.beginPath();
    g.moveTo(1560, G.GY + 760); g.lineTo(1900, G.GY + 760); g.lineTo(1600, G.GY + 280); g.lineTo(1470, G.GY + 280); g.closePath(); g.fill();
    g.fillStyle = 'rgba(255,180,110,.22)';
    g.fillRect(-1620, G.GY + 440, 140, 5);
    g.fillRect(1490, G.GY + 500, 140, 5);
  },

  /* ---------- 空岛 ---------- */
  drawSky: function (g, map) {
    var grd = g.createLinearGradient(0, -1200, 0, G.GY + 600);
    grd.addColorStop(0, '#2468bf');
    grd.addColorStop(0.35, '#579ddd');
    grd.addColorStop(0.68, '#a8d9f2');
    grd.addColorStop(1, '#e5f4fb');
    g.fillStyle = grd;
    g.fillRect(-5200, -1400, 10400, 2600);
    // 太阳与光晕
    var sun = g.createRadialGradient(-1050, -640, 10, -1050, -640, 520);
    sun.addColorStop(0, 'rgba(255,248,205,.75)');
    sun.addColorStop(0.35, 'rgba(255,238,180,.18)');
    sun.addColorStop(1, 'rgba(255,240,200,0)');
    g.fillStyle = sun; g.fillRect(-2200, -1400, 3000, 1800);
    g.fillStyle = '#fff4c9';
    g.beginPath(); g.arc(-1050, -640, 66, 0, Math.PI * 2); g.fill();

    // 层云
    for (var i = 0; i < 18; i++) {
      var cx = -3000 + i * 360 + (i % 4) * 90 + G.t * (i % 2 ? 4 : 7);
      var cy = G.GY + 120 + (i % 5) * 72;
      this._cloud(g, cx, cy, 2.3 + (i % 3) * 0.45, 0.42);
    }
    // 远岛
    for (var d = 0; d < 5; d++) {
      this.drawDistantIsland(g, -2400 + d * 1100, G.GY - 90 - (d % 3) * 90, 0.42 + (d % 2) * 0.12);
    }
    // 飞鸟
    g.strokeStyle = 'rgba(35,60,80,.5)'; g.lineWidth = 3;
    for (var b = 0; b < 9; b++) {
      var bx = -1800 + b * 470 + Math.sin(G.t * 0.3 + b) * 20;
      var by = -300 + (b % 4) * 90;
      g.beginPath();
      g.moveTo(bx - 14, by); g.quadraticCurveTo(bx - 5, by - 8, bx, by);
      g.quadraticCurveTo(bx + 5, by - 8, bx + 14, by);
      g.stroke();
    }
    // 悬浮碎岩与风线
    for (var sr = 0; sr < 14; sr++) {
      var sx = -2800 + sr * 430 + this._seed(sr + 80) * 120;
      var sy = -120 + this._seed(sr + 90) * 380;
      var ss = 0.35 + this._seed(sr + 100) * 0.55;
      g.fillStyle = 'rgba(48,58,58,' + (0.18 + this._seed(sr + 110) * 0.15).toFixed(2) + ')';
      g.beginPath();
      g.moveTo(sx - 28 * ss, sy); g.lineTo(sx + 22 * ss, sy - 8 * ss); g.lineTo(sx + 8 * ss, sy + 20 * ss); g.lineTo(sx - 18 * ss, sy + 14 * ss); g.closePath(); g.fill();
    }
    g.strokeStyle = 'rgba(255,255,255,.18)'; g.lineWidth = 2;
    for (var wl = 0; wl < 9; wl++) {
      var wx2 = -2200 + wl * 560;
      var wy2 = -300 + (wl % 3) * 120;
      g.beginPath(); g.moveTo(wx2, wy2); g.quadraticCurveTo(wx2 + 70, wy2 - 10, wx2 + 150, wy2 + 2); g.stroke();
    }

    // 热气球
    g.fillStyle = 'rgba(236,120,90,.8)';
    g.beginPath(); g.ellipse(1380, -360, 46, 58, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = 'rgba(255,214,150,.9)';
    g.beginPath(); g.ellipse(1380, -360, 32, 42, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#54402e';
    g.fillRect(1374, -294, 12, 22);
  },

  drawDistantIsland: function (g, x, y, s) {
    g.save(); g.translate(x, y); g.scale(s, s);
    g.fillStyle = 'rgba(78,108,92,.55)';
    g.beginPath();
    g.moveTo(-150, 0); g.quadraticCurveTo(-110, -34, 0, -36); g.quadraticCurveTo(120, -34, 160, 0);
    g.lineTo(92, 88); g.lineTo(38, 62); g.lineTo(-18, 118); g.lineTo(-62, 64); g.lineTo(-126, 102); g.closePath();
    g.fill();
    g.strokeStyle = 'rgba(230,245,250,.3)'; g.lineWidth = 3;
    g.beginPath(); g.moveTo(-120, 0); g.lineTo(130, 0); g.stroke();
    g.restore();
  },

  drawIsland: function (g, p, idx) {
    var y = G.GY - p.h;
    var w = p.x2 - p.x1;
    var mid = p.x1 + w / 2;
    // 岩层
    var rock = g.createLinearGradient(0, y + 12, 0, y + 210);
    rock.addColorStop(0, '#66705c');
    rock.addColorStop(0.28, '#4d5348');
    rock.addColorStop(1, '#262b2a');
    g.fillStyle = rock;
    g.beginPath();
    g.moveTo(p.x1 + 8, y + 8);
    g.lineTo(p.x2 - 8, y + 8);
    g.lineTo(p.x2 - 24, y + 62);
    g.lineTo(p.x2 - 82, y + 96);
    g.lineTo(p.x2 - 130, y + 178);
    g.lineTo(mid + 40, y + 208);
    g.lineTo(mid - 30, y + 154);
    g.lineTo(p.x1 + 70, y + 182);
    g.lineTo(p.x1 + 26, y + 80);
    g.closePath();
    g.fill();
    // 岩壁层理
    g.strokeStyle = 'rgba(20,24,22,.35)'; g.lineWidth = 3;
    for (var l = 0; l < 4; l++) {
      g.beginPath();
      g.moveTo(p.x1 + 34 + l * 16, y + 34 + l * 34);
      g.quadraticCurveTo(mid, y + 58 + l * 30, p.x2 - 36 - l * 12, y + 28 + l * 38);
      g.stroke();
    }
    // 草皮顶
    var grass = g.createLinearGradient(0, y - 8, 0, y + 18);
    grass.addColorStop(0, '#b9dd79');
    grass.addColorStop(0.55, '#72a85b');
    grass.addColorStop(1, '#416b49');
    g.fillStyle = grass;
    g.beginPath();
    g.moveTo(p.x1, y + 14);
    g.quadraticCurveTo(p.x1 + 12, y - 8, p.x1 + 36, y - 8);
    g.lineTo(p.x2 - 36, y - 8);
    g.quadraticCurveTo(p.x2 - 10, y - 8, p.x2, y + 14);
    g.lineTo(p.x2 - 10, y + 20);
    g.lineTo(p.x1 + 10, y + 20);
    g.closePath();
    g.fill();
    g.fillStyle = 'rgba(255,255,255,.22)';
    g.fillRect(p.x1 + 20, y - 8, w - 40, 3);
    // 草叶
    g.strokeStyle = 'rgba(200,225,135,.6)'; g.lineWidth = 2;
    for (var t = 0; t < 14; t++) {
      var gx = p.x1 + 18 + (t * 37 % Math.max(20, w - 36));
      g.beginPath(); g.moveTo(gx, y + 2); g.lineTo(gx + (t % 2 ? 5 : -5), y - 8); g.stroke();
    }
    // 岛边藤蔓
    g.strokeStyle = 'rgba(72,102,62,.7)'; g.lineWidth = 2;
    for (var v = 0; v < 3; v++) {
      var vx = p.x1 + 28 + v * 43;
      g.beginPath(); g.moveTo(vx, y + 20); g.quadraticCurveTo(vx - 8, y + 58, vx + 4, y + 96); g.stroke();
    }
    // 小树或旗
    if (w > 300) {
      this.drawTree(g, p.x2 - 70, y + 2, 0.9);
      // 小石灯
      g.fillStyle = '#5d615d';
      g.fillRect(p.x1 + 52, y - 24, 18, 24);
      g.fillStyle = '#ffe7ad';
      g.beginPath(); g.arc(p.x1 + 61, y - 28, 5, 0, Math.PI * 2); g.fill();
    } else {
      this.drawTree(g, p.x1 + w / 2, y + 2, 0.65);
    }
    // 中心岛小瀑布
    if (idx === 0) {
      var wx = p.x1 + w * 0.23;
      var wg = g.createLinearGradient(0, y + 18, 0, y + 230);
      wg.addColorStop(0, 'rgba(210,245,255,.82)');
      wg.addColorStop(0.55, 'rgba(138,210,240,.45)');
      wg.addColorStop(1, 'rgba(190,235,255,0)');
      g.fillStyle = wg;
      g.fillRect(wx, y + 16, 22, 214);
      g.fillStyle = 'rgba(235,250,255,.35)';
      g.beginPath(); g.ellipse(wx + 26, y + 230, 50, 16, 0, 0, Math.PI * 2); g.fill();
    }
  },

  drawTree: function (g, x, y, s) {
    g.save(); g.translate(x, y); g.scale(s, s);
    g.fillStyle = '#5a4029';
    g.fillRect(-5, -34, 10, 36);
    var crown = ['#42764c', '#5b9a5b', '#7bb66b'];
    for (var i = 0; i < 3; i++) {
      g.fillStyle = crown[i];
      g.beginPath(); g.arc(-14 + i * 14, -42 - (i % 2) * 12, 22 - i * 3, 0, Math.PI * 2); g.fill();
    }
    g.fillStyle = 'rgba(255,255,255,.16)';
    g.beginPath(); g.arc(-4, -58, 12, 0, Math.PI * 2); g.fill();
    g.restore();
  },

  drawSkyFront: function (g, map) {
    // 前景云带与流动雾，增加浮空层次（缓慢横移 + 呼吸透明度）
    for (var i = 0; i < 9; i++) {
      var mx = -2600 + i * 700 + Math.sin(G.t * 0.22 + i) * 110;
      var my = G.GY + 310 + (i % 3) * 52;
      var ma = 0.13 + 0.07 * (0.5 + 0.5 * Math.sin(G.t * 0.7 + i * 1.7));
      this._cloud(g, mx, my, 3.1 + (i % 2) * 0.8, ma);
    }
    // 岛腰间的薄雾
    g.save();
    for (var b = 0; b < 5; b++) {
      var bx = -2000 + b * 1000 + Math.sin(G.t * 0.16 + b) * 160;
      var by = G.GY - 30 + (b % 2) * 120;
      g.globalAlpha = 0.055 + 0.05 * (0.5 + 0.5 * Math.sin(G.t * 0.45 + b));
      g.fillStyle = '#e8f8ff';
      g.beginPath(); g.ellipse(bx, by, 420, 34, 0, 0, Math.PI * 2); g.fill();
    }
    g.restore();
  },

  /* ---------- 云上飞机 ---------- */
  drawPlane: function (g, map) {
    var grd = g.createLinearGradient(0, -1250, 0, G.GY + 700);
    grd.addColorStop(0, '#103b85');
    grd.addColorStop(0.38, '#347fc6');
    grd.addColorStop(0.72, '#9fd0ec');
    grd.addColorStop(1, '#e6f2f7');
    g.fillStyle = grd;
    g.fillRect(-5200, -1500, 10400, 2800);
    // 高空光晕
    var sun = g.createRadialGradient(1250, -760, 20, 1250, -760, 600);
    sun.addColorStop(0, 'rgba(255,247,200,.45)');
    sun.addColorStop(0.4, 'rgba(255,238,180,.14)');
    sun.addColorStop(1, 'rgba(255,240,200,0)');
    g.fillStyle = sun; g.fillRect(500, -1500, 2600, 1800);
    g.fillStyle = '#fff4cf';
    g.beginPath(); g.arc(1250, -760, 54, 0, Math.PI * 2); g.fill();
    // 云层
    for (var i = 0; i < 20; i++) {
      var cx = -3200 + i * 340 + (i % 4) * 58 + ((G.t * (i % 2 ? 120 : 170)) % 3400);
      if (cx > 3200) cx -= 6800;
      var cy = G.GY + 150 + (i % 5) * 78;
      this._cloud(g, cx, cy, 2.2 + (i % 3) * 0.5, 0.38);
    }
    // 远处航迹云
    g.strokeStyle = 'rgba(255,255,255,.16)'; g.lineWidth = 7;
    for (var k = 0; k < 4; k++) {
      var yy = -360 + k * 150;
      g.beginPath(); g.moveTo(-2900 + k * 240, yy); g.lineTo(-1200 + k * 180, yy - 30); g.stroke();
    }
    // 远处飞鸟
    g.strokeStyle = 'rgba(30,54,76,.35)'; g.lineWidth = 3;
    for (var b = 0; b < 6; b++) {
      var bx = -2200 + b * 580, by = -230 + (b % 3) * 90;
      g.beginPath(); g.moveTo(bx - 12, by); g.quadraticCurveTo(bx - 4, by - 7, bx, by); g.quadraticCurveTo(bx + 4, by - 7, bx + 12, by); g.stroke();
    }
  },

  drawAircraftBackdrop: function (g) {
    var y = G.GY;
    g.save();
    g.globalAlpha = 0.9;
    g.fillStyle = 'rgba(132,153,173,.32)';
    // 一整块机翼阴影，把左右翼和机身接成同一架飞机
    g.beginPath();
    g.moveTo(-1180, y - 8);
    g.lineTo(-430, y - 8);
    g.lineTo(-330, y + 38);
    g.lineTo(-520, y + 38);
    g.closePath(); g.fill();
    g.beginPath();
    g.moveTo(1180, y - 8);
    g.lineTo(430, y - 8);
    g.lineTo(330, y + 38);
    g.lineTo(520, y + 38);
    g.closePath(); g.fill();
    // 机身
    g.beginPath();
    g.moveTo(-640, y + 18);
    g.quadraticCurveTo(-690, y + 112, -580, y + 206);
    g.lineTo(760, y + 206);
    g.quadraticCurveTo(920, y + 120, 860, y + 18);
    g.closePath(); g.fill();
    // 尾翼与垂尾
    g.beginPath();
    g.moveTo(500, y - 220); g.lineTo(750, y - 220); g.lineTo(720, y - 150); g.lineTo(540, y - 150); g.closePath(); g.fill();
    g.beginPath();
    g.moveTo(580, y - 340); g.lineTo(700, y - 340); g.lineTo(720, y - 190); g.lineTo(600, y - 190); g.closePath(); g.fill();
    // 发动机挂架
    g.fillStyle = 'rgba(26,40,56,.6)';
    g.fillRect(-880, y - 40, 112, 66);
    g.fillRect(768, y - 40, 112, 66);
    g.globalAlpha = 1;
    g.strokeStyle = 'rgba(225,236,246,.38)'; g.lineWidth = 3;
    g.beginPath();
    g.moveTo(-1160, y - 6); g.lineTo(-430, y - 6);
    g.moveTo(1160, y - 6); g.lineTo(430, y - 6);
    g.moveTo(-620, y + 18); g.lineTo(860, y + 18);
    g.stroke();
    g.restore();
  },

  drawAirliner: function (g, p, idx) {
    var y = G.GY;
    var w = p.x2 - p.x1;
    var mid = (p.x1 + p.x2) / 2;
    var img = (typeof Sprites !== 'undefined') ? Sprites.get('smash_bomber') : null;
    if (img) {
      var tw = 1240, th = tw * img.height / img.width;
      var deck = th * 0.465;
      // 尾迹与翼下阴影
      g.fillStyle = 'rgba(24,46,62,.13)';
      g.beginPath(); g.ellipse(mid, y + th * 0.74, tw * 0.43, 22, 0, 0, Math.PI * 2); g.fill();
      g.drawImage(img, mid - tw / 2, y - deck, tw, th);
      g.fillStyle = 'rgba(255,216,150,.42)';
      g.fillRect(p.x1 + 92, y - 4, w - 184, 4);
      return;
    }

    // 远侧主翼（后掠，翼根压在机身下）
    var wg = g.createLinearGradient(0, y + 60, 0, y + 210);
    wg.addColorStop(0, '#c0ccd8');
    wg.addColorStop(0.55, '#8798aa');
    wg.addColorStop(1, '#5c6c7e');
    g.fillStyle = wg;
    g.beginPath();
    g.moveTo(p.x1 + 300, y + 62);
    g.lineTo(-1080, y + 168);
    g.lineTo(-980, y + 214);
    g.lineTo(p.x1 + 110, y + 150);
    g.closePath(); g.fill();
    g.beginPath();
    g.moveTo(p.x2 - 300, y + 62);
    g.lineTo(1080, y + 168);
    g.lineTo(980, y + 214);
    g.lineTo(p.x2 - 110, y + 150);
    g.closePath(); g.fill();
    // 翼尖小翼
    g.strokeStyle = '#d7e0e8'; g.lineWidth = 5;
    g.beginPath(); g.moveTo(-1070, y + 174); g.lineTo(-1040, y + 142); g.stroke();
    g.beginPath(); g.moveTo(1070, y + 174); g.lineTo(1040, y + 142); g.stroke();
    // 翼面缝线
    g.strokeStyle = 'rgba(52,70,88,.32)'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(p.x1 + 260, y + 82); g.lineTo(-990, y + 180); g.moveTo(p.x2 - 260, y + 82); g.lineTo(990, y + 180); g.stroke();

    // 翼下发动机
    for (var e = 0; e < 2; e++) {
      var ex = e ? p.x2 - 290 : p.x1 + 290;
      g.fillStyle = '#758394';
      g.beginPath();
      g.moveTo(ex - 66, y + 138); g.lineTo(ex + 66, y + 138);
      g.lineTo(ex + 52, y + 196); g.lineTo(ex - 52, y + 196); g.closePath(); g.fill();
      g.fillStyle = '#263543';
      g.beginPath(); g.ellipse(ex - 66, y + 166, 17, 32, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#718293';
      g.beginPath(); g.ellipse(ex - 66, y + 166, 10, 23, 0, 0, Math.PI * 2); g.fill();
      g.strokeStyle = '#354554'; g.lineWidth = 2;
      for (var fb = 0; fb < 10; fb++) {
        var fa = fb / 10 * Math.PI * 2;
        g.beginPath(); g.moveTo(ex - 66, y + 166); g.lineTo(ex - 66 + Math.cos(fa) * 10, y + 166 + Math.sin(fa) * 22); g.stroke();
      }
      g.fillStyle = 'rgba(255,155,90,.7)';
      g.beginPath(); g.ellipse(ex + 58, y + 168, 10, 24, 0, 0, Math.PI * 2); g.fill();
      g.strokeStyle = 'rgba(52,70,88,.42)'; g.lineWidth = 2;
      g.beginPath(); g.moveTo(ex - 46, y + 158); g.lineTo(ex + 46, y + 158); g.stroke();
    }

    // 机身：尖机头 + 长尾锥
    var body = g.createLinearGradient(0, y, 0, y + 250);
    body.addColorStop(0, '#f5f8fb');
    body.addColorStop(0.22, '#dce4ec');
    body.addColorStop(0.62, '#aab7c6');
    body.addColorStop(1, '#616f7e');
    g.fillStyle = body;
    g.beginPath();
    g.moveTo(p.x1 + 128, y - 3);
    g.lineTo(p.x2 - 92, y - 3);
    g.quadraticCurveTo(p.x2 + 140, y + 92, p.x2 - 18, y + 218);
    g.lineTo(p.x2 - 142, y + 246);
    g.quadraticCurveTo(p.x1 + 120, y + 242, p.x1 + 16, y + 184);
    g.quadraticCurveTo(p.x1 - 180, y + 116, p.x1 + 44, y + 42);
    g.quadraticCurveTo(p.x1 + 74, y + 4, p.x1 + 128, y - 3);
    g.closePath(); g.fill();
    // 机头高光 / 驾驶舱
    g.fillStyle = 'rgba(255,255,255,.28)';
    g.beginPath();
    g.moveTo(p.x1 + 92, y + 8); g.quadraticCurveTo(p.x1 - 78, y + 68, p.x1 + 22, y + 146);
    g.quadraticCurveTo(p.x1 + 76, y + 94, p.x1 + 122, y + 34); g.closePath(); g.fill();
    g.fillStyle = '#1d3549';
    g.beginPath(); g.ellipse(p.x1 + 92, y + 52, 46, 25, -0.12, 0, Math.PI * 2); g.fill();
    g.fillStyle = 'rgba(156,224,255,.42)';
    g.beginPath(); g.ellipse(p.x1 + 80, y + 46, 27, 13, -0.12, 0, Math.PI * 2); g.fill();
    g.fillStyle = 'rgba(255,255,255,.32)';
    g.beginPath(); g.ellipse(p.x1 + 78, y + 42, 12, 5, -0.12, 0, Math.PI * 2); g.fill();

    // 客舱窗、舱门、腰线
    g.fillStyle = '#29475f';
    for (var ww = 0; ww < 13; ww++) g.fillRect(p.x1 + 212 + ww * 62, y + 52, 24, 16);
    g.fillStyle = 'rgba(228,80,70,.92)';
    g.fillRect(p.x1 + 142, y + 112, w - 272, 16);
    g.fillStyle = 'rgba(255,255,255,.34)';
    g.fillRect(p.x1 + 142, y + 112, w - 272, 4);
    g.strokeStyle = 'rgba(62,86,108,.62)'; g.lineWidth = 2;
    g.strokeRect(p.x1 + 340, y + 78, 30, 60);
    g.strokeRect(p.x1 + 684, y + 78, 30, 60);
    g.fillStyle = 'rgba(52,72,92,.36)';
    for (var rv = 0; rv < 18; rv++) g.fillRect(p.x1 + 140 + rv * 45, y + 200, 3, 3);

    // 尾锥与后掠垂尾
    g.fillStyle = '#93a2b2';
    g.beginPath();
    g.moveTo(p.x2 - 260, y + 8); g.lineTo(p.x2 - 66, y + 2);
    g.lineTo(p.x2 + 90, y - 236); g.lineTo(p.x2 - 46, y - 236);
    g.closePath(); g.fill();
    g.fillStyle = 'rgba(255,255,255,.22)';
    g.beginPath(); g.moveTo(p.x2 - 220, y + 2); g.lineTo(p.x2 - 46, y - 224); g.lineTo(p.x2 - 6, y - 224); g.closePath(); g.fill();
    g.fillStyle = 'rgba(226,80,70,.95)';
    g.fillRect(p.x2 - 120, y - 214, 156, 12);
    // 水平尾翼
    g.fillStyle = '#93a2b2';
    g.beginPath();
    g.moveTo(p.x2 - 170, y + 20); g.lineTo(p.x2 + 210, y + 20);
    g.lineTo(p.x2 + 164, y + 58); g.lineTo(p.x2 - 128, y + 58); g.closePath(); g.fill();

    // 站立平台边线
    g.fillStyle = 'rgba(255,216,150,.96)';
    g.fillRect(p.x1 + 126, y - 6, w - 220, 6);
    g.fillStyle = 'rgba(255,255,255,.3)';
    g.fillRect(p.x1 + 126, y - 3, w - 220, 2);
  },

  drawFighter: function (g, p, idx) {
    var y = G.GY - p.h;
    var w = p.x2 - p.x1;
    var mid = (p.x1 + p.x2) / 2;
    var dir = p.dir || 1;
    var fimg = (typeof Sprites !== 'undefined') ? Sprites.get('smash_fighter') : null;
    if (fimg) {
      var tw = 360, th = tw * fimg.height / fimg.width;
      var deck = th * 0.21;
      // 尾迹
      g.strokeStyle = 'rgba(240,250,255,.20)'; g.lineWidth = 3;
      g.beginPath(); g.moveTo(mid + w / 2 + 18, y + 18); g.lineTo(mid + w / 2 + 190, y + 18); g.stroke();
      var fl = 0.5 + 0.5 * Math.sin(G.t * 18 + idx * 2.1);
      g.strokeStyle = 'rgba(205,235,255,' + (0.10 + fl * 0.16).toFixed(3) + ')'; g.lineWidth = 2;
      g.beginPath(); g.moveTo(mid + w / 2 + 24, y + 24); g.lineTo(mid + w / 2 + 250 + fl * 70, y + 24); g.stroke();
      g.drawImage(fimg, mid - tw / 2, y - deck, tw, th);
      g.fillStyle = 'rgba(255,216,150,.38)';
      g.fillRect(p.x1 + 18, y - 3, w - 36, 3);
      return;
    }
    g.save();
    g.translate(mid, y);
    g.scale(dir, 1);
    // 尾迹
    g.strokeStyle = 'rgba(255,255,255,.20)'; g.lineWidth = 4;
    g.beginPath(); g.moveTo(w / 2 + 20, 2); g.lineTo(w / 2 + 220, 2); g.stroke();
    g.strokeStyle = 'rgba(210,235,250,.11)'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(w / 2 + 20, -10); g.lineTo(w / 2 + 180, -10); g.stroke();
    // 三角翼
    var wing = g.createLinearGradient(0, -20, 0, 70);
    wing.addColorStop(0, '#d4dde7');
    wing.addColorStop(1, '#6f7e90');
    g.fillStyle = wing;
    g.beginPath();
    g.moveTo(-18, 16); g.lineTo(-w / 2 + 18, 58);
    g.lineTo(-w / 2 + 66, 70); g.lineTo(44, 38); g.lineTo(96, 22); g.lineTo(44, 12); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(50,68,86,.4)'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(-10, 24); g.lineTo(-w / 2 + 48, 58); g.moveTo(10, 26); g.lineTo(86, 24); g.stroke();
    // 翼下导弹
    g.fillStyle = '#445465';
    g.fillRect(-w / 2 + 54, 50, 58, 5);
    g.fillRect(22, 54, 44, 5);
    // 机身：俯视，尖机头
    var body = g.createLinearGradient(0, -8, 0, 44);
    body.addColorStop(0, '#eef4f8');
    body.addColorStop(0.5, '#c4d0dc');
    body.addColorStop(1, '#6b7a8c');
    g.fillStyle = body;
    g.beginPath();
    g.moveTo(-w / 2, 2);
    g.quadraticCurveTo(-w / 2 + 50, -10, -w / 2 + 96, -10);
    g.lineTo(w / 2 - 30, -8);
    g.quadraticCurveTo(w / 2 + 20, 14, w / 2 - 28, 36);
    g.lineTo(-w / 2 + 96, 40);
    g.quadraticCurveTo(-w / 2 + 44, 24, -w / 2, 2);
    g.closePath(); g.fill();
    // 座舱
    g.fillStyle = '#173449';
    g.beginPath(); g.ellipse(-w / 2 + 86, 2, 33, 13, -0.10, 0, Math.PI * 2); g.fill();
    g.fillStyle = 'rgba(160,225,255,.48)';
    g.beginPath(); g.ellipse(-w / 2 + 78, -2, 19, 6, -0.10, 0, Math.PI * 2); g.fill();
    g.strokeStyle = 'rgba(50,70,90,.55)'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(-w / 2 + 52, 22); g.lineTo(w / 2 - 46, 22); g.stroke();
    // 双垂尾
    g.fillStyle = '#8e9dab';
    g.beginPath(); g.moveTo(w / 2 - 70, 12); g.lineTo(w / 2 - 24, 12); g.lineTo(w / 2 - 46, -44); g.lineTo(w / 2 - 74, -40); g.closePath(); g.fill();
    g.beginPath(); g.moveTo(w / 2 - 24, 12); g.lineTo(w / 2 - 2, 12); g.lineTo(w / 2 - 2, -36); g.lineTo(w / 2 - 28, -40); g.closePath(); g.fill();
    // 尾焰
    g.fillStyle = '#263847';
    g.beginPath(); g.ellipse(w / 2 - 30, 26, 9, 13, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = 'rgba(255,160,90,.8)';
    g.beginPath(); g.ellipse(w / 2 - 27, 26, 5, 9, 0, 0, Math.PI * 2); g.fill();
    // 红色识别带与平台边线
    g.fillStyle = 'rgba(226,80,70,.9)';
    g.fillRect(-w / 2 + 96, 18, w - 190, 5);
    g.fillStyle = 'rgba(255,216,150,.96)';
    g.fillRect(-w / 2 + 18, -4, w - 36, 4);
    g.restore();
  },

  drawPlanePart: function (g, p, idx) {
    var y = G.GY - p.h;
    var w = p.x2 - p.x1;
    if (p.kind === 'wing' || p.kind === 'flap') {
      // 翼根整流罩：把翼面接到机身上，不再像独立机翼
      if (p.kind === 'wing') {
        var inward = p.x1 < 0 ? 1 : -1;
        var rootX = p.x1 < 0 ? p.x2 : p.x1;
        g.fillStyle = '#b7c4d2';
        g.beginPath();
        g.moveTo(rootX - inward * 8, y + 2);
        g.lineTo(rootX + inward * 74, y + 2);
        g.lineTo(rootX + inward * 54, G.GY + 12);
        g.lineTo(rootX - inward * 30, G.GY + 12);
        g.closePath(); g.fill();
        g.fillStyle = 'rgba(255,255,255,.28)';
        g.fillRect(rootX + inward * 8, y + 4, 38, 4);
      }
      var wing = g.createLinearGradient(0, y, 0, y + 54);
      wing.addColorStop(0, '#e4e9ef');
      wing.addColorStop(0.55, '#aeb9c8');
      wing.addColorStop(1, '#6f7e91');
      g.fillStyle = wing;
      g.beginPath();
      g.moveTo(p.x1 + 20, y);
      g.lineTo(p.x2 - 18, y);
      g.lineTo(p.x2 - 50, y + 42);
      g.lineTo(p.x1 + 62, y + 42);
      g.closePath(); g.fill();
      g.strokeStyle = 'rgba(40,55,72,.55)'; g.lineWidth = 3;
      g.beginPath(); g.moveTo(p.x1 + 22, y + 2); g.lineTo(p.x2 - 20, y + 2); g.stroke();
      // 机翼面板线
      g.strokeStyle = 'rgba(68,86,106,.35)'; g.lineWidth = 2;
      for (var l = 1; l < 4; l++) {
        g.beginPath(); g.moveTo(p.x1 + 20 + w * l / 4, y + 6); g.lineTo(p.x1 + 20 + w * l / 4, y + 38); g.stroke();
      }
      // 襟翼 / 翼尖灯
      g.fillStyle = idx % 2 ? '#ff6a6a' : '#67e6c2';
      g.fillRect(p.x2 - 24, y + 8, 10, 8);
      if (p.kind === 'wing') {
        // 翼下发动机
        g.fillStyle = '#6b7788';
        g.beginPath(); g.roundRect ? g.roundRect(p.x1 + w * 0.56, y + 34, 92, 34, 12) : g.rect(p.x1 + w * 0.56, y + 34, 92, 34); g.fill();
        g.fillStyle = '#2e3642';
        g.beginPath(); g.arc(p.x1 + w * 0.56 + 92, y + 51, 16, 0, Math.PI * 2); g.fill();
        g.fillStyle = 'rgba(255,190,120,.35)';
        g.beginPath(); g.arc(p.x1 + w * 0.56 + 92, y + 51, 9, 0, Math.PI * 2); g.fill();
      }
      return;
    }
    if (p.kind === 'body') {
      if (p.h === 0) {
        // 主机身
        var body = g.createLinearGradient(0, y, 0, y + 210);
        body.addColorStop(0, '#eef3f7');
        body.addColorStop(0.25, '#cbd4df');
        body.addColorStop(0.72, '#8e9bab');
        body.addColorStop(1, '#5b6879');
        g.fillStyle = body;
        g.beginPath();
        g.moveTo(p.x1 + 28, y - 4);
        g.lineTo(p.x2 - 42, y - 4);
        g.quadraticCurveTo(p.x2 + 26, y + 90, p.x2 - 64, y + 208);
        g.lineTo(p.x1 + 92, y + 208);
        g.quadraticCurveTo(p.x1 - 20, y + 104, p.x1 + 28, y - 4);
        g.closePath(); g.fill();
        // 机头锥
        g.fillStyle = '#c9d4df';
        g.beginPath();
        g.moveTo(p.x1 + 92, y);
        g.quadraticCurveTo(p.x1 - 74, y + 30, p.x1 - 52, y + 92);
        g.quadraticCurveTo(p.x1 + 6, y + 150, p.x1 + 96, y + 166);
        g.closePath(); g.fill();
        g.fillStyle = 'rgba(255,255,255,.25)';
        g.beginPath(); g.moveTo(p.x1 + 74, y + 6); g.lineTo(p.x1 - 42, y + 38); g.lineTo(p.x1 + 4, y + 46); g.closePath(); g.fill();
        // 机头驾驶舱
        g.fillStyle = '#25384c';
        g.beginPath(); g.ellipse(p.x1 + 92, y + 48, 30, 20, -0.22, 0, Math.PI * 2); g.fill();
        g.fillStyle = 'rgba(155,220,255,.45)';
        g.beginPath(); g.ellipse(p.x1 + 88, y + 43, 18, 10, -0.22, 0, Math.PI * 2); g.fill();
        // 客舱窗
        g.fillStyle = '#26445c';
        for (var ww = 0; ww < 11; ww++) {
          g.fillRect(p.x1 + 160 + ww * 62, y + 44, 22, 15);
        }
        // 腰线
        g.fillStyle = 'rgba(230,90,80,.9)';
        g.fillRect(p.x1 + 34, y + 96, w - 76, 16);
        g.fillStyle = 'rgba(255,255,255,.32)';
        g.fillRect(p.x1 + 34, y + 96, w - 76, 4);
        // 舱门
        g.strokeStyle = 'rgba(70,90,110,.55)'; g.lineWidth = 2;
        g.strokeRect(p.x1 + 320, y + 70, 28, 54);
        g.strokeRect(p.x1 + 660, y + 70, 28, 54);
        // 机身铆钉
        g.fillStyle = 'rgba(55,70,86,.35)';
        for (var rv = 0; rv < 18; rv++) g.fillRect(p.x1 + 86 + rv * 52, y + 174, 3, 3);
      } else {
        // 机翼上方的发动机短舱：厚挂架接回机身，不再是漂浮椭圆
        var pod = g.createLinearGradient(0, y, 0, y + 100);
        pod.addColorStop(0, '#f1f5f8');
        pod.addColorStop(0.35, '#c4cfda');
        pod.addColorStop(1, '#657485');
        g.fillStyle = pod;
        g.beginPath();
        g.moveTo(p.x1 + 16, y + 2); g.lineTo(p.x2 - 16, y + 2);
        g.lineTo(p.x2 - 4, y + 58); g.lineTo(p.x2 - 22, y + 96);
        g.lineTo(p.x1 + 22, y + 96); g.lineTo(p.x1 + 4, y + 58); g.closePath(); g.fill();
        // 进气口 / 风扇
        g.fillStyle = '#283644';
        g.beginPath(); g.ellipse(p.x1 + 30, y + 48, 18, 33, 0, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#7c8b9a';
        g.beginPath(); g.ellipse(p.x1 + 30, y + 48, 11, 24, 0, 0, Math.PI * 2); g.fill();
        g.strokeStyle = '#394756'; g.lineWidth = 2;
        for (var fb = 0; fb < 8; fb++) {
          var fa = fb / 8 * Math.PI * 2;
          g.beginPath(); g.moveTo(p.x1 + 30, y + 48); g.lineTo(p.x1 + 30 + Math.cos(fa) * 18, y + 48 + Math.sin(fa) * 31); g.stroke();
        }
        g.fillStyle = '#33404c';
        g.beginPath(); g.ellipse(p.x2 - 26, y + 52, 12, 28, 0, 0, Math.PI * 2); g.fill();
        g.fillStyle = 'rgba(255,160,95,.55)';
        g.beginPath(); g.ellipse(p.x2 - 24, y + 54, 7, 20, 0, 0, Math.PI * 2); g.fill();
        // 短舱红色腰线、铆钉
        g.fillStyle = 'rgba(226,82,72,.9)';
        g.fillRect(p.x1 + 18, y + 70, w - 36, 7);
        g.fillStyle = 'rgba(50,65,80,.4)';
        for (var pd = 0; pd < 6; pd++) g.fillRect(p.x1 + 45 + pd * 28, y + 82, 3, 3);
        // 厚挂架
        g.fillStyle = '#596878';
        g.beginPath();
        g.moveTo(p.x1 + 46, y + 94); g.lineTo(p.x1 + 66, y + 94);
        g.lineTo(p.x1 + 86, G.GY + 20); g.lineTo(p.x1 + 32, G.GY + 20); g.closePath(); g.fill();
        g.fillStyle = 'rgba(255,255,255,.18)';
        g.fillRect(p.x1 + 44, y + 96, 18, 4);
      }
      return;
    }
    if (p.kind === 'tail') {
      // 尾段：细尾梁接机身，水平尾翼在顶端
      g.fillStyle = '#8d9caa';
      g.beginPath();
      g.moveTo(450, G.GY + 24); g.lineTo(486, G.GY - 36);
      g.lineTo(p.x1 + 18, y + 2); g.lineTo(p.x2 - 16, y + 2);
      g.lineTo(p.x2 + 26, G.GY + 24); g.closePath(); g.fill();
      g.fillStyle = 'rgba(255,255,255,.18)';
      g.beginPath(); g.moveTo(462, G.GY + 16); g.lineTo(500, G.GY - 24); g.lineTo(p.x1 + 52, y + 6); g.lineTo(p.x1 + 16, y + 6); g.closePath(); g.fill();
      g.fillStyle = '#b7c4d2';
      g.beginPath();
      g.moveTo(p.x1, y + 2); g.lineTo(p.x2, y + 2);
      g.lineTo(p.x2 - 26, y + 44); g.lineTo(p.x1 + 22, y + 44); g.closePath(); g.fill();
      g.fillStyle = 'rgba(255,255,255,.30)';
      g.fillRect(p.x1 + 12, y + 4, p.x2 - p.x1 - 24, 4);
      g.strokeStyle = 'rgba(45,60,76,.5)'; g.lineWidth = 3;
      g.beginPath(); g.moveTo(p.x1 + 10, y + 22); g.lineTo(p.x2 - 10, y + 22); g.stroke();
      return;
    }
    if (p.kind === 'fin') {
      // 垂尾：整片垂直安定面从机身尾段升起，顶面可站立
      var fg = g.createLinearGradient(0, y, 0, G.GY + 20);
      fg.addColorStop(0, '#dfe6ee');
      fg.addColorStop(0.42, '#aab7c5');
      fg.addColorStop(1, '#657282');
      g.fillStyle = fg;
      g.beginPath();
      g.moveTo(p.x1 + 10, y + 2); g.lineTo(p.x2 - 10, y + 2);
      g.lineTo(p.x2 + 26, G.GY + 22); g.lineTo(p.x1 - 20, G.GY + 22); g.closePath(); g.fill();
      // 垂尾根部与机身融合
      g.fillStyle = 'rgba(80,96,112,.55)';
      g.beginPath();
      g.moveTo(p.x1 - 26, G.GY + 10); g.lineTo(p.x2 + 24, G.GY + 10);
      g.lineTo(p.x2 + 60, G.GY + 42); g.lineTo(p.x1 - 52, G.GY + 42); g.closePath(); g.fill();
      g.strokeStyle = 'rgba(42,58,74,.42)'; g.lineWidth = 3;
      for (var fl = 0; fl < 3; fl++) {
        var fy = y + 56 + fl * 74;
        g.beginPath(); g.moveTo(p.x1 + 20 - fl * 4, fy); g.lineTo(p.x2 - 20 + fl * 4, fy); g.stroke();
      }
      g.fillStyle = 'rgba(226,82,72,.92)';
      g.fillRect(p.x1 + 20, y + 16, p.x2 - p.x1 - 40, 10);
      g.fillStyle = 'rgba(255,255,255,.35)';
      g.fillRect(p.x1 + 14, y + 2, p.x2 - p.x1 - 28, 4);
      return;
    }

    // 兜底
    g.fillStyle = '#9aa8b8'; g.fillRect(p.x1, y, w, 14);
  },

  drawPlaneFront: function (g, map) {
    // 云从机翼下方掠过
    for (var i = 0; i < 9; i++) {
      this._cloud(g, -2900 + i * 720, G.GY + 390 + (i % 3) * 44, 3.8, 0.24);
    }
    // 速度线
    g.strokeStyle = 'rgba(255,255,255,.18)'; g.lineWidth = 2;
    for (var k = 0; k < 18; k++) {
      var x = -2600 + k * 300 + ((G.t * 520 + k * 77) % 5200);
      if (x > 2600) x -= 5200;
      var y = -300 + (k % 5) * 110;
      var len = 70 + (k % 3) * 46;
      g.strokeStyle = 'rgba(255,255,255,' + (0.10 + (k % 3) * 0.05).toFixed(2) + ')';
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + len, y + 5); g.stroke();
    }
  },

};
