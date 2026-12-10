/* 基战王 · 主流程：五关线性推进
   intro（关卡卡）→ pre（战前剧情）→ approach（走入场地）
   → faceoff（对峙倒计时）→ fight → win → post（战后剧情）→ clear → 下一关
*/
'use strict';

var STAGE_W = 1760;
var TRIGGER_X = 900;
var CAM_LOCK = 0;
var ENEMY_SPAWN = 1450;
var ENEMY_STAND = 1080;
var ARENA = [80, 1680];
/* 多人对战可选角色：统一数值 + 禁用剧情召唤/专属技能 */
var BASE_MULTI_ROSTER = [
  { key: 'jimi',       name: '基米',     hp: 999, speed: 380, jump: 980, scale: 0.94, bodyW: 122, spriteH: 210, dmgMul: 1.0, ai: 'balanced' },
  { key: 'maodie',     name: '耄耋老师', hp: 999, speed: 380, jump: 980, scale: 0.94, bodyW: 112, spriteH: 210, dmgMul: 1.0, ai: 'sensei' },
  { key: 'dingdongji', name: '叮咚鸡',   hp: 999, speed: 380, jump: 980, scale: 0.94, bodyW: 108, spriteH: 195, dmgMul: 1.0, ai: 'zoner' },
  { key: 'nilao',      name: '溺捞鼠',   hp: 999, speed: 380, jump: 980, scale: 0.94, bodyW: 124, spriteH: 228, dmgMul: 1.0, ai: 'tank' },
  { key: 'dagoujiao',  name: '大狗嚼',   hp: 999, speed: 380, jump: 980, scale: 0.94, bodyW: 124, spriteH: 190, dmgMul: 1.0, ai: 'brawler' },
  { key: 'dayun',      name: '大运',     hp: 999, speed: 380, jump: 980, scale: 0.94, bodyW: 150, spriteH: 228, dmgMul: 1.0, ai: 'juggernaut' },
  { key: 'wailong',    name: '外星龙',   hp: 999, speed: 380, jump: 980, scale: 0.94, bodyW: 124, spriteH: 218, dmgMul: 1.0, ai: 'aerial' },
  { key: 'yuren',      name: '鱼人众',   hp: 999, speed: 380, jump: 980, scale: 0.94, bodyW: 110, spriteH: 180, dmgMul: 1.0, ai: 'elemental', elem: 'water' },
  { key: 'gushen',     name: '古神',     hp: 999, speed: 380, jump: 980, scale: 0.94, bodyW: 140, spriteH: 236, dmgMul: 1.0, ai: 'boss' },
  { key: 'flisa',      name: '弗利撒',   hp: 999, speed: 380, jump: 980, scale: 0.94, bodyW: 126, spriteH: 216, dmgMul: 1.0, ai: 'duelist' }
];

var MULTI_ROSTER = BASE_MULTI_ROSTER.slice();
var SKIN_DEFS = {
  jiniang:     { key: 'jiniang',     name: '基娘',       hp: 999, speed: 380, jump: 980, scale: 0.94, bodyW: 122, spriteH: 210, dmgMul: 1.0, ai: 'balanced', lookKey: 'jimi' },
  maodie_chan: { key: 'maodie_chan', name: '耄耋老师·娘化', hp: 999, speed: 380, jump: 980, scale: 0.94, bodyW: 112, spriteH: 210, dmgMul: 1.0, ai: 'sensei', lookKey: 'maodie' }
};
function refreshMultiRoster() {
  MULTI_ROSTER.length = 0;
  for (var i = 0; i < BASE_MULTI_ROSTER.length; i++) MULTI_ROSTER.push(BASE_MULTI_ROSTER[i]);
  if (typeof Progress !== 'undefined' && Progress.skins) {
    if (Progress.skins.jiniang) MULTI_ROSTER.push(SKIN_DEFS.jiniang);
    if (Progress.skins.maodie_chan) MULTI_ROSTER.push(SKIN_DEFS.maodie_chan);
  }
}

var DAYUN_LEGEND_LINES = [
  '基米打败了突如其来的大运后，成为了天下无敌',
  '被生养大街上的所有哈基米顶礼膜拜',
  '尊称为基战王',
  '然而未曾想到',
  '有一天',
  '天外来敌'
];

/* 说话人 → 立绘资源。第三方（耄耋老师等）在剧情里开口时也要出图。 */
var PORTRAIT_BY_NAME = {
  '基米': 'jimi_p', '基米（绝育）': 'jimi_p',
  '耄耋老师': 'maodie_p', '叮咚鸡': 'dingdongji_p', '溺捞鼠': 'nilao_p',
  '大狗嚼': 'dagoujiao_p', '大运': 'dayun_p', '外星龙': 'wailong_p',
  '鱼人众': 'yuren_p', '火之鱼人': 'yuren_p', '水之鱼人': 'yuren_p',
  '冰之鱼人': 'yuren_p', '雷之鱼人': 'yuren_p', '草之鱼人': 'yuren_p',
  '风之鱼人': 'yuren_p', '岩之鱼人': 'yuren_p',
  '古神': 'gushen_p', '送葬的弗利撒': 'flisa_p', '帝王': 'flisa_p',
  '讲解石': 'jiangjieshi_p'
};

/* 讲解石陨石：固定落点预警 → 从天而落 → 范围爆炸 */
var Meteors = {
  list: [],
  clear: function () { this.list.length = 0; },
  spawn: function (x, big) {
    this.list.push({
      x: clamp(x, ARENA[0] + 54, ARENA[1] - 54),
      t: 0, warn: big ? 1.45 : 1.15, fall: big ? 0.52 : 0.42,
      r: big ? 104 : 78, dmg: big ? 22 : 15, done: false, big: !!big,
      seed: Math.random() * 6.28
    });
  },
  update: function (dt) {
    var p = Game.player;
    for (var i = this.list.length - 1; i >= 0; i--) {
      var m = this.list[i];
      m.t += dt;
      if (!m.done && m.t >= m.warn + m.fall) {
        m.done = true;
        var hit = p && p.alive && Math.abs(p.x - m.x) < m.r && p.y < 118;
        if (hit && (p.invuln || 0) <= 0) {
          p.hp = Math.max(0, p.hp - m.dmg);
          p.flash = 0.12; p.invuln = 0.32;
          p.state = 'hurt'; p.st = 0; p.hurtDur = 0.30;
          p.vx = sign(p.x - m.x || 1) * 260; p.vy = 250; p.y += 1;
          FX.spark(p.x, G.GY - 70, sign(p.x - m.x || 1), 12);
          G.kick(0.05, 9); SFX.heavyHit();
          if (p.hp <= 0) { p.alive = false; p.state = 'down'; p.st = 0; SFX.ko(); }
        }
        G.shake = Math.max(G.shake, m.big ? 13 : 9);
        FX.impact(m.x, G.GY - 10, 0, m.big ? 1.8 : 1.25);
        FX.dust(m.x, G.GY, 0, m.big ? 18 : 12);
        SFX.noise(0.18, 900, 0.18);
      }
      if (m.t > m.warn + m.fall + 0.55) this.list.splice(i, 1);
    }
  },
  draw: function (g, camX) {
    for (var i = 0; i < this.list.length; i++) {
      var m = this.list[i];
      var sx = m.x - camX;
      if (sx < -180 || sx > G.W + 180) continue;
      if (m.t < m.warn) {
        var k = clamp(m.t / m.warn, 0, 1);
        g.save();
        g.globalAlpha = 0.18 + 0.48 * k;
        g.fillStyle = m.big ? 'rgba(196,110,255,.34)' : 'rgba(255,105,70,.30)';
        g.strokeStyle = m.big ? '#d69cff' : '#ff9a6a';
        g.lineWidth = 2 + 3 * k;
        g.beginPath(); g.ellipse(sx, G.GY + 2, m.r, 20 + 10 * k, 0, 0, Math.PI * 2); g.fill(); g.stroke();
        g.globalAlpha = 0.65 + 0.3 * Math.sin(G.t * 18);
        g.beginPath(); g.arc(sx, G.GY - 3, 8 + 5 * k, 0, Math.PI * 2); g.stroke();
        g.restore();
      } else if (!m.done) {
        var fk = clamp((m.t - m.warn) / m.fall, 0, 1);
        var yy = lerp(-90, G.GY - 18, fk * fk);
        var rr = (m.big ? 28 : 20) * (0.7 + fk * 0.5);
        g.save();
        g.translate(sx, yy); g.rotate(m.seed + fk * 8);
        g.fillStyle = m.big ? '#6d4a86' : '#6b4a3a';
        g.strokeStyle = m.big ? '#d5a0ff' : '#ffb07a'; g.lineWidth = 3;
        g.beginPath();
        for (var v = 0; v < 7; v++) {
          var a = v * Math.PI * 2 / 7, rad = rr * (0.78 + (v % 3) * 0.12);
          if (v === 0) g.moveTo(Math.cos(a) * rad, Math.sin(a) * rad); else g.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
        }
        g.closePath(); g.fill(); g.stroke();
        g.strokeStyle = 'rgba(255,220,170,.7)'; g.beginPath(); g.moveTo(-rr, -rr * 0.4); g.lineTo(rr * 0.8, rr * 0.2); g.stroke();
        g.restore();
      } else {
        var ek = 1 - clamp((m.t - m.warn - m.fall) / 0.55, 0, 1);
        g.save(); g.globalAlpha = ek;
        var eg = g.createRadialGradient(sx, G.GY - 20, 4, sx, G.GY - 20, m.r * 1.3);
        eg.addColorStop(0, 'rgba(255,245,190,.95)'); eg.addColorStop(0.35, 'rgba(255,145,65,.75)'); eg.addColorStop(1, 'rgba(120,50,30,0)');
        g.fillStyle = eg; g.beginPath(); g.ellipse(sx, G.GY - 18, m.r * 1.3, m.r * 0.8, 0, 0, Math.PI * 2); g.fill();
        g.restore();
      }
    }
  }
};

/* 身体软碰撞：两人不能重叠 */
function separate(a, b, dt) {
  // 大运冲锋时不做分离：车能压进人身上（这是碾压的来源）
  if ((a.charge || 0) > 0 || (b.charge || 0) > 0) return;
  // 冲刺可以穿过普通对手换边，但不能穿过超宽体型，否则会穿进车里
  var big = (a.bodyW || 0) > 300 || (b.bodyW || 0) > 300;
  if (!big && (a.state === 'dash' || a.state === 'airdash' || b.state === 'dash' || b.state === 'airdash')) return;
  var dx = a.x - b.x;
  // 间距按双方体宽算：大运这种宽体型不能让人走进车身里
  var minGap = ((a.bodyW || 105) + (b.bodyW || 105)) * 0.5;
  if (Math.abs(dx) >= minGap) return;
  // 高度差太大不互推（GlortonFight 物理碰撞体是 2D 重叠才作用；Y 不重合不该推）
  if (Math.abs(a.y - b.y) > 130) return;
  var push = (minGap - Math.abs(dx)) * 0.5;
  var s = dx === 0 ? (a.dir >= 0 ? 1 : -1) : (dx > 0 ? 1 : -1);
  // 每帧最多挪一小段，避免穿身后被瞬间弹开
  var cap = 900 * (dt || 0.016);
  var pa = clamp(push, -cap, cap);
  // 大乱斗：分离不许把人夹回剧情擂台边界（会救回被击飞的人 + 贴图错位）
  var lim = (typeof Game !== 'undefined' && Game && Game.smash) ? [-99999, 99999] : ARENA;
  a.x = clamp(a.x + s * pa, lim[0], lim[1]);
  b.x = clamp(b.x - s * pa, lim[0], lim[1]);
}

var TUTORIAL = [
  { id: 'move', key: 'A / D', name: '移动', hint: '左右走。按住方向不放，脸始终朝着对手' },
  { id: 'attack', key: 'J', name: '普攻', hint: '原地按 J 连按接三段，第三下甩尾。按住方向再按 J 是重击' },
  { id: 'block', key: 'S', name: '防御', hint: '按住抵挡伤害。被打中的瞬间按是完美格挡' },
  { id: 'jump', key: 'K', name: '跳跃', hint: '空中按 J 出空爪，按住方向+J 俯冲。再按 W 二段跳' },
  { id: 'dash', key: 'L', name: '冲刺', hint: '向前窜一步，冲刺中按 J 变飞扑' },
  { id: 'airdash', key: 'L', name: '空中冲刺', hint: '先按 K 跳起来，在空中再按 L 横冲一段' },
  { id: 'ranged', key: 'U', name: '远程', hint: '哈气弹，专治不肯过来的' }
];

var NOCTRL = { left: 0, right: 0, up: 0, jump: 0, light: 0, dash: 0, ranged: 0, heavy: 0, block: 0, special: 0, hiss: 0 };

function playerControl() {
  // 双人对战/大乱斗时方向键归玩家2，玩家1只留 WASD
  var duel = (Game.mode === 'duel' || Game.mode === 'smash');
  return {
    left: G.down('KeyA') || (!duel && G.down('ArrowLeft')),
    right: G.down('KeyD') || (!duel && G.down('ArrowRight')),
    leftHit: G.hit('KeyA') || (!duel && G.hit('ArrowLeft')),
    rightHit: G.hit('KeyD') || (!duel && G.hit('ArrowRight')),
    up: G.hit('KeyW') || (!duel && G.hit('ArrowUp')),
    jump: G.hit('KeyK'),
    light: G.hit('KeyJ'),
    dash: G.hit('KeyL'),
    ranged: G.hit('KeyU'),
    block: G.down('KeyS') || (!duel && G.down('ArrowDown')),
    blockHit: G.hit('KeyS') || (!duel && G.hit('ArrowDown')),
    special: G.hit('KeyI'),
    heavy: false,
    hiss: false
  };
}

/* 玩家2（本地双人）：←→ 移动 · ↓ 防御 · ↑ 上挑
   小键盘 1 攻击/确定 · 2 跳 · 3 冲刺 · 4 远程 · 5 必杀 */
function player2Control() {
  // 联机对战（主机端）：P2 的输入来自客机的 VirtualInput
  if (typeof Netplay !== 'undefined' && Netplay.role === 'host' && Netplay.remoteVi) {
    return Netplay.remoteCtrl(G.dt || 0.016);
  }
  return {
    left: G.down('ArrowLeft'),
    right: G.down('ArrowRight'),
    leftHit: G.hit('ArrowLeft'),
    rightHit: G.hit('ArrowRight'),
    up: G.hit('ArrowUp'),
    jump: G.hit('Numpad2'),
    light: G.hit('Numpad1'),
    dash: G.hit('Numpad3'),
    ranged: G.hit('Numpad4'),
    block: G.down('ArrowDown'),
    blockHit: G.hit('ArrowDown'),
    special: G.hit('Numpad5'),
    heavy: false,
    hiss: false
  };
}

var Game = {
  scene: 'title',
  phase: 'intro',
  phaseT: 0,
  mode: 'story',          // story = 单人剧情 | duel = 本地双人
  stageIdx: 0,
  stage: null,
  camX: 0,
  camTarget: 0,
  player: null,
  enemy: null,
  banner: null,
  dialog: null,
  countdown: 0,
  chapterA: 0,
  paused: false,
  pauseSel: 0,
  round: 1,
  wins: [0, 0],
  // 本周目统计（结算评分用）
  runStats: { melee: 0, ranged: 0, deaths: 0, maxCombo: 0 },
  duelWinner: 0,
  tutorial: null,
  bounds: [70, STAGE_W - 70],

  init: function () {
    this.player = new Fighter(DEFS.jimi, 180);
    this.enemy = null;
    this.scene = 'title';
    this.runStats = { melee: 0, ranged: 0, deaths: 0, maxCombo: 0 };
  },

  /* 载入第 i 关（0 起） */
  loadStage: function (i) {
    VO.stopAll(); SFX.stopAll();   // 离场上一条长配音/音效不许跨关
    i = clamp(i, 0, STAGES.length - 1);
    this.mode = 'story';
    this.smash = false;
    this.paused = false;
    Plat.restoreDefault();
    this.replay = Progress.cleared[i] === true;
    this.stageIdx = i;
    this.stage = STAGES[i];
    this.scene = 'play';
    this.phase = 'intro';
    this.phaseT = 0;
    this.aiSpecialFx = null;
    if (this.player.def.key !== 'jimi') this.player = new Fighter(DEFS.jimi, 640);
    this.player.reset(640);
    // 打完大运（绝育归来）后主角改名
    this.player.name = Progress.cleared[4] ? '基米（绝育）' : this.player.def.name;
    this.player.dir = 1;
    if (this.stage.waves) {
      this.wavePending = false;
      this.spawnWave(0);
    } else {
      this.enemy = new Fighter(this.stage.foe, ENEMY_STAND);
      this.enemy.dir = -1;
      this.enemies = [this.enemy];
    }
    // 弗利撒剧本战：1=必输战，2=金身无限血反杀
    this.flisaPhase = this.stage.script === 'flisa' ? 1 : 0;
    this.flisaStep = 0;
    this.flisaReveal = false;
    this.meowPlayed = false;
    this.stone3DSim = false;
    this.stone3DPending = false;
    this.specialCine = null;
    this.aiSpecialFx = null;
    this.perfectFx = null;
    this.skinUnlockList = null;
    if (this.stage.script === 'jiangjieshi') {
      try { if (window.jzw3D && window.jzw3D.preload) window.jzw3D.preload(); } catch (e) {}
      this.enemy.y = -520;
      this.enemy.stoneMeteorCd = 1.8;
      this.enemy.stoneTeleT = 10.0;
      this.enemy.stoneHoverT = 0;
      this.enemy.stoneHover = false;
    }
    this.camX = 0;
    this.camTarget = 0;
    this.banner = null;
    this.dialog = null;
    this.countdown = 0;
    this.chapterA = 1;
    this.round = 1;
    this.wins = [0, 0];
    this.tutorial = null;
    FX.clear(); Chicks.clear();
    Shots.clear(); Meteors.clear();
  },

  enterStage: function (i) { this.loadStage(i); },
  retry: function () { this.loadStage(this.stageIdx); },
  replayStage: function () { this.loadStage(this.stageIdx); },

  /* 鱼人众波次战：生成第 w 波（0 起）。元素各登场一次，远近搭配 */
  spawnWave: function (w) {
    var plan = this.stage.waves[w];
    var xs = [1000, 1150, 1300];
    this.waveIdx = w;
    this.enemies = [];
    for (var i = 0; i < plan.length; i++) {
      var spec = plan[i];
      var def = {};
      for (var k in this.stage.foe) {
        if (this.stage.foe.hasOwnProperty(k)) def[k] = this.stage.foe[k];
      }
      var em = (typeof ELEMS !== 'undefined') ? ELEMS[spec.elem] : null;
      def.elem = spec.elem;
      def.ai = spec.role === 'ranged' ? 'fishRanged' : 'fishMelee';
      def.name = (em ? em.name : '') + '之鱼人';
      def.hp = spec.role === 'ranged' ? 52 : 66;
      def.noMelee = spec.role === 'ranged';
      def.noRanged = spec.role !== 'ranged';
      var f = new Fighter(def, xs[i]);
      f.dir = -1;
      f.aiCd = rnd(0.3, 0.8);
      this.enemies.push(f);
    }
    this.enemy = this.enemies[0];
    Shots.clear();
  },

  /* 弗利撒篇：逐幕推进图演出序列 */
  flisaMidStep: function () {
    var mid = this.storyOf('mid') || [];
    if (this.flisaStep >= mid.length) { this.startFlisaRound2(); return; }
    var block = mid[this.flisaStep];
    this.flisaReveal = false;
    if (!this.say(block.lines)) {
      this.flisaStep++;
      this.flisaMidStep();
    }
  },

  /* 弗利撒篇第二战：金身无限血反杀 */
  startFlisaRound2: function () {
    this.flisaPhase = 2;
    this.player.reset(640); this.player.dir = 1;
    this.player.hp = this.player.maxhp;
    this.player.elem = ELEMS.gold;
    this.player.elemKey = 'gold';
    this.enemy.reset(1080); this.enemy.dir = -1;
    this.enemy.hp = this.enemy.maxhp;
    this.enemy.state = 'idle';
    Shots.clear(); FX.clear(); Chicks.clear();
    this.dialog = null;
    this.setPhase('fight');
    BGM.play('flisa_serious');
    this.showBanner('觉醒 · 金身', 1.3, { y: 150, size: 58, w: 420, bg: '#5b4a12' });
  },

  /* 决斗场：大乱斗（选图 + 选模式） */
  enterGallery: function () {
    this.setHint(false);
    this.scene = 'gallery';
    if (typeof Gallery !== 'undefined') Gallery.open();
  },
  exitGallery: function () {
    this.scene = 'map';
    this.setHint(true);
    SFX.ui();
  },

  enterDuelMenu: function () {
    this.setHint(true);
    VO.stopAll(); SFX.stopAll();
    this.scene = 'duelMenu';
    if (this.menuMap == null) this.menuMap = 0;
    if (this.menuMode == null) this.menuMode = 0;
    if (this.menuChar1 == null) this.menuChar1 = 0;
    if (this.menuChar2 == null) this.menuChar2 = 1;
    BGM.stop();
  },

  updateDuelMenu: function () {
    var n = Smash.MAPS.length;
    if (G.hit('KeyA') || G.hit('ArrowLeft')) { this.menuMap = (this.menuMap + n - 1) % n; SFX.ui(); }
    if (G.hit('KeyD') || G.hit('ArrowRight')) { this.menuMap = (this.menuMap + 1) % n; SFX.ui(); }
    if (G.hit('KeyW') || G.hit('ArrowUp') || G.hit('KeyS') || G.hit('ArrowDown')) {
      this.menuMode = (this.menuMode + (G.hit('KeyW') || G.hit('ArrowUp') ? 2 : 1)) % 3;
      SFX.ui();
    }
    if (G.hit('KeyJ') || G.hit('Enter') || G.hit('Numpad1')) {
      SFX.unlock();
      if (this.menuMode === 2) { this.startNetHost(); return; }
      this.enterCharSelect(this.menuMap, this.menuMode === 0 ? 'duel' : 'four');
      return;
    }
    if (G.hit('KeyK') || G.hit('Escape')) {
      WorldMap.reset();
      this.scene = 'map';
    }
  },

  enterCharSelect: function (mapIdx, mode) {
    this.setHint(false);
    this.scene = 'charSelect';
    this.charMapIdx = mapIdx | 0;
    this.charMode = mode;
    this.charStage = 0;
    this.charCursor = this.menuChar1 || 0;
    if (this.menuChar2 == null) this.menuChar2 = 1;
    BGM.play('charSelect');
  },

  updateCharSelect: function () {
    var total = MULTI_ROSTER.length + 1;   // 最后一项 RANDOM
    if (G.hit('KeyW') || G.hit('ArrowUp')) { this.charCursor = (this.charCursor + total - 1) % total; SFX.ui(); }
    if (G.hit('KeyS') || G.hit('ArrowDown')) { this.charCursor = (this.charCursor + 1) % total; SFX.ui(); }
    if (G.hit('KeyJ') || G.hit('Enter') || G.hit('Numpad1')) {
      var picked = this.charCursor;
      var isRandom = (picked === MULTI_ROSTER.length);
      if (isRandom) picked = Math.floor(Math.random() * MULTI_ROSTER.length);
      if (this.charStage === 0) {
        this.menuChar1 = picked;
        this.menuChar1Random = isRandom;
        this.charStage = 1;
        this.charCursor = this.menuChar2 != null ? this.menuChar2 : 0;
      } else {
        this.menuChar2 = picked;
        this.menuChar2Random = isRandom;
        this.enterSmash(this.charMapIdx, this.charMode,
          MULTI_ROSTER[this.menuChar1], MULTI_ROSTER[this.menuChar2]);
      }
      SFX.ui();
    }
    if (G.hit('KeyK') || G.hit('Escape')) {
      if (this.charStage === 1) { this.charStage = 0; this.charCursor = this.menuChar1 || 0; }
      else this.enterDuelMenu();
    }
  },

  /* 联机对战：主机开房等客机 */
  startNetHost: function () {
    if (typeof Netplay === 'undefined' || !Netplay.host) return;
    Netplay.host();
    this.scene = 'netWait';
    this.phase = 'netWait';
    BGM.stop();
    SFX.unlock();
  },

  startNetFight: function () {
    this.paused = false;
    this.mode = 'net';
    this.smash = false;
    Plat.restoreDefault();
    this.stage = {
      id: 'duel', title: '联机对战', place: '沈阳大街 · 决斗场',
      foe: { key: 'jimi', name: '玩家2', hp: 120, speed: 380, jump: 980,
             scale: 0.94, bodyW: 122, dmgMul: 1 },
      hidden: true, boss: false, rounds: 1
    };
    this.replay = true;
    this.scene = 'play';
    this.phase = 'fight';
    this.phaseT = 0;
    this.player.reset(640);
    this.player.name = '玩家1';
    this.player.dir = 1;
    this.enemy = new Fighter(this.stage.foe, 1080);
    this.enemy.name = '玩家2';
    this.enemy.dir = -1;
    this.enemies = [this.enemy];
    this.camX = 0;
    this.wins = [0, 0];
    this.banner = null;
    this.dialog = null;
    FX.clear(); Shots.clear(); Chicks.clear();
    BGM.play('battle');
    this.showBanner('联机对战', 1.2, { y: 150, size: 52, w: 340, bg: '#5b3a12' });
  },

  /* 大乱斗开战：无血条、击飞百分比、虚空淘汰、道具空投 */
  enterSmash: function (mapIdx, mode, p1def, p2def) {
    this.setHint(true);
    VO.stopAll(); SFX.stopAll();
    var map = Smash.MAPS[mapIdx] || Smash.MAPS[0];
    this.smashMapIdx = mapIdx | 0;
    this.smashEndSel = 0;
    this.smashRecorded = false;
    this.titleSkinUnlocked = false;
    this.smash = true;
    this.smashMode = mode;
    this.aiSpecialFx = null;                 // 'duel' | 'four'
    this.smashMap = map;
    this.smashCam = { x: 0, h: 140, zoom: map.zoom || 0.62 };
    this.mode = 'smash';
    this.paused = false;
    this.camX = 0; this.camTarget = 0;
    Plat.setPlatforms(map.platforms, true);
    Smash.reset();
    var r1 = p1def || this.smashP1 || MULTI_ROSTER[0];
    var r2 = p2def || this.smashP2 || MULTI_ROSTER[0];
    this.smashP1 = r1; this.smashP2 = r2;
    this.stage = {
      id: 'duel', title: '决斗场 · 大乱斗', place: map.name,
      foe: r2,
      hidden: true, boss: false, rounds: 1
    };
    this.scene = 'play';
    this.phase = 'fight';
    this.phaseT = 0;
    this.replay = true;
    this.banner = null;
    this.dialog = null;
    this.wins = [0, 0];

    var sp = map.spawn;
    this.player = new Fighter(r1, sp[0][0]);
    this.player.y = sp[0][1];          // 出生就站在平台上，不悬空
    this.player.name = '玩家1';
    this.player.dir = 1;
    this.player.multiplayer = true;

    this.enemies = [];
    var p2 = new Fighter(r2, sp[1][0]);
    p2.y = sp[1][1];
    p2.name = '玩家2'; p2.dir = -1;
    p2.multiplayer = true;
    this.enemies.push(p2);
    if (mode === 'four') {
      // 电脑 ×2：从统一数值的角色池里挑，禁用剧情召唤/专属技能
      var pool = [];
      for (var pi = 0; pi < MULTI_ROSTER.length; pi++) {
        if (MULTI_ROSTER[pi].key !== r1.key && MULTI_ROSTER[pi].key !== r2.key) pool.push(MULTI_ROSTER[pi]);
      }
      for (var c = 0; c < 2; c++) {
        var base = pool.splice(Math.floor(Math.random() * pool.length), 1)[0] || MULTI_ROSTER[c];
        var cpu = new Fighter(base, sp[2 + c][0]);
        cpu.y = sp[2 + c][1];
        cpu.name = base.name;
        cpu.dir = c === 0 ? 1 : -1;
        cpu.multiplayer = true;
        cpu.dmgMul = 1.12;          // 多人大乱斗 CPU 略强，但不继承剧情 Boss 的夸张数值
        cpu.aiCd = rnd(0.2, 0.55);
        cpu.aiJumpCd = 0;
        cpu.aiThink = 0;
        this.enemies.push(cpu);
      }
    }
    this.enemy = this.enemies[0];
    // 大乱斗：角色缩小、地图显大（和剧情战的头身比做出区分）
    var shrink = function (f) { f.scale *= 0.80; f.bodyW *= 0.85; };
    shrink(this.player);
    for (var si = 0; si < this.enemies.length; si++) shrink(this.enemies[si]);
    FX.clear(); Shots.clear(); Chicks.clear();
    BGM.play('battle');
    this.showBanner(mode === 'four' ? '大乱斗 1V1v1v1' : '大乱斗 1V1', 1.2,
      { y: 150, size: 46, w: 460, bg: '#5b3a12' });
  },

  /* 大乱斗主循环：多目标互殴、道具、虚空淘汰、缩放相机 */
  smashFight: function (dt) {
    var p = this.player;
    var all = [p].concat(this.enemies);
    // AI 的平台记忆：用于防止无受击状态下被碰撞/走位带出平台
    for (var sp = 0; sp < all.length; sp++) {
      var sf = all[sp];
      sf.__safePlat = null;
      if (sf === p || !sf.alive) continue;
      var sup = Plat.supportAt(sf.x, sf.y + 6);
      if (sup > -100) {
        for (var pi = 0; pi < this.smashMap.platforms.length; pi++) {
          var pp = this.smashMap.platforms[pi];
          if (pp.h === sup && sf.x >= pp.x1 - 12 && sf.x <= pp.x2 + 12) { sf.__safePlat = pp; break; }
        }
      }
    }

    for (var i = 0; i < all.length; i++) {
      var f = all[i];
      if (!f.alive) continue;
      var opps = [];
      for (var j = 0; j < all.length; j++) if (j !== i && all[j].alive) opps.push(all[j]);
      // 本地双人/四人混战里 enemies[0] 始终是玩家2；只有后面的才是 CPU
      var isP2 = f === this.enemies[0] && (this.smashMode === 'duel' || this.smashMode === 'four');
      var human = (f === p) || isP2;
      var ctrl;
      if (f === p) ctrl = playerControl();
      else if (isP2) ctrl = player2Control();
      else {
        var tgt = null, td = 1e9;
        for (var t = 0; t < opps.length; t++) {
          var dd = Math.abs(opps[t].x - f.x) + Math.abs(opps[t].y - f.y) * 0.35;
          if (dd < td) { td = dd; tgt = opps[t]; }
        }
        ctrl = aiControl(f, tgt || p, dt);
        // 平台图导航：同台就打，跨台按物理可达路线跳，空中持续修正落点
        if (typeof Smash !== 'undefined') ctrl = Smash.navCtrl(f, ctrl, tgt || p, this.smashMap);
      }
      stepFighter(f, ctrl, opps, [-9999, 9999], dt, human);
    }

    for (var a1 = 0; a1 < all.length; a1++) {
      for (var b1 = a1 + 1; b1 < all.length; b1++) {
        if (all[a1].alive && all[b1].alive) separate(all[a1], all[b1], dt);
      }
    }
    // AI 无受击时不允许被挤出当前平台；受击/击飞状态保留正常淘汰
    for (var eg = 0; eg < all.length; eg++) {
      var gf = all[eg];
      if (gf === p || !gf.alive || !gf.__safePlat) continue;
      if (gf.state === 'hurt' || gf.state === 'down' || gf.y < gf.__safePlat.h - 2 || gf.y > gf.__safePlat.h + 6) continue;
      var gp = gf.__safePlat;
      if (gf.x < gp.x1 - 12) gf.x = gp.x1 - 12;
      if (gf.x > gp.x2 + 12) gf.x = gp.x2 + 12;
    }
    Shots.update(dt, p, this.enemies);
    Chicks.update(dt, p);
    Smash.updateItems(dt, this.smashMap, all);

    // AI 兜底：没有受击记录却掉进虚空，视为导航/碰撞失误，紧急拉回最近平台
    for (var ri = 0; ri < all.length; ri++) {
      var rf = all[ri];
      if (rf === p || !rf.alive || rf.state === 'hurt' || rf.state === 'down') continue;
      if (rf.y > this.smashMap.killY + 150 && Math.abs(rf.x) <= this.smashMap.halfW + 120) continue;
      if (G.t - (rf.lastHitT == null ? -99 : rf.lastHitT) < 1.6) continue;
      var rlist = this.smashMap.platforms || [], rbest = null, rbd = 1e9;
      for (var rpi = 0; rpi < rlist.length; rpi++) {
        var rp = rlist[rpi];
        var ex = clamp(rf.x, rp.x1 + 14, rp.x2 - 14);
        var rd = Math.abs(ex - rf.x) + Math.abs(rp.h - rf.y) * 0.08;
        if (rd < rbd) { rbd = rd; rbest = rp; }
      }
      if (rbest) {
        rf.x = clamp(rf.x, rbest.x1 + 14, rbest.x2 - 14);
        rf.y = rbest.h; rf.vy = 0; rf.vx = 0;
        rf.airJumps = 5; rf.airDashLeft = 2; rf.__nav = null;
        FX.text(rf.x, G.GY - rf.y - 130, '救', '#bfe9ff');
      }
    }

    // 虚空淘汰：掉出地图 / 飞出边界就 OUT
    var alive = [];
    for (var i2 = 0; i2 < all.length; i2++) {
      var f2 = all[i2];
      if (!f2.alive) continue;
      if (f2.y < this.smashMap.killY || Math.abs(f2.x) > this.smashMap.halfW + 260) {
        f2.alive = false;
        f2.state = 'down';
        FX.text(clamp(f2.x, -900, 900), G.GY - this.smashMap.killY - 120, 'OUT!', '#ff8a6a');
        SFX.ko();
        G.kick(0.20, 14);
      } else alive.push(f2);
    }

    // 胜负：P1 掉出 或 只剩一人
    if (!p.alive || alive.length <= 1) {
      var win = p.alive && alive.length === 1 && alive[0] === p;
      // 记录「本地人类赢过哪张图 / 哪个角色」——终极标题解锁用
      if (!this.smashRecorded) {
        this.smashRecorded = true;
        var hw = null;
        if (alive.length === 1 && alive[0]) {
          var cand = alive[0];
          var humanSide = (cand === p) ||
            ((this.smashMode === 'duel' || this.smashMode === 'four') && cand === this.enemies[0]);
          if (humanSide) hw = cand;
        }
        if (hw) {
          Progress.markSmashWin(this.smashMapIdx, hw.def.key);
          if (Progress.checkTitleSkin()) this.titleSkinUnlocked = true;
        }
      }
      this.setPhase('smashEnd');
      this.smashResult = win ? '你赢了！'
        : (alive.length === 1 ? (alive[0].name + ' 获胜') : '被淘汰了');
      this.showBanner(win ? '胜利' : 'OUT', 1.3, { y: 150, size: 62, w: 380, bg: win ? '#5b3a12' : '#5b2a2a' });
    }

    Smash.updateCam(this.smashCam, all, dt);
  },

  /* 决斗场：本地双人对战（兼容入口，直接开 1V1 大乱斗） */
  enterDuel: function () {
    this.enterSmash(this.menuMap || 0, 'duel');
  },

  /* 第四关打完 → 大运从屏幕外撞进来 */
  startFinale: function () {
    this.stageIdx = 4;
    this.stage = STAGES[4];
    this.replay = false;
    this.scene = 'play';
    this.player.reset(640); this.player.dir = 1;
    this.enemy = new Fighter(STAGES[4].foe, STAGE_W + 300);
    this.enemy.dir = -1;
    this.enemies = [this.enemy];
    this.enemy.charge = 0; this.enemy.chargeCd = 1.6; this.enemy.speedMul = 1;
    this.player.hp = this.player.maxhp;
    this.player.qi = 0;
    this.wins = [0, 0];
    this.round = 1;
    this.crushCd = 0;
    this.staffStarted = false;
    this.staffSaid = false;
    this.staffX = 1200;
    this.camX = clamp(640 - G.W / 2, 0, STAGE_W - G.W);
    this.banner = null;
    this.dialog = null;
    FX.clear(); Shots.clear();
    this.setPhase('truckIn');
    VO.play('dayun');
  },
  /* 第九关战后：讲解石从天空突然降下（不是从右侧冲入） */
  startStoneIntro: function () {
    // 提前离屏预启动 3D；真正切场时只做全屏唤醒
    try { if (window.jzw3D && window.jzw3D.preload) window.jzw3D.preload(); } catch (e) {}
    this.stageIdx = 9;
    this.stage = STAGES[9];
    this.replay = false;
    this.scene = 'play';
    this.mode = 'story';
    this.player.reset(640); this.player.dir = 1;
    this.player.name = '基米（绝育）';
    this.enemy = new Fighter(STAGES[9].foe, 1080);
    this.enemy.y = 560; this.enemy.dir = -1;
    this.enemies = [this.enemy];
    this.enemy.stoneMeteorCd = 1.8;
    this.enemy.stoneTeleT = 10.0;
    this.enemy.stoneHoverT = 0;
    this.enemy.stoneHover = false;
    this.wins = [0, 0]; this.round = 1;
    this.flisaPhase = 0; this.flisaStep = 0; this.flisaReveal = false;
    this.stone3DSim = false; this.stone3DPending = false; this.stone3DLaunched = false;
    this.banner = null; this.dialog = null;
    FX.clear(); Shots.clear(); Chicks.clear(); Meteors.clear();
    this.setPhase('stoneIn');
  },

  updateStoneBoss: function (dt, p, e) {
    e.stoneTeleT -= dt;
    e.stoneMeteorCd -= dt;
    e.stoneHoverT += dt;
    // 4.2 秒地面 / 3.2 秒悬浮，循环；悬浮时玩家必须跳起或远程攻击本体
    var wantHover = (e.stoneHoverT % 7.4) > 4.2;
    if (wantHover !== e.stoneHover) {
      e.stoneHover = wantHover;
      if (wantHover) {
        FX.text(e.x, G.GY - 230, '悬浮', '#d6a5ff');
        SFX.noise(0.24, 480, 0.10);
      } else {
        FX.dust(e.x, G.GY, 0, 12);
        G.shake = Math.max(G.shake, 6);
      }
    }
    if (e.stoneHover) {
      e.y = 118 + Math.sin(G.t * 4.2) * 12;
      e.vy = 0; e.vx = 0;
    } else {
      e.y = 0; e.vy = 0;
      e.x += sign(p.x - e.x) * e.def.speed * dt;
      e.x = clamp(e.x, ARENA[0] + 80, ARENA[1] - 80);
    }
    // 每 10 秒全图随机传送，且不贴在玩家身上
    if (e.stoneTeleT <= 0) {
      e.stoneTeleT = 10.0;
      var oldX = e.x, nx = rnd(ARENA[0] + 100, ARENA[1] - 100);
      if (Math.abs(nx - p.x) < 260) nx = clamp(p.x + (p.x < 880 ? 420 : -420), ARENA[0] + 100, ARENA[1] - 100);
      e.x = nx; e.y = 0; e.stoneHover = false; e.stoneHoverT = 0;
      FX.impact(oldX, G.GY - 100, 0, 1.2); FX.impact(nx, G.GY - 100, 0, 1.2);
      G.shake = Math.max(G.shake, 10);
      this.showBanner('随机传送！', 0.85, { y: 150, size: 44, w: 300, bg: '#3f275e' });
      SFX.noise(0.20, 1200, 0.14);
    }
    // 区域陨石：半血后偶尔补一发大的
    if (e.stoneMeteorCd <= 0) {
      e.stoneMeteorCd = rnd(1.9, 2.7);
      var count = e.hp < e.maxhp * 0.5 ? 3 : 2;
      for (var i = 0; i < count; i++) {
        Meteors.spawn(p.x + rnd(-190, 190) + i * rnd(-50, 50), i === 0 && e.hp < e.maxhp * 0.35 && Math.random() < 0.45);
      }
      FX.text(e.x, G.GY - e.y - 220, '陨石！', '#ffb27a');
    }
  },

  enterStone3D: function () {
    try { if (window.jzw3D && window.jzw3D.preload) window.jzw3D.preload(); } catch (e) {}
    this.setHint(false);
    BGM.stop(); VO.stopAll(); SFX.stopAll(); Meteors.clear();
    this.dialog = null;
    this.stone3DPending = false;
    this.stone3DLaunched = false;
    this.setPhase('stoneTo3D');
  },

  launchStone3D: function () {
    if (this.stone3DLaunched) return;
    this.stone3DLaunched = true;
    if (window.jzw3D && typeof window.jzw3D.finalFight === 'function') {
      this.stone3DPending = true;
      window.jzw3D.finalFight().then(function (result) {
        Game.stone3DPending = false;
        if (result === 'fallback') Game.startStone3DFallback();
        else Game.finishStone3D(result === 'win');
      }).catch(function () {
        Game.stone3DPending = false;
        Game.startStone3DFallback();
      });
    } else {
      this.startStone3DFallback();
    }
  },

  startStone3DFallback: function () {
    this.setHint(false);
    // 浏览器/源码预览没有 Electron 桥：用 2D 兼容战斗保证剧情可通关
    this.stone3DSim = true;
    this.player.reset(640); this.player.hp = this.player.maxhp;
    this.enemy = new Fighter(STAGES[9].foe, 1080);
    this.enemy.hp = this.enemy.maxhp = 260;
    this.enemy.dir = -1; this.enemies = [this.enemy];
    FX.clear(); Shots.clear(); Meteors.clear();
    this.setPhase('stone3DPre');
    this.say(this.storyOf('pre3d'));
  },

  finishStone3D: function (win) {
    if (win) {
      this.setPhase('stoneFinal');
      BGM.play('stone_ending');
      this.say(this.storyOf('final'));
    } else {
      this.setPhase('stone3DLose');
      BGM.stop();
    }
  },

  setHint: function (on) {
    try {
      var h = document.getElementById('hint');
      if (h) h.style.visibility = on ? 'visible' : 'hidden';
    } catch (e) {}
  },

  startFinalEnding: function () {
    Progress.mark(9);
    this.setHint(false);
    this.setPhase('endingBoom');
    BGM.play('stone_ending');
    G.shake = Math.max(G.shake, 16);
    G.flash = 0.7; G.flashColor = '255,220,160';
    VO.play('stone_boom');
    SFX.noise(0.7, 420, 0.24);
  },

  grantSkins: function () {
    var unlocked = [];
    if (Progress.perfect >= 10 && !Progress.skins.jiniang) {
      Progress.skins.jiniang = true;
      unlocked.push('jiniang');
    }
    if (Progress.allPerfect() && !Progress.skins.maodie_chan) {
      Progress.skins.maodie_chan = true;
      unlocked.push('maodie_chan');
    }
    if (unlocked.length) {
      Progress.save();
      refreshMultiRoster();
      this.skinUnlockList = unlocked;
    }
    return unlocked.length > 0;
  },

  returnToMapFromEnding: function () {
    BGM.stop(); this.setHint(true);
    WorldMap.warpArena();
    this.phase = 'idle';
    this.scene = 'map';
    this.mapReturnLock = 0.45;
  },

  nextStage: function () { this.loadStage(this.stageIdx + 1); },

  showBanner: function (text, dur, opt) {
    opt = opt || {};
    this.banner = {
      text: text, t: 0, dur: dur || 0.9,
      y: opt.y || 202, w: opt.w || Math.max(240, text.length * 52 + 60),
      size: opt.size || 44, bg: opt.bg
    };
    SFX.ui();
  },

  triggerPerfect: function (p) {
    // 只在剧情模式、玩家全程满血时触发
    if (this.mode !== 'story' || this.smash) return;
    if (!p || p.hp < p.maxhp || !p.alive) return;
    Progress.markPerfect(this.stageIdx);
    this.perfectFx = { t: 0 };
    SFX.specialCharge();
    SFX.specialImpact();
  },

  say: function (lines) {
    if (!lines || !lines.length) return false;
    this.dialog = { lines: lines, idx: 0, charT: 0 };
    this.voiceLine(lines[0]);
    return true;
  },

  voiceLine: function (line) {
    if (!line) return;
    var who = line.who || '';
    if (/^基米/.test(who)) {
      var k = VO.pick(line.text);
      if (k) VO.play(k);
    } else if (who === '外星龙' && /哈/.test(line.text || '')) {
      VO.play('wailong_laugh');
    }
  },

  storyOf: function (slot) {
    var s = STORY[this.stage.id];
    return s ? s[slot] : null;
  },

  updateDialog: function (dt, done) {
    var d = this.dialog;
    if (!d) return;
    var line = d.lines[d.idx];
    if (!line) { this.dialog = null; if (done) done(); return; }
    if (d.charT != null) {
      d.charT += dt;
      if (d.charT * 34 > line.text.length) d.charT = null;
    }
    if (G.hit('Space') || G.hit('KeyJ') || G.hit('Enter')) {
      if (d.charT != null) { d.charT = null; }
      else {
        d.idx++;
        if (d.idx >= d.lines.length) { this.dialog = null; if (done) done(); }
        else { d.charT = 0; this.voiceLine(d.lines[d.idx]); }
        SFX.ui();
      }
    }
  },

  statHit: function (kind, dmg) {
    if (!this.runStats || !(dmg > 0)) return;
    if (kind === 'ranged') this.runStats.ranged += dmg;
    else this.runStats.melee += dmg;
  },

  // 结算评级：P > A > B > C；远程伤害占比过半触发隐藏评级「轮椅」
  calcRank: function () {
    var st = this.runStats || { melee: 0, ranged: 0, deaths: 0, maxCombo: 0 };
    var total = st.melee + st.ranged;
    var rangedPct = total > 0 ? st.ranged / total : 0;
    if (total >= 200 && rangedPct >= 0.70) {
      return { key: 'wheel', label: '轮椅', voice: 'rank_wheel', color: '#9fd8ff', glow: '150,215,255', pct: rangedPct };
    }
    if (typeof Progress !== 'undefined' && Progress.allPerfect()) {
      return { key: 'p', label: 'P', voice: 'rank_p', color: '#ffe28a', glow: '255,226,138', pct: rangedPct };
    }
    if (typeof Progress !== 'undefined' && Progress.perfect >= 10) {
      return { key: 'a', label: 'A', voice: 'rank_a', color: '#ff9f6a', glow: '255,159,106', pct: rangedPct };
    }
    if (st.deaths === 0) {
      return { key: 'b', label: 'B', voice: 'rank_b', color: '#9fe0b0', glow: '159,224,176', pct: rangedPct };
    }
    return { key: 'c', label: 'C', voice: 'rank_c', color: '#c8c2b0', glow: '200,194,176', pct: rangedPct };
  },

  setPhase: function (p) { this.phase = p; this.phaseT = 0; },

  update: function (dt) {
    if (this.paused) { this.updatePause(); return; }
    if (this.canPause() && G.hit('Escape')) {
      this.paused = true; this.pauseSel = 0; SFX.ui(); return;
    }
    if (this.aiSpecialFx) {
      this.aiSpecialFx.t += dt;
      if (this.aiSpecialFx.t > 1.15) this.aiSpecialFx = null;
    }
    if (this.perfectFx) {
      this.perfectFx.t += dt;
      if (this.perfectFx.t > 1.6) this.perfectFx = null;
    }
    G.t += dt;
    BGM.update(dt);
    // 本周目统计：最大连击 + 死亡次数（剧情战才计）
    if (this.scene === 'play' && this.player && !this.smash) {
      var cNow = this.player.combo || 0;
      if (cNow > this.runStats.maxCombo) this.runStats.maxCombo = cNow;
      if (!this.player.alive) {
        if (!this.__deathFlag) { this.runStats.deaths++; this.__deathFlag = true; }
      } else this.__deathFlag = false;
    }
    if (this.banner) {
      this.banner.t += dt;
      if (this.banner.t > 1.3) this.banner = null;
    }
    if (this.scene === 'title') {
      if (G.hit('KeyJ') || G.hit('Enter') || G.hit('Space') || G.hit('Numpad1')) {
        SFX.unlock();
        WorldMap.reset();
        this.scene = 'map';
      }
      return;
    }
    if (this.scene === 'gallery') {
      BGM.play((typeof Progress !== 'undefined' && Progress.titleSkin) ? 'worldmap_xmas' : 'worldmap');
      Gallery.update(dt);
      return;
    }
    if (this.scene === 'map') {
      // 终极奖励：解锁后大地图换圣诞主题曲
      BGM.play((typeof Progress !== 'undefined' && Progress.titleSkin) ? 'worldmap_xmas' : 'worldmap');
      if (this.mapReturnLock > 0) { this.mapReturnLock -= dt; return; }
      WorldMap.update(dt);
      return;
    }
    if (this.scene === 'duelMenu') {
      this.updateDuelMenu(dt);
      return;
    }
    if (this.scene === 'charSelect') {
      this.updateCharSelect(dt);
      return;
    }
    // 联机等待：主机等客机加入，客机等主机开局
    if (this.scene === 'netWait') {
      if (G.hit('Escape')) {
        if (typeof Netplay !== 'undefined') Netplay.disconnect();
        this.mode = 'story';
        this.phase = 'idle';
        this.enterDuelMenu();
        this.menuMode = 2;
        return;
      }
      if (typeof Netplay !== 'undefined') {
        if (Netplay.role === 'host' && Netplay.guestJoined) {
          Netplay.guestJoined = false;
          this.startNetFight();
          Netplay.sendStart();
        } else if (Netplay.role === 'guest' && Netplay.started) {
          Netplay.started = false;
          this.startNetFight();
        }
        if (Netplay.quitReq) {
          Netplay.quitReq = false;
          Netplay.disconnect();
          WorldMap.reset();
          this.scene = 'map';
        }
      }
      return;
    }
    // 联机客机：只发输入 + 吃快照，不做本地模拟
    if (this.mode === 'net' && typeof Netplay !== 'undefined' && Netplay.role === 'guest') {
      Netplay.guestSendInput();
      Netplay.applyState(this);
      if ((this.phase === 'duelEnd' && G.hit('KeyJ')) || G.hit('KeyK')) {
        Netplay.sendQuit();
        Netplay.disconnect();
        WorldMap.reset();
        this.scene = 'map';
        return;
      }
      if (this.banner && this.banner.t > 0) this.banner.t -= dt;
      return;
    }
    // 调试模式下 B 切换判定框
    if (G.debug && G.hit('KeyB')) G.showBoxes = !G.showBoxes;
    this.updatePlay(dt);
  },

  startAiSpecial: function (f) {
    if (!f || !f.alive) return;
    var ult = (typeof ULTIMATES !== 'undefined' && f.def && ULTIMATES[f.def.key]) ? ULTIMATES[f.def.key] : null;
    this.aiSpecialFx = { t: 0, f: f, name: ult ? ult.name : '必杀', color: ult ? ult.color : '#ffe6a3' };
    G.flash = 0.55; G.flashColor = '235,220,255';
    SFX.specialCharge();
  },

  drawAiSpecialCine: function (g) {
    var fx = this.aiSpecialFx;
    if (!fx || !fx.f) return;
    var t = fx.t;
    var f = fx.f;
    var out = clamp((t - 0.55) / 0.65, 0, 1);
    g.save();
    if (t < 0.10) {
      g.fillStyle = 'rgba(2,2,5,' + (0.92 * (1 - t / 0.10)).toFixed(3) + ')';
      g.fillRect(0, 0, G.W, G.H);
    } else if (t < 0.24) {
      g.fillStyle = 'rgba(255,250,230,' + (0.72 * (1 - (t - 0.10) / 0.14)).toFixed(3) + ')';
      g.fillRect(0, 0, G.W, G.H);
    }
    g.fillStyle = 'rgba(5,3,12,' + (0.42 * (1 - out)).toFixed(3) + ')';
    g.fillRect(0, 0, G.W, G.H);
    var cx = G.W * 0.45, cy = G.H * 0.52;
    g.globalAlpha = 0.28 * (1 - out);
    g.strokeStyle = '#ffe8a8'; g.lineWidth = 2;
    for (var i = 0; i < 28; i++) {
      var a = i * Math.PI * 2 / 28 + 0.13;
      var r0 = 150 + (i % 3) * 28;
      g.beginPath();
      g.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
      g.lineTo(cx + Math.cos(a) * 640, cy + Math.sin(a) * 640);
      g.stroke();
    }
    g.globalAlpha = 1;
    var slide = easeOutCubic(clamp((t - 0.06) / 0.26, 0, 1));
    if (slide > 0) {
      var key = f.def && f.def.key ? f.def.key + '_p' : '';
      if (key) {
        g.save();
        g.globalAlpha = (1 - out) * slide;
        Sprites.drawPortrait(g, key, {
          x: 150 - (1 - slide) * 140, y: G.H + 54, height: 610,
          alpha: (1 - out) * slide, flip: true
        });
        g.restore();
      }
      g.save();
      g.globalAlpha = (1 - out) * 0.9;
      UI.txtOut(g, fx.name || '必杀', G.W - 300, G.H / 2 - 10, 58, fx.color || '#ffe8a3', 'rgba(30,8,10,.92)', 12, 'center');
      UI.txt(g, f.name || '敌人', G.W - 300, G.H / 2 + 38, 18, 'rgba(255,220,180,.9)', 'center');
      g.restore();
    }
    g.restore();
  },

  canPause: function () {
    if (this.scene !== 'play') return false;
    if (!(this.mode === 'net' || this.mode === 'duel' || this.smash)) return false;
    return this.phase === 'fight' || this.phase === 'roundIntro' || this.phase === 'roundEnd';
  },

  updatePause: function () {
    if (G.hit('Escape')) { this.paused = false; SFX.ui(); return; }
    if (G.hit('KeyW') || G.hit('ArrowUp') || G.hit('KeyS') || G.hit('ArrowDown')) {
      this.pauseSel = (this.pauseSel + 1) % 2; SFX.ui();
    }
    if (G.hit('KeyJ') || G.hit('Enter') || G.hit('Numpad1')) {
      SFX.ui();
      if (this.pauseSel === 0) { this.paused = false; return; }
      this.exitBattle();
    }
  },

  exitBattle: function () {
    this.paused = false;
    BGM.stop(); VO.stopAll(); SFX.stopAll();
    if (this.mode === 'net' && typeof Netplay !== 'undefined') {
      Netplay.sendQuit();
      Netplay.disconnect();
    }
    this.mode = 'story';
    this.smash = false;
    Plat.restoreDefault();
    this.phase = 'idle';
    WorldMap.warpArena();
    this.scene = 'map';
    this.mapReturnLock = 0.35;
  },

  drawPause: function () {
    if (!this.paused) return;
    UI.pause(G.ctx, this.pauseSel);
  },

  wantTutorial: function () {
    return this.stageIdx === 0 && !this.replay && !Progress.cleared[0];
  },

  beginMatch: function () {
    this.round = 1;
    this.wins = [0, 0];
    this.perfectFx = null;
    var boss = !!this.stage.boss;
    if (typeof Adapt !== 'undefined') Adapt.reset();   // Boss 自适应每场重学
    this.player.reset(640); this.player.dir = 1;
    if (this.stage.waves) {
      this.wavePending = false;
      this.spawnWave(0);
      this.showBanner('第 1 波', 1.0, { y: 168, size: 50, w: 320, bg: '#2f4b5b' });
    } else {
      this.enemy.reset(boss ? 1340 : 1080); this.enemy.dir = -1;
      this.enemy.charge = 0; this.enemy.speedMul = 1;
      if (boss) this.enemy.chargeCd = 1.8;
    }
    this.tutorial = null;
    this.countdown = 0;
    this.setPhase('fight');
    if (!this.stage.waves) this.showBanner('开打', 0.7, { y: 168, size: 52, w: 300 });
  },

  startRound: function (r) {
    this.round = r;
    this.perfectFx = null;
    this.player.reset(580); this.player.dir = 1;
    this.enemy.reset(960); this.enemy.dir = -1;
    Shots.clear(); FX.clear(); Chicks.clear();
    this.countdown = 2.6;
    this.setPhase('roundIntro');
  },

  updateTutorial: function (dt) {
    var t = this.tutorial, p = this.player, e = this.enemy;
    var c = playerControl();
    stepFighter(p, c, e, ARENA, dt, true);
    // 陪练：站着不动，永远满血
    e.dir = -1;
    e.hp = e.maxhp;
    e.alive = true;
    if (e.state === 'down' || e.state === 'hurt') e.state = 'idle';

    if (t.flash > 0) t.flash = Math.max(0, t.flash - dt * 2.2);

    if (t.done) {
      t.t += dt;
      if (t.t > 1.9) this.beginMatch();
      return;
    }

    var step = TUTORIAL[t.step];
    var ok = false;
    switch (step.id) {
      case 'move': ok = Math.abs(p.x - t.startX) > 70; break;
      case 'attack': ok = p.state === 'attack' || p.state === 'smash'; break;
      case 'block':
        if (p.state === 'block') t.blockT += dt; else t.blockT = 0;
        ok = t.blockT > 0.25;
        break;
      case 'jump': ok = p.state === 'jump'; break;
      case 'dash': ok = p.state === 'dash'; break;
      case 'airdash': ok = p.state === 'airdash'; break;
      case 'ranged': ok = p.state === 'ranged'; break;
    }
    if (ok) {
      t.step++;
      t.flash = 1;
      t.blockT = 0;
      t.startX = p.x;
      SFX.ui();
      if (t.step >= TUTORIAL.length) {
        t.done = true;
        t.t = 0;
        this.showBanner('教程结束', 1.0, { y: 176, size: 44, w: 320 });
      }
    }
  },

  updatePlay: function (dt) {
    this.phaseT += dt;
    var p = this.player, e = this.enemy;
    var self = this;

    switch (this.phase) {

      case 'intro': {
        this.chapterA = 1;
        stepFighter(p, NOCTRL, null, this.bounds, dt, true);
        if (this.phaseT > 1.25) {
          if (this.replay) { this.setPhase('faceoff'); break; }
          this.setPhase('pre');
          if (!this.say(this.storyOf('pre'))) this.setPhase('faceoff');
        }
        break;
      }

      case 'pre': {
        stepFighter(p, NOCTRL, null, this.bounds, dt, true);
        e.dir = -1;
        this.updateDialog(dt, function () { self.setPhase('faceoff'); });
        break;
      }

      case 'approach': {
        var c = playerControl();
        stepFighter(p, c, null, this.bounds, dt, true);
        if (p.state === 'idle' || p.state === 'walk') p.dir = 1;
        e.dir = -1;
        this.chapterA = Math.max(0, this.chapterA - dt * 0.35);
        if (p.x > TRIGGER_X) this.setPhase('faceoff');
        break;
      }

      case 'faceoff': {
        stepFighter(p, NOCTRL, null, this.bounds, dt, true);
        p.dir = 1;
        e.x = ENEMY_STAND;
        e.state = 'idle';
        e.animT += dt;
        e.dir = -1;
        {
          if (this.countdown === 0) this.countdown = 3.0;
          this.countdown -= dt;
          if (this.countdown <= 0) {
            if (this.wantTutorial()) {
              this.tutorial = { step: 0, total: TUTORIAL.length, t: 0, flash: 0, done: false, startX: p.x, blockT: 0 };
              this.setPhase('tutorial');
              this.showBanner('先学两招', 0.9, { y: 168, size: 44, w: 320 });
            } else {
              this.beginMatch();
            }
          }
        }
        break;
      }

      case 'tutorial': {
        this.updateTutorial(dt);
        break;
      }

      case 'roundIntro': {
        stepFighter(p, NOCTRL, null, ARENA, dt, true);
        stepFighter(e, NOCTRL, p, ARENA, dt, false);
        p.dir = 1; e.dir = -1;
        this.countdown -= dt;
        if (this.countdown <= 0) {
          this.setPhase('fight');
          this.showBanner('开打', 0.7, { y: 168, size: 52, w: 300 });
        }
        break;
      }

      case 'fight': {
        // 大乱斗：独立主循环（击飞百分比 + 虚空淘汰 + 道具）
        if (this.smash) { this.smashFight(dt); break; }
        // 朝向交给 stepFighter 的自动锁定：任何状态都面向对手
        var pc = playerControl();
        var es = (this.enemies && this.enemies.length) ? this.enemies : [e];
        // I 必杀：先时间停滞 + 特写，再放饿虎扑食
        if (!this.specialCine && pc.special && this.mode === 'story' && p.alive && p.qi >= PHYS.SPECIAL_QI &&
            (p.state === 'idle' || p.state === 'walk' || p.state === 'block')) {
          this.specialCine = { t: 0, launched: false };
          p.qi = 0;
          p.invuln = Math.max(p.invuln || 0, 1.2);
          p.vx = 0;
          G.flash = 0.55; G.flashColor = '235,220,255';
          SFX.specialCharge();
        }
        if (this.specialCine) {
          this.specialCine.t += dt;
          if (!this.specialCine.launched) {
            p.invuln = Math.max(p.invuln || 0, 0.8);
            if (this.specialCine.t >= 0.56) {
              p.dir = e.x >= p.x ? 1 : -1;
              Combat.startAttack(p, 'special', 0);
              this.specialCine.launched = true;
              G.flash = 0.9; G.flashColor = '255,240,190';
              SFX.swipe();
            }
            break;
          }
          if (this.specialCine.t > 1.25) this.specialCine = null;
        }
        // 弗利撒第二战：金身无限血
        if (this.flisaPhase === 2) {
          p.hp = p.maxhp; p.alive = true;
          if (p.state === 'down') { p.state = 'idle'; p.st = 0; }
        }
        if (this.mode === 'duel' || this.mode === 'net') {
          // 本地双人：玩家2 用小键盘 + 方向键；联机：P2 输入来自客机
          stepFighter(p, pc, es, ARENA, dt, true);
          stepFighter(e, player2Control(), p, ARENA, dt, true);
          if (this.mode === 'net' && Netplay.role === 'host') Netplay.sendState(this);
        } else if (this.stage.script === 'jiangjieshi') {
          this.updateStoneBoss(dt, p, e);
          var stoneEc = { left: false, right: false, up: false, jump: false, light: false,
                 dash: false, ranged: false, heavy: false, block: false, special: false, hiss: false };
          stepFighter(p, pc, es, ARENA, dt, true);
          stepFighter(e, stoneEc, p, ARENA, dt, false);
          if (e.stoneHover) { e.y = 118 + Math.sin(G.t * 4.2) * 12; e.vy = 0; }
        } else if (this.stage.boss) {
          // 大运不出招：平时慢慢往前开，隔一段时间蓄力冲撞，撞到就是碾压
          if (e.charge > 0) {
            e.charge -= dt;
            e.speedMul = 5.5;
            if (e.charge <= 0) {
              e.charge = 0;
              e.speedMul = 1;
              e.chargeCd = rnd(2.0, 3.2);
              FX.dust(e.x - e.dir * 60, G.GY, -e.dir, 8);
            }
          } else {
            e.speedMul = 1;
            e.chargeCd = (e.chargeCd == null ? rnd(1.4, 2.2) : e.chargeCd) - dt;
            e.aiTurn = (e.aiTurn || 0) - dt;
            if (e.aiTurn <= 0) { e.aiTurn = 1.4; e.dir = p.x > e.x ? 1 : -1; }
            if (e.chargeCd <= 0 && Math.abs(p.x - e.x) > 300) {
              e.charge = 0.9;
              e.dir = p.x > e.x ? 1 : -1;
              G.kick(0.16, 10);
              FX.text(e.x + e.dir * 40, G.GY - 250, '冲！', '#ffae6a');
              VO.play('dayun');
            }
          }
          var bossEc = { left: e.dir < 0, right: e.dir > 0, up: false, jump: false, light: false,
                 dash: false, ranged: false, heavy: false, block: false, special: false, hiss: false };
          stepFighter(p, pc, es, ARENA, dt, true);
          stepFighter(e, bossEc, p, ARENA, dt, false);
        } else {
          stepFighter(p, pc, es, ARENA, dt, true);
          for (var ei = 0; ei < es.length; ei++) {
            var e2 = es[ei];
            var ec2 = aiControl(e2, p, dt);
            if (ec2.special && this.mode === 'story' && !this.specialCine && !this.aiSpecialFx) {
              this.startAiSpecial(e2);
            }
            // 鱼人众：远程兵不许近战、近战兵不许丢弹
            if (e2.noMelee) { ec2.light = false; ec2.heavy = false; }
            if (e2.noRanged) ec2.ranged = false;
            stepFighter(e2, ec2, p, ARENA, dt, false);
          }
        }
        for (var si = 0; si < es.length; si++) separate(p, es[si], dt);
        for (var si2 = 0; si2 < es.length; si2++) {
          for (var sj = si2 + 1; sj < es.length; sj++) separate(es[si2], es[sj], dt);
        }
        Shots.update(dt, p, es);
        if (this.stage.script === 'jiangjieshi') Meteors.update(dt);
        Chicks.update(dt, p);

        // 碾压：一旦被车身罩住就持续掉小血（不分冲撞还是被推到车底）
        if (this.stage.boss) {
          this.crushTick = Math.max(0, (this.crushTick || 0) - dt);
          var inside = p.alive && Math.abs(p.x - e.x) < (e.bodyW * 0.5 - 26) && p.y < 72;
          if (inside) {
            if (!this.crushShown) {
              this.crushShown = true;
              FX.text(p.x, G.GY - 160, '碾！', '#ff9f8f');
              VO.play('dayun');
            }
            if (this.crushTick <= 0) {
              this.crushTick = 0.11;
              p.hp = Math.max(0, p.hp - 3);
              p.flash = 0.05;
              // 被车带着走，同时往外挤一点，能挣脱
              p.vx = e.dir * 90 + sign(p.x - e.x) * 240;
              p.state = 'hurt'; p.st = 0; p.hurtDur = 0.13;
              G.shake = Math.max(G.shake, 3);   // 只震屏，不顿帧（顿帧会把节奏卡死）
              SFX.noise(0.05, 2200, 0.07);
              if (Math.random() < 0.45) FX.dust(p.x, G.GY, -e.dir, 2);
              if (p.hp <= 0) { p.alive = false; p.state = 'down'; p.st = 0; SFX.ko(); }
            }
          } else {
            this.crushShown = false;
          }
        }

        // —— 弗利撒剧本战 —— //
        if (this.stage.script === 'flisa') {
          if (this.flisaPhase === 1) {
            // 第一战必输：敌方血量锁死，玩家倒下 → 进图演出
            e.hp = e.maxhp; e.alive = true;
            if (!p.alive) {
              this.flisaStep = 0;
              this.flisaReveal = false;
              this.setPhase('flisaMid');
              this.flisaMidStep();
            }
          } else {
            // 第二战：敌方打不死无限血的金身基米
            if (!e.alive) {
              this.wins[0] = 1;
              this.triggerPerfect(p);
              this.setPhase('win');
              this.showBanner('胜利', 1.5, { y: 150, size: 74, w: 340, bg: '#5b3a12' });
            }
          }
        } else if (this.stage.waves) {
          // 鱼人众波次战（一局一胜）：全灭当前波 → 下一波；七人清完 → 胜
          var anyAlive = false;
          for (var wi = 0; wi < es.length; wi++) if (es[wi].alive) anyAlive = true;
          if (!p.alive) {
            this.wins[1] = 1;
            this.setPhase('defeat');
          } else if (!anyAlive) {
            if (this.waveIdx + 1 < this.stage.waves.length) {
              if (!this.wavePending) {
                this.wavePending = true;
                this.waveT = 1.15;
                this.showBanner('第 ' + (this.waveIdx + 2) + ' 波', 1.05,
                  { y: 168, size: 50, w: 340, bg: '#2f4b5b' });
              } else {
                this.waveT -= dt;
                if (this.waveT <= 0) {
                  this.wavePending = false;
                  this.spawnWave(this.waveIdx + 1);
                }
              }
            } else {
              this.wins[0] = 1;
              this.triggerPerfect(p);
              this.setPhase('win');
              this.showBanner('胜利', 1.5, { y: 150, size: 74, w: 340, bg: '#5b3a12' });
            }
          } else {
            this.wavePending = false;
          }
        } else if (!e.alive) {
          this.wins[0]++;
          if (this.mode === 'duel' || this.mode === 'net') {
            this.duelWinner = 1;
            this.setPhase('duelEnd');
            this.showBanner('玩家1 胜', 1.6, { y: 150, size: 60, w: 360, bg: '#5b3a12' });
          } else if (this.wins[0] >= (this.stage.rounds || 2)) {
            this.triggerPerfect(p);
            this.setPhase('win');
            this.showBanner('胜利', 1.5, { y: 150, size: 74, w: 340, bg: '#5b3a12' });
          } else {
            this.triggerPerfect(p);
            this.setPhase('roundEnd');
            this.showBanner('本回合胜', 1.1, { y: 176, size: 46, w: 320, bg: '#2f5b2a' });
          }
        } else if (!p.alive) {
          this.wins[1]++;
          if (this.mode === 'duel' || this.mode === 'net') {
            this.duelWinner = 2;
            this.setPhase('duelEnd');
            this.showBanner('玩家2 胜', 1.6, { y: 150, size: 60, w: 360, bg: '#5b2a2a' });
          } else if (this.wins[1] >= (this.stage.rounds || 2)) {
            this.setPhase(this.stone3DSim ? 'stone3DLose' : (this.stage.boss ? 'flatCat' : 'defeat'));
          } else {
            this.setPhase('roundEnd');
            this.showBanner('本回合败', 1.1, { y: 176, size: 46, w: 320, bg: '#5b2a2a' });
          }
        }
        break;
      }

      case 'roundEnd': {
        stepFighter(e, NOCTRL, p, ARENA, dt, false);
        stepFighter(p, NOCTRL, null, ARENA, dt, true);
        if (this.phaseT > 1.6) this.startRound(this.round + 1);
        break;
      }

      case 'win': {
        stepFighter(e, NOCTRL, p, ARENA, dt, false);
        stepFighter(p, NOCTRL, null, ARENA, dt, true);
        if (this.phaseT > 1.4) {
          p.state = 'win'; p.st = 0;
          if (this.stone3DSim) { this.finishStone3D(true); break; }
          if (this.replay) {
            if (this.stage.script === 'jiangjieshi') this.enterStone3D();
            else this.setPhase('clear');
            break;
          }
          this.setPhase('post');
          if (!this.say(this.storyOf('post'))) this.setPhase(this.stage.boss ? 'dayunStaff' : 'clear');
        }
        break;
      }

      case 'post': {
        stepFighter(p, NOCTRL, null, ARENA, dt, true);
        e.dir = 1;
        this.updateDialog(dt, function () {
          if (self.stage.id === 9) {
            // 弗利撒是 stageIdx 8；进讲解石前必须先落通关记录，否则最后显示 9/10
            Progress.mark(self.stageIdx);
            if (!Progress.cleared[9]) self.startStoneIntro();
            else self.setPhase('clear');
          }
          else if (self.stage.script === 'jiangjieshi') self.enterStone3D();
          else self.setPhase(self.stage.boss ? 'dayunStaff' : 'clear');
        });
        break;
      }

      case 'clear': {
        stepFighter(p, NOCTRL, null, ARENA, dt, true);
        if (G.hit('KeyJ') || G.hit('Space') || G.hit('Enter')) {
          Progress.mark(this.stageIdx);
          // 大狗嚼首次通关 → 直接衔接大运突发战；已打过大运就正常回图
          if (this.stageIdx === 3 && !Progress.cleared[4]) { this.startFinale(); }
          else { BGM.stop(); WorldMap.reset(); this.scene = 'map'; }
        }
        break;
      }

      case 'truckIn': {
        stepFighter(p, NOCTRL, null, this.bounds, dt, true);
        p.dir = 1;
        var kk = clamp(this.phaseT / 1.55, 0, 1);
        e.x = lerp(STAGE_W + 300, 1340, easeOutCubic(kk));
        e.dir = -1;
        e.state = 'walk';
        e.animT += dt;
        G.shake = Math.max(G.shake, 3 + 6 * (1 - kk));
        if (Math.random() < 0.5) FX.dust(e.x - 40, G.GY, -1, 2);
        if (kk >= 1) {
          this.setPhase('truckPre');
          if (!this.say(this.storyOf('pre'))) this.beginMatch();
        }
        break;
      }

      case 'truckPre': {
        stepFighter(p, NOCTRL, null, this.bounds, dt, true);
        p.dir = 1;
        e.dir = -1;
        this.updateDialog(dt, function () { self.beginMatch(); });
        break;
      }

      case 'stoneIn': {
        stepFighter(p, NOCTRL, null, this.bounds, dt, true);
        p.dir = 1;
        var sk = clamp(this.phaseT / 1.45, 0, 1);
        e.x = 1080; e.dir = -1;
        e.y = lerp(560, 0, easeOutCubic(sk));
        e.state = 'idle'; e.animT += dt;
        if (sk < 1 && Math.random() < 0.55) FX.dust(e.x, G.GY - Math.max(0, e.y), 0, 2);
        if (sk >= 1) {
          e.y = 0; G.shake = Math.max(G.shake, 14);
          FX.dust(e.x, G.GY, 0, 20); SFX.heavyHit();
          this.setPhase('stonePre');
          if (!this.say(this.storyOf('pre'))) this.beginMatch();
        }
        break;
      }

      case 'stonePre': {
        stepFighter(p, NOCTRL, null, this.bounds, dt, true);
        p.dir = 1; e.dir = -1;
        this.updateDialog(dt, function () { self.beginMatch(); });
        break;
      }

      case 'stoneTo3D': {
        // 先让 2D 黑场淡出，再拉起 3D；2D 主窗留在后台，3D 退出即可无缝接回
        if (!this.stone3DLaunched && this.phaseT > 0.62) this.launchStone3D();
        break;
      }

      case 'stone3DPre': {
        stepFighter(p, NOCTRL, null, ARENA, dt, true);
        this.updateDialog(dt, function () {
          self.setPhase('fight');
          self.showBanner('3D 格斗', 0.9, { y: 150, size: 54, w: 320, bg: '#39245e' });
        });
        break;
      }

      case 'stoneFinal': {
        stepFighter(p, NOCTRL, null, ARENA, dt, true);
        this.updateDialog(dt, function () { self.startFinalEnding(); });
        break;
      }

      case 'stone3DLose': {
        if (G.hit('KeyJ') || G.hit('Enter')) this.enterStone3D();
        break;
      }

      case 'endingBoom': {
        // 自爆先放完，不再立刻 THE END
        if (this.phaseT > 3.2 || (this.phaseT > 1.0 && (G.hit('KeyJ') || G.hit('Enter')))) {
          this.setPhase('legend');
        }
        break;
      }

      case 'legend': {
        BGM.playFade('stone_legend', 1.5);
        // 群猫膜拜 → 基战王 / 基霸
        // 机战王结语必须按 J 才进 THE END，不允许计时自动跳过
        if (this.phaseT > 2.8 && (G.hit('KeyJ') || G.hit('Enter'))) {
          BGM.stop();
          // 进结算：评分按整周目统计
          this.setHint(false);
          this.resultT = 0;
          this.resultStep = 0;
          this.resultRank = this.calcRank();
          this.resultVoiceDone = false;
          this.resultFlash = 0;
          this.setPhase('result');
        }
        break;
      }

      case 'result': {
        // 结算：数据逐条浮现 → 评级 + 语音 → 按 J 进 THE END（无 BGM）
        this.resultT += dt;
        var rows = 5, stepDur = 0.5;
        var want = Math.min(rows, Math.floor(this.resultT / stepDur) + 1);
        while (this.resultStep < want) {
          this.resultStep++;
          SFX.ui();
        }
        var rankAt = rows * stepDur + 0.5;
        if (this.resultT >= rankAt && !this.resultVoiceDone) {
          this.resultVoiceDone = true;
          this.resultFlash = 0.7;
          if (typeof VO !== 'undefined' && VO.play) VO.play(this.resultRank.voice);
          SFX.specialImpact();
          G.flash = 0.35; G.flashColor = '255,240,200';
        }
        if (this.resultFlash > 0) this.resultFlash = Math.max(0, this.resultFlash - dt);
        if (this.resultVoiceDone && this.resultT > rankAt + 0.9 &&
            (G.hit('KeyJ') || G.hit('Enter'))) {
          this.setPhase('ending');
        }
        break;
      }

      case 'ending': {
        if (this.phaseT > 3.0 && (G.hit('KeyJ') || G.hit('Enter') || G.hit('KeyR'))) {
          if (this.grantSkins()) this.setPhase('skinUnlock');
          else this.returnToMapFromEnding();
        }
        break;
      }

      case 'skinUnlock': {
        if (this.phaseT > 0.8 && (G.hit('KeyJ') || G.hit('Enter') || G.hit('KeyR'))) {
          this.returnToMapFromEnding();
        }
        break;
      }

      case 'smashEnd': {
        // 结算菜单：再来一局 / 重新选择 / 返回大街
        if (this.smashEndSel == null) this.smashEndSel = 0;
        if (this.phaseT > 0.25) {
          if (G.hit('KeyW') || G.hit('ArrowUp')) { this.smashEndSel = (this.smashEndSel + 2) % 3; SFX.ui(); }
          if (G.hit('KeyS') || G.hit('ArrowDown')) { this.smashEndSel = (this.smashEndSel + 1) % 3; SFX.ui(); }
          if (G.hit('KeyJ') || G.hit('Numpad1') || G.hit('Enter')) {
            SFX.unlock();
            var sel = this.smashEndSel;
            if (sel === 0) {
              // 再来一局：同图同模式直接重开
              this.enterSmash(this.smashMapIdx, this.smashMode);
            } else {
              BGM.stop();
              this.smash = false;
              Plat.restoreDefault();
              if (sel === 1) {
                // 重新选择：回大乱斗菜单
                this.enterDuelMenu();
              } else {
                // 返回大街
                WorldMap.reset();
                this.scene = 'map';
              }
            }
          }
        }
        break;
      }

      case 'flisaMid': {
        // 弗利撒篇图演出：先对白 → 对白说完再揭示整屏图（J 继续）→ 下一幕
        if (this.flisaReveal) {
          if (G.hit('KeyJ') || G.hit('Enter') || G.hit('Numpad1')) {
            this.flisaStep++;
            this.flisaReveal = false;
            this.flisaMidStep();
          }
        } else {
          this.updateDialog(dt, function () {
            var mid = self.storyOf('mid') || [];
            var blk = mid[self.flisaStep] || {};
            self.flisaReveal = true;
            // 块内曲目和图片一起揭示（如 scene_hair 的觉醒曲）
            if (blk.bgm) BGM.play(blk.bgm);
          });
        }
        break;
      }

      case 'flatCat': {
        if (G.hit('KeyJ') || G.hit('Space')) this.replayStage();
        break;
      }

      case 'dayunStaff': {
        stepFighter(p, NOCTRL, null, this.bounds, dt, true);
        p.dir = 1;
        if (!this.staffStarted) {
          this.staffStarted = true;
          this.staffSaid = false;
          this.staffX = 1200;
        }
        this.staffX = lerp(this.staffX, 900, Math.min(1, dt * 3.2));
        if (!this.staffSaid && this.staffX < 1035) {
          this.staffSaid = true;
          this.say([{ who: '工作人员', text: '咦，怎么这里有一只还没绝育的小猫咪？' }]);
        }
        if (this.staffSaid && this.dialog) {
          this.updateDialog(dt, function () { self.setPhase('dayunAfter'); });
        } else if (this.staffSaid && !this.dialog) {
          this.setPhase('dayunAfter');
        }
        break;
      }

      case 'dayunAfter': {
        // 大运战后：删掉工作人员/THE END，只留一声可跳过的惨叫
        if (!this.meowPlayed) {
          this.meowPlayed = true;
          BGM.stop();
          VO.play('meow');
        }
        if (this.phaseT > 10.2 || (this.phaseT > 0.8 &&
            (G.hit('KeyJ') || G.hit('Space') || G.hit('Enter')))) {
          VO.stopAll();
          BGM.stop();
          Progress.mark(4);
          this.player.name = '基米（绝育）';
          this.setHint(false);
          this.dayunLegendIdx = -1;
          this.dayunLegendLineT = 0;
          this.setPhase('dayunLegend');
        }
        break;
      }

      case 'dayunLegend': {
        // 大运 → 第 6 关：一条一条按 J 浮现文本，不自动全跳
        this.dayunLegendLineT = (this.dayunLegendLineT || 0) + dt;
        if (G.hit('KeyJ') || G.hit('Space') || G.hit('Enter')) {
          this.dayunLegendIdx = (this.dayunLegendIdx || 0) + 1;
          this.dayunLegendLineT = 0;
          SFX.ui();
          if (this.dayunLegendIdx >= DAYUN_LEGEND_LINES.length) {
            this.setHint(true);
            WorldMap.setArea('wild');
            this.loadStage(5);
          }
        }
        break;
      }

      case 'defeat': {
        if (G.hit('KeyR') || G.hit('KeyJ')) this.retry();
        break;
      }

      case 'lose': {
        stepFighter(p, NOCTRL, null, ARENA, dt, true);
        stepFighter(e, NOCTRL, p, ARENA, dt, false);
        if (G.hit('KeyR') || G.hit('KeyJ')) this.retry();
        break;
      }

      case 'duelEnd': {
        stepFighter(p, NOCTRL, null, ARENA, dt, true);
        stepFighter(e, NOCTRL, null, ARENA, dt, this.mode === 'duel');
        if (G.hit('KeyJ') || G.hit('Numpad1') || G.hit('Enter')) {
          BGM.stop();
          if (this.mode === 'net' && typeof Netplay !== 'undefined') {
            Netplay.sendQuit();
            Netplay.disconnect();
          }
          this.mode = 'story';
          WorldMap.reset();
          this.scene = 'map';
        }
        break;
      }
    }

    var inBattle = (this.phase === 'fight' || this.phase === 'roundIntro' ||
                    this.phase === 'roundEnd' || this.phase === 'tutorial' ||
                    this.phase === 'faceoff' || this.phase === 'duelEnd');
    // 打赢大运 → 结算/对白/压瘪图一路放胜利曲（黑屏惨叫段保持无伴奏）
    var bossWin = this.stage && this.stage.boss &&
      (this.phase === 'win' || this.phase === 'post' || this.phase === 'dayunStaff');
    // 对白块自带 bgm 时让对白曲优先，别和自动切换抢（防叠音/防"忘记切换"）
    var dlgBgm = !!(this.dialog && this.dialog.lines && this.dialog.lines[this.dialog.i] &&
                    this.dialog.lines[this.dialog.i].bgm);
    if (this.phase === 'flisaMid') {
      // 演出序列自管 BGM（觉醒幕会切严肃曲），这里不动
    } else if (dlgBgm) {
      // 对白曲刚由 say() 播出，这里不动
    } else if (inBattle) {
      // 弗利撒第二战（金身反杀）压严肃曲
      if (this.flisaPhase === 2 && this.stage && this.stage.script === 'flisa') BGM.play('flisa_serious');
      else BGM.play((this.stage && this.stage.battleBgm) || 'battle');
    }
    else if (bossWin) BGM.play('dayun_win');
    else if (this.phase === 'post' && this.stage && this.stage.postBgm) BGM.play(this.stage.postBgm);
    else if (this.phase === 'stoneFinal') BGM.play('stone_ending');
    else if (this.phase === 'endingBoom' || this.phase === 'legend') { /* 结局曲继续 */ }
    else if (this.phase === 'ending') BGM.stop();
    else if ((this.phase === 'pre' || this.phase === 'post' || this.phase === 'truckPre' ||
              this.phase === 'stoneIn' || this.phase === 'stonePre' || this.phase === 'stone3DPre') &&
             this.stage && this.stage.storyBgm) BGM.play(this.stage.storyBgm);
    else BGM.stop();

    // 推进/剧情时跟着人走；打起来才跟两人中点
    // 大乱斗有自己的缩放相机（Smash.updateCam），这里绝不能写 camX，否则贴图双重偏移
    if (this.smash) return;
    var fightCam = (this.phase === 'truckIn' || this.phase === 'faceoff' || this.phase === 'fight' ||
                    this.phase === 'roundIntro' || this.phase === 'roundEnd' ||
                    this.phase === 'tutorial' || this.phase === 'win' || this.phase === 'lose');
    var mid = (fightCam && this.enemy) ? (p.x + this.enemy.x) / 2 : p.x;
    this.camTarget = clamp(mid - G.W / 2, 0, STAGE_W - G.W);
    this.camX = lerp(this.camX, this.camTarget, Math.min(1, dt * 5.2));
  },

  /* ---------- 绘制 ---------- */
  drawResult: function (g) {
    var T = this.resultT || 0;
    var bg = g.createLinearGradient(0, 0, 0, G.H);
    bg.addColorStop(0, '#0a0710'); bg.addColorStop(0.5, '#1a1024'); bg.addColorStop(1, '#07050c');
    g.fillStyle = bg; g.fillRect(0, 0, G.W, G.H);
    // 放射底纹
    g.save(); g.globalAlpha = 0.09; g.strokeStyle = '#ffd98a'; g.lineWidth = 1;
    for (var i = 0; i < 24; i++) {
      var ang = i * Math.PI * 2 / 24 + T * 0.05;
      g.beginPath(); g.moveTo(G.W / 2, G.H / 2);
      g.lineTo(G.W / 2 + Math.cos(ang) * 900, G.H / 2 + Math.sin(ang) * 900); g.stroke();
    }
    g.restore();

    UI.txtOut(g, '通关结算', 42, 54, 30, '#ffe9c6', 'rgba(18,8,14,.9)', 6, 'left');
    UI.txt(g, '本周目战绩', 44, 78, 13, 'rgba(220,200,176,.75)', 'left');

    var cx = 352, top = 96, gap = 72;
    var rows = 5;
    var grow = clamp(T / 0.45, 0, 1);
    g.save();
    g.strokeStyle = '#8a5a32'; g.lineWidth = 9; g.lineCap = 'round';
    g.beginPath(); g.moveTo(cx, top); g.lineTo(cx, top + (rows - 1) * gap * grow + 30 * grow); g.stroke();
    g.strokeStyle = 'rgba(255,214,150,.5)'; g.lineWidth = 3;
    g.beginPath(); g.moveTo(cx - 2, top); g.lineTo(cx - 2, top + (rows - 1) * gap * grow + 30 * grow); g.stroke();
    g.restore();

    var st = this.runStats || { melee: 0, ranged: 0, deaths: 0, maxCombo: 0 };
    var total = Math.round((st.melee || 0) + (st.ranged || 0));
    var pct = this.resultRank ? this.resultRank.pct : 0;
    var data = [
      ['PERFECT', String((typeof Progress !== 'undefined' ? Progress.perfect : 0)) + ' 次'],
      ['最大连击', String(st.maxCombo || 0) + ' 连'],
      ['总伤害', String(total)],
      ['远程占比', Math.round(pct * 100) + '%'],
      ['失败次数', String(st.deaths || 0) + ' 次']
    ];
    for (var k = 0; k < rows; k++) {
      var at = 0.28 + k * 0.5;
      if (T < at) continue;
      var kk = clamp((T - at) / 0.26, 0, 1);
      var pop = 1 + Math.sin(kk * Math.PI) * 0.26;
      var y = top + 18 + k * gap;
      var r = 21 * (0.45 + 0.55 * kk) * pop;
      g.save();
      g.globalAlpha = clamp(kk * 1.6, 0, 1);
      var gg = g.createRadialGradient(cx - r * 0.35, y - r * 0.4, r * 0.2, cx, y, r);
      gg.addColorStop(0, '#ffb27a'); gg.addColorStop(0.6, '#d1442f'); gg.addColorStop(1, '#7d1d14');
      g.fillStyle = gg;
      g.beginPath(); g.arc(cx, y, r, 0, Math.PI * 2); g.fill();
      g.strokeStyle = 'rgba(255,225,180,.75)'; g.lineWidth = 2; g.stroke();
      g.fillStyle = 'rgba(255,255,255,.5)';
      g.beginPath(); g.arc(cx - r * 0.34, y - r * 0.38, r * 0.22, 0, Math.PI * 2); g.fill();
      g.restore();

      var slide = (1 - kk) * 26;
      g.save(); g.globalAlpha = clamp(kk * 1.5, 0, 1);
      UI.txt(g, data[k][0], cx + 58 - slide, y - 2, 15, 'rgba(226,208,182,.9)', 'left');
      UI.txtOut(g, data[k][1], cx + 58 - slide, y + 24, 25, '#fff0c8', 'rgba(20,8,14,.9)', 5, 'left');
      g.restore();
    }

    var rankAt = rows * 0.5 + 0.5;
    if (T >= rankAt && this.resultRank) {
      var rk = this.resultRank;
      var rk2 = clamp((T - rankAt) / 0.35, 0, 1);
      var sc = 1.5 - 0.5 * rk2;
      var isWheel = rk.key === 'wheel';
      g.save();
      g.globalAlpha = rk2;
      g.translate(716, 268);
      g.scale(sc, sc);
      UI.txtOut(g, isWheel ? '轮椅' : rk.label, 0, 0, isWheel ? 88 : 138, rk.color, 'rgba(16,6,12,.95)', 10, 'center');
      g.restore();
      g.save(); g.globalAlpha = rk2;
      UI.txt(g, isWheel ? '远程伤害占比过高' : ('评级 ' + rk.label), 716, 330, 15, 'rgba(240,220,196,.82)', 'center');
      g.restore();
      g.save();
      g.globalAlpha = 0.28 * rk2;
      g.strokeStyle = 'rgba(' + rk.glow + ',1)';
      g.lineWidth = 3;
      g.beginPath(); g.arc(716, 244, 118 + Math.sin(T * 3) * 8, 0, Math.PI * 2); g.stroke();
      g.restore();
    }

    if (this.resultVoiceDone && this.resultT > rows * 0.5 + 1.4) {
      g.save(); g.globalAlpha = 0.6 + Math.sin(T * 4) * 0.2;
      UI.txt(g, '按 J 结束', G.W / 2, G.H - 28, 15, 'rgba(255,235,205,.9)', 'center');
      g.restore();
    }
  },

  drawSkinUnlock: function (g) {
    var bg = g.createLinearGradient(0, 0, 0, G.H);
    bg.addColorStop(0, '#090611'); bg.addColorStop(0.55, '#21122c'); bg.addColorStop(1, '#08070d');
    g.fillStyle = bg; g.fillRect(0, 0, G.W, G.H);
    g.save(); g.globalAlpha = 0.18; g.strokeStyle = '#ffe6a8'; g.lineWidth = 1;
    for (var i = -8; i < 20; i++) {
      g.beginPath(); g.moveTo(i * 90, 0); g.lineTo(i * 90 + 260, G.H); g.stroke();
    }
    g.restore();
    var a = clamp((this.phaseT - 0.05) / 0.45, 0, 1);
    g.save(); g.globalAlpha = a;
    UI.txtOut(g, 'SKIN UNLOCKED', G.W / 2, 74, 42, '#ffe8a3', 'rgba(22,8,16,.94)', 8, 'center');
    UI.txt(g, '新皮肤已加入多人角色选择', G.W / 2, 108, 15, 'rgba(235,220,255,.82)', 'center');
    var list = this.skinUnlockList || [];
    var n = Math.max(1, list.length);
    var cardW = 280, gap = 34;
    for (var k = 0; k < list.length; k++) {
      var key = list[k];
      var isJ = key === 'jiniang';
      var name = isJ ? '基娘' : '耄耋老师·娘化';
      var cond = isJ ? '累计 10 PERFECT' : '全关卡 PERFECT（必输战除外）';
      var cx = G.W / 2 + (k - (n - 1) / 2) * (cardW + gap);
      var cy = 136;
      UI.panel(g, cx - cardW / 2, cy, cardW, 296, 12,
        isJ ? 'rgba(90,70,130,.28)' : 'rgba(130,80,40,.28)',
        isJ ? 'rgba(200,170,255,.65)' : 'rgba(255,195,120,.65)', 2);
      var pkey = isJ ? 'jiniang_p' : 'maodie_chan_p';
      if (!Sprites.drawPortrait(g, pkey, { x: cx, y: cy + 186, height: 186, alpha: 0.98 })) {
        UI.txt(g, name, cx, cy + 160, 24, '#fff0c8', 'center');
      }
      UI.txtOut(g, name, cx, cy + 244, 22, isJ ? '#e4d4ff' : '#ffe0b0', 'rgba(12,8,16,.9)', 5, 'center');
      UI.txt(g, cond, cx, cy + 272, 13, 'rgba(245,225,185,.85)', 'center');
    }
    g.restore();
    if (this.phaseT > 0.8) {
      g.save();
      UI.panel(g, G.W / 2 - 104, G.H - 74, 208, 34, 9, 'rgba(10,8,16,.72)', 'rgba(255,220,170,.28)', 1.5);
      g.globalAlpha = 0.72 + Math.sin(this.phaseT * 4) * 0.18;
      UI.txt(g, '按 J 返回决斗场', G.W / 2, G.H - 51, 14, 'rgba(255,238,210,.95)', 'center');
      g.restore();
    }
  },

  draw: function () {
    var g = G.ctx;
    g.setTransform(G.dpr, 0, 0, G.dpr, 0, 0);
    g.clearRect(0, 0, G.W, G.H);

    if (this.phase === 'skinUnlock') { this.drawSkinUnlock(g); return; }
    if (this.phase === 'result') { this.drawResult(g); return; }
    if (this.phase === 'flatCat' || this.phase === 'defeat') {
      this.drawEnding(g);
      return;
    }
    if (this.phase === 'dayunStaff') {
      Stage.draw(g, this.camX, this.stage.tint, this.stage.scene);
      if (this.player) this.drawFighter(g, this.player);
      var staffX = (this.staffX || 900) - this.camX;
      if (!Sprites.draw(g, 'staff', {
        x: staffX, y: G.GY, dir: -1, scale: 1, height: 300,
        t: this.phaseT, state: 'idle', phase: 0
      })) {
        g.fillStyle = '#e8dfc8';
        g.fillRect(staffX - 28, G.GY - 300, 56, 300);
      }
      UI.banner(g, this.banner);
      UI.dialogue(g, this.dialog);
      return;
    }
    if (this.phase === 'dayunAfter') {
      g.fillStyle = '#05070a';
      g.fillRect(0, 0, G.W, G.H);
      UI.txt(g, '…', G.W / 2, G.H / 2 - 10, 34, 'rgba(230,230,230,.55)', 'center');
      UI.txt(g, '按 J 跳过', G.W / 2, G.H - 54, 13, 'rgba(200,190,170,.55)', 'center');
      return;
    }
    if (this.phase === 'dayunLegend') {
      g.fillStyle = '#020307'; g.fillRect(0, 0, G.W, G.H);
      var shown = this.dayunLegendIdx == null ? -1 : this.dayunLegendIdx;
      var lineT = this.dayunLegendLineT || 0;
      for (var i = 0; i <= shown && i < DAYUN_LEGEND_LINES.length; i++) {
        var a1 = clamp(lineT / 0.42, 0, 1);
        var yy = 112 + i * 44;
        var sz = (i === DAYUN_LEGEND_LINES.length - 1) ? 34 : 21;
        var col = (i === DAYUN_LEGEND_LINES.length - 1) ? 'rgba(255,120,105,.96)' : 'rgba(242,232,210,.94)';
        g.save(); g.globalAlpha = a1;
        UI.txt(g, DAYUN_LEGEND_LINES[i], G.W / 2, yy, sz, col, 'center');
        g.restore();
      }
      g.save(); g.globalAlpha = 0.5 + Math.sin(this.phaseT * 4) * 0.18;
      var tip = shown >= DAYUN_LEGEND_LINES.length - 1 ? '按 J 前往下一关' : '按 J 继续';
      UI.txt(g, tip, G.W / 2, G.H - 44, 13, 'rgba(220,200,170,.8)', 'center');
      g.restore();
      return;
    }
    if (this.phase === 'stoneTo3D') {
      // 不从独立加载页切走：直接在当前战场画面上压黑，像镜头淡出
      var fk = clamp(this.phaseT / 0.55, 0, 1);
      Stage.draw(g, this.camX, this.stage.tint, this.stage.scene);
      if (this.player) this.drawFighter(g, this.player);
      if (this.enemy) this.drawFighter(g, this.enemy);
      g.fillStyle = 'rgba(4,4,9,' + fk.toFixed(3) + ')';
      g.fillRect(0, 0, G.W, G.H);
      g.save();
      g.globalAlpha = fk * 0.35;
      var rg = g.createRadialGradient(G.W / 2, G.H / 2, 30, G.W / 2, G.H / 2, 300);
      rg.addColorStop(0, 'rgba(110,60,180,.35)'); rg.addColorStop(1, 'rgba(10,8,20,0)');
      g.fillStyle = rg; g.fillRect(0, 0, G.W, G.H);
      g.restore();
      return;
    }
    if (this.phase === 'stone3DLose') {
      g.fillStyle = '#080912'; g.fillRect(0, 0, G.W, G.H);
      UI.centerCard(g, '3D 格斗 · 败北', '按 J 再战', 1);
      return;
    }
    if (this.phase === 'endingBoom') {
      if (!Sprites.drawFull(g, 'ending_explosion', 1)) {
        var eg = g.createRadialGradient(G.W / 2, G.H / 2, 20, G.W / 2, G.H / 2, G.W * 0.7);
        eg.addColorStop(0, '#fff1b0'); eg.addColorStop(0.25, '#ff8a3d'); eg.addColorStop(0.65, '#4b2350'); eg.addColorStop(1, '#080b18');
        g.fillStyle = eg; g.fillRect(0, 0, G.W, G.H);
      }
      g.fillStyle = 'rgba(5,6,14,' + clamp(this.phaseT * 0.10, 0, 0.46) + ')';
      g.fillRect(0, 0, G.W, G.H);
      if (this.phaseT > 1.2) {
        g.save();
        g.globalAlpha = clamp((this.phaseT - 1.2) / 0.8, 0, 1) * 0.72;
        UI.txt(g, '……', G.W / 2, G.H - 86, 26, 'rgba(255,235,205,.9)', 'center');
        g.restore();
      }
      return;
    }
    if (this.phase === 'legend') {
      if (!Sprites.drawFull(g, 'legend_worship', 1)) {
        g.fillStyle = '#080b18'; g.fillRect(0, 0, G.W, G.H);
      }
      // 底部压暗，保证结语可读
      var lg = g.createLinearGradient(0, G.H - 260, 0, G.H);
      lg.addColorStop(0, 'rgba(3,4,10,0)');
      lg.addColorStop(0.55, 'rgba(3,4,10,.58)');
      lg.addColorStop(1, 'rgba(3,4,10,.92)');
      g.fillStyle = lg; g.fillRect(0, G.H - 260, G.W, 260);
      var la = clamp(this.phaseT / 1.2, 0, 1);
      g.save(); g.globalAlpha = la;
      UI.txt(g, '就这样，基米打败了，宇宙中所有的强敌和邪恶', G.W / 2, G.H - 158, 18, 'rgba(255,246,220,.94)', 'center');
      UI.txt(g, '成为了名副其实的——', G.W / 2, G.H - 132, 17, 'rgba(255,235,190,.88)', 'center');
      UI.txtOut(g, '基 战 王 ！', G.W / 2, G.H - 82, 54, '#ffe6a0', 'rgba(25,10,12,.92)', 10, 'center');
      UI.txt(g, '后世尊称　基霸', G.W / 2, G.H - 38, 21, 'rgba(255,225,170,.92)', 'center');
      g.restore();
      if (this.phaseT > 2.8) {
        g.save(); g.globalAlpha = 0.55 + Math.sin(this.phaseT * 4) * 0.15;
        UI.txt(g, '按 J 继续', G.W - 80, G.H - 14, 12, 'rgba(255,240,205,.8)', 'right');
        g.restore();
      }
      return;
    }
    if (this.phase === 'ending') {
      g.fillStyle = '#03040a'; g.fillRect(0, 0, G.W, G.H);
      if (this.phaseT > 0.55) {
        var ea = clamp((this.phaseT - 0.55) / 0.7, 0, 1);
        g.save(); g.globalAlpha = ea;
        UI.txtOut(g, 'THE END', G.W / 2, G.H / 2 + 10, 78, '#fff1c9', 'rgba(20,8,18,.88)', 12, 'center');
        UI.txt(g, '全 剧 终', G.W / 2, G.H / 2 + 62, 20, 'rgba(255,225,180,.85)', 'center');
        g.restore();
      }
      if (this.phaseT > 3.0) UI.txt(g, '按 J / R 返回决斗场', G.W / 2, G.H - 40, 14, 'rgba(255,235,205,.72)', 'center');
      return;
    }
    if (G.debug === 'scale') {
      g.fillStyle = '#101a20'; g.fillRect(0, 0, G.W, G.H);
      g.strokeStyle = '#e2503f'; g.lineWidth = 2;
      g.strokeRect(380, 122, 320, 330);
      var im = Sprites.get('dayun');
      Sprites.draw(g, 'dayun', { x: 540, y: 452, dir: 1, scale: 1, height: 330, state: 'idle', t: 0 });
      UI.txt(g, '目标框 320x330 · 图 ' + (im ? im.width + 'x' + im.height : '未加载'), 20, 30, 14, '#9fc0b8');
      return;
    }
    if (G.debug === 'poses') { this.drawPoses(g); return; }
    if (G.debug === 'art') { this.drawArtSheet(g); return; }
    if (G.debug === 'frames') { this.drawFrameSheet(g); return; }
    if (G.debug === 'feet') { this.drawFeetSheet(g); return; }

    if (this.scene === 'title') {
      // 终极奖励：全关卡 Perfect + 大乱斗全地图/全角色各赢一场 → 换主视觉
      var tUnlocked = (typeof Progress !== 'undefined' && Progress && Progress.titleSkin);
      if (Sprites.drawFull(g, tUnlocked ? 'title_bg2' : 'title_bg', 1)) {
        var tg = g.createLinearGradient(0, 0, 0, G.H);
        if (tUnlocked) {
          tg.addColorStop(0, 'rgba(6,10,14,.46)');
          tg.addColorStop(0.42, 'rgba(6,10,14,.06)');
          tg.addColorStop(0.78, 'rgba(6,10,14,.26)');
          tg.addColorStop(1, 'rgba(6,10,14,.66)');
        } else {
          tg.addColorStop(0, 'rgba(6,12,14,.72)');
          tg.addColorStop(0.45, 'rgba(6,12,14,.18)');
          tg.addColorStop(0.75, 'rgba(6,12,14,.30)');
          tg.addColorStop(1, 'rgba(6,12,14,.80)');
        }
        g.fillStyle = tg;
        g.fillRect(0, 0, G.W, G.H);
        UI.title(g, G.t, true, tUnlocked);
      } else {
        Stage.draw(g, 820, null);
        Art.draw(g, LOOKS.jimi, {
          character: 'jimi',
          x: 706, y: G.GY, dir: -1, scale: 1.15,
          t: G.t, state: 'idle', phase: 0
        });
        UI.title(g, G.t, false);
      }
      return;
    }

    if (this.scene === 'gallery') { Gallery.draw(g); return; }
    if (this.scene === 'map') { WorldMap.draw(g); return; }
    if (this.scene === 'duelMenu') { UI.duelMenu(g, this.menuMap, this.menuMode); return; }
    if (this.scene === 'charSelect') {
      UI.charSelect(g, MULTI_ROSTER, this.charStage, this.charCursor, this.menuChar1, this.menuChar2, this.menuChar1Random, this.menuChar2Random);
      return;
    }
    if (this.scene === 'netWait') {
      UI.duelMenu(g, this.menuMap, 2);
      var np = (typeof Netplay !== 'undefined') ? Netplay : { role: null, room: '----', url: '' };
      UI.centerCard(g,
        np.role === 'guest' ? '已连接 · 等主机开局…' : ('等待对手 · 房间码 ' + (np.room || '----')),
        np.role === 'host'
          ? ('让对方打开 index.html?net=guest&room=' + (np.room || '') + '&ip=你的IP（先跑 node netplay/server.js）')
          : ('连接 ' + np.url + '　ESC 退出等待'),
        1);
      UI.txt(g, '按 ESC 退出等待', G.W / 2, G.H - 42, 16, 'rgba(255,225,180,.9)', 'center');
      return;
    }

    // 大乱斗：整场套缩放变换（取景明显比剧情战大）
    if (this.smash && this.phase !== 'defeat') {
      var cam = this.smashCam;
      var zp2 = (G.camKick > 0 && !G.reduceMotion) ? (1 + G.camKick * 0.028) : 1;
      var z = cam.zoom * zp2;
      g.save();
      g.translate(G.W / 2 - cam.x * z, G.H / 2 - (G.GY - cam.h) * z);
      g.scale(z, z);
      g.translate(G.shakeX / z, G.shakeY / z);
      Smash.drawMap(g, this.smashMap);
      var slist = [this.player].concat(this.enemies || []);
      slist.sort(function (a, b) { return a.x - b.x; });
      for (var si = 0; si < slist.length; si++) {
        if (slist[si].alive || slist[si].state === 'down') this.drawFighter(g, slist[si]);
      }
      Smash.drawItems(g);
      Shots.draw(g, 0);
      FX.draw(g);
      g.restore();
      UI.smashHUD(g, this.player, this.enemies || []);
      UI.banner(g, this.banner);
      if (this.phase === 'smashEnd') {
        UI.smashEndCard(g, this.smashResult, this.smashEndSel | 0, this.titleSkinUnlocked);
      }
      return;
    }

    // 弗利撒篇图演出：对白期间只画场景，对白说完才整屏揭示插图
    if (this.phase === 'flisaMid') {
      var mid = this.storyOf('mid') || [];
      var blk = mid[this.flisaStep] || {};
      if (this.flisaReveal) {
        if (!Sprites.drawFull(g, blk.img, 1)) {
          var bgg = g.createLinearGradient(0, 0, 0, G.H);
          bgg.addColorStop(0, '#101428'); bgg.addColorStop(1, '#241420');
          g.fillStyle = bgg; g.fillRect(0, 0, G.W, G.H);
        }
        g.fillStyle = 'rgba(0,0,0,.12)';
        g.fillRect(0, 0, G.W, G.H);
        g.fillStyle = 'rgba(255,240,215,.85)';
        g.font = '14px sans-serif';
        g.textAlign = 'center';
        g.fillText('按 J / 小键盘1 继续', G.W / 2, G.H - 42);
      } else {
        Stage.draw(g, this.camX, this.stage.tint, this.stage.scene);
      }
      UI.banner(g, this.banner);
      if (!this.flisaReveal) UI.dialogue(g, this.dialog);
      return;
    }
    if (this.scene === 'allclear') {
      Stage.draw(g, 0, null);
      UI.centerCard(g, '全 剧 终', '五关打完 · 按 R 回到标题', 1);
      if (G.hit('KeyR')) { this.scene = 'title'; }
      return;
    }

    g.save();
    // 相机回弹：重击瞬间取景放大一瞬（juice）
    if (G.camKick > 0 && !G.reduceMotion) {
      var zp = 1 + G.camKick * 0.028;
      g.translate(G.W / 2, G.H / 2);
      g.scale(zp, zp);
      g.translate(-G.W / 2, -G.H / 2);
    }
    g.translate(G.shakeX, G.shakeY);

    Stage.draw(g, this.camX, this.stage.tint, this.stage.scene);

    var storyMode = (this.phase === 'pre' || this.phase === 'post' || this.phase === 'stonePre' ||
                     this.phase === 'stone3DPre' || this.phase === 'stoneFinal') && this.enemy &&
      Sprites.get('jimi_p') && Sprites.get(this.enemy.def.key + '_p');

    if (!storyMode) {
      var list = [];
      var elist = (this.enemies && this.enemies.length) ? this.enemies : (this.enemy ? [this.enemy] : []);
      for (var li = 0; li < elist.length; li++) {
        // 波次战：倒下的鱼人直接退场，不留尸体
        if (this.stage && this.stage.waves && !elist[li].alive) continue;
        list.push(elist[li]);
      }
      if (this.player) list.push(this.player);
      list.sort(function (a, b) { return a.x - b.x; });
      for (var i = 0; i < list.length; i++) this.drawFighter(g, list[i]);
    }

    Shots.draw(g, this.camX);
    if (this.stage && this.stage.script === 'jiangjieshi') Meteors.draw(g, this.camX);
    Chicks.draw(g, this.camX);
    FX.draw(g);
    g.restore();

    // 全屏闪白（重击/必杀/完美格挡）——盖在场景上、HUD 之下
    // 限频防光敏：热期只留微亮；reduceMotion 同样压暗
    if (G.flash > 0) {
      var fa = G._flashHot ? 0.14 : 0.5;
      if (G.reduceMotion) fa = Math.min(fa, 0.18);
      g.save();
      g.globalAlpha = Math.min(fa, G.flash);
      g.fillStyle = 'rgba(' + (G.flashColor || '255,255,255') + ',1)';
      g.fillRect(0, 0, G.W, G.H);
      g.restore();
    }

    if ((this.phase === 'faceoff' || this.phase === 'roundIntro') && this.countdown > 0) {
      UI.countdown(g, this.countdown);
      if (this.phase === 'roundIntro') {
        UI.txtOut(g, '第 ' + this.round + ' 回合', G.W / 2, G.H / 2 - 96, 26, '#ffe9c8', 'rgba(24,12,10,.8)', 6, 'center');
      }
    }

    // 剧情阶段：立绘舞台
    if (this.phase === 'pre' || this.phase === 'post' || this.phase === 'stonePre' ||
        this.phase === 'stone3DPre' || this.phase === 'stoneFinal') {
      this.drawStoryStage(g);
    }

    var hudOn = (this.phase === 'faceoff' || this.phase === 'roundIntro' || this.phase === 'fight' ||
                 this.phase === 'roundEnd' || this.phase === 'tutorial' ||
                 this.phase === 'win' || this.phase === 'lose' || this.phase === 'defeat' ||
                 this.phase === 'duelEnd');
    if (hudOn) {
      UI.drawHUD(g, this.player, this.enemy, G.dt,
        (this.stage && this.stage.waves) ? this.enemies : null);
      UI.winPips(g, this.wins[0], this.wins[1], this.mode === 'duel' ? (this.stage.rounds || 1) : 2);
    }
    if (this.phase === 'tutorial' && this.tutorial) {
      var tstep = TUTORIAL[Math.min(this.tutorial.step, TUTORIAL.length - 1)];
      UI.tutorialPanel(g, {
        key: tstep.key, name: tstep.name, hint: tstep.hint,
        step: Math.min(this.tutorial.step, TUTORIAL.length - 1),
        total: TUTORIAL.length, flash: this.tutorial.flash
      });
    }
    else if (this.phase === 'post' || this.phase === 'clear' || this.phase === 'stoneFinal') {
      // 剧情阶段只留名字条，不显示血
      UI.nameTag(g, this.player);
      UI.nameTagRight(g, this.enemy);
    }

    if (this.phase === 'fight' && this.player.combo >= 2) {
      var a = clamp(this.player.comboT / 0.5, 0, 1);
      g.save();
      g.globalAlpha = a;
      UI.txtOut(g, this.player.combo + ' 连', 92, 492, 30, '#ffe9a8', 'rgba(30,16,10,.85)', 7, 'left');
      g.restore();
    }

    UI.banner(g, this.banner);
    UI.dialogue(g, this.dialog);

    if ((this.phase === 'intro' || this.phase === 'approach') && this.chapterA > 0) {
      UI.chapter(g, this.stage.title, this.stage.place, this.chapterA, this.stage.todo);
    }

    if (this.phase === 'clear') {
      UI.centerCard(g, this.stage.title.split(' · ')[0] + ' 完', '按 J 回 沈阳大街', 1);
    }
    if (this.phase === 'lose') {
      UI.centerCard(g, '败北', '按 J / R 再来一次', 1);
    }
    if (this.phase === 'duelEnd') {
      UI.centerCard(g, this.duelWinner === 1 ? '玩家1 胜' : '玩家2 胜',
        '按 J / 小键盘1 回沈阳大街', 1);
    }
    if (this.phase === 'stoneFinal') {
      var backA = clamp(1 - this.phaseT / 0.55, 0, 1);
      if (backA > 0) {
        g.fillStyle = 'rgba(4,4,9,' + backA.toFixed(3) + ')';
        g.fillRect(0, 0, G.W, G.H);
      }
    }
    if (this.phase === 'fight' && this.specialCine) this.drawSpecialCine(g);
    if (this.perfectFx) this.drawPerfectFx(g);
  },

  drawPerfectFx: function (g) {
    var fx = this.perfectFx;
    if (!fx) return;
    var t = fx.t;
    var a = clamp((1.6 - t) / 0.45, 0, 1);
    var pop = easeOutCubic(clamp(t / 0.22, 0, 1));
    var sc = 1.35 - 0.35 * pop;
    g.save();
    // 起手一闪
    if (t < 0.14) {
      g.fillStyle = 'rgba(255,248,205,' + (0.72 * (1 - t / 0.14)).toFixed(3) + ')';
      g.fillRect(0, 0, G.W, G.H);
    }
    // 放射线
    g.globalAlpha = a * 0.52 * (1 - clamp((t - 0.6) / 1.0, 0, 1));
    g.strokeStyle = '#ffe8a8'; g.lineWidth = 3;
    var cx = G.W / 2, cy = G.H / 2 - 36;
    for (var i = 0; i < 26; i++) {
      var ang = i * Math.PI * 2 / 26 + 0.12;
      var r0 = 110 + (i % 3) * 26;
      g.beginPath();
      g.moveTo(cx + Math.cos(ang) * r0, cy + Math.sin(ang) * r0);
      g.lineTo(cx + Math.cos(ang) * 520, cy + Math.sin(ang) * 520);
      g.stroke();
    }
    // 金色爆发环
    g.globalAlpha = a * (1 - clamp((t - 0.25) / 1.0, 0, 1)) * 0.75;
    g.strokeStyle = '#fff3c0'; g.lineWidth = 7;
    g.beginPath(); g.arc(cx, cy, 90 + t * 190, 0, Math.PI * 2); g.stroke();
    // 主体字
    g.globalAlpha = a;
    g.translate(cx, cy - t * 16);
    g.scale(sc, sc);
    UI.txtOut(g, 'PERFECT', 0, 0, 74, '#fff3bd', 'rgba(46,14,10,.94)', 11, 'center');
    UI.txtOut(g, '无伤击败', 0, 56, 22, '#ffe9a8', 'rgba(46,14,10,.9)', 7, 'center');
    // 星点
    g.fillStyle = '#fff8d2';
    for (var k = 0; k < 12; k++) {
      var aa = k * Math.PI * 2 / 12 + G.t * 1.4;
      var rr = 190 + (k % 3) * 32;
      g.globalAlpha = a * (0.35 + 0.35 * Math.sin(G.t * 8 + k));
      g.beginPath(); g.arc(Math.cos(aa) * rr, Math.sin(aa) * rr * 0.52, 3.5, 0, Math.PI * 2); g.fill();
    }
    g.restore();
  },

  drawSpecialCine: function (g) {
    var sc = this.specialCine;
    if (!sc) return;
    var t = sc.t;
    var k = clamp(t / 0.18, 0, 1);
    var out = sc.launched ? clamp((t - 0.55) / 0.7, 0, 1) : 0;
    g.save();
    // 先黑场，再白闪
    if (t < 0.10) {
      g.fillStyle = 'rgba(2,2,5,' + (0.92 * (1 - t / 0.10)).toFixed(3) + ')';
      g.fillRect(0, 0, G.W, G.H);
    } else if (t < 0.24) {
      g.fillStyle = 'rgba(255,250,230,' + (0.72 * (1 - (t - 0.10) / 0.14)).toFixed(3) + ')';
      g.fillRect(0, 0, G.W, G.H);
    }
    // 暗角 + 放射速度线
    g.fillStyle = 'rgba(5,3,12,' + (0.44 * (1 - out)).toFixed(3) + ')';
    g.fillRect(0, 0, G.W, G.H);
    var cx = G.W * 0.55, cy = G.H * 0.52;
    g.globalAlpha = 0.28 * (1 - out);
    g.strokeStyle = '#ffe8a8'; g.lineWidth = 2;
    for (var i = 0; i < 28; i++) {
      var a = i * Math.PI * 2 / 28 + 0.13;
      var r0 = 150 + (i % 3) * 28;
      g.beginPath();
      g.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
      g.lineTo(cx + Math.cos(a) * 640, cy + Math.sin(a) * 640);
      g.stroke();
    }
    g.globalAlpha = 1;
    // 人物特写：基米立绘从右侧切入
    var slide = easeOutCubic(clamp((t - 0.06) / 0.26, 0, 1));
    if (slide > 0) {
      g.save();
      g.globalAlpha = (1 - out) * slide;
      Sprites.drawPortrait(g, 'jimi_p', {
        x: 700 + (1 - slide) * 180, y: G.H + 54, height: 610,
        alpha: (1 - out) * slide
      });
      g.restore();
      g.save();
      g.globalAlpha = (1 - out) * 0.55;
      UI.txtOut(g, '饿虎扑食', 300, G.H / 2 - 10, 58, '#ffe8a3', 'rgba(30,8,10,.92)', 12, 'center');
      g.globalAlpha = (1 - out) * 0.8;
      g.restore();
    }
    // 电影黑边
    var bar = 66 * clamp(t / 0.18, 0, 1) * (1 - out);
    g.fillStyle = '#020307';
    g.fillRect(0, 0, G.W, bar);
    g.fillRect(0, G.H - bar, G.W, bar);
    // 命中/起手高光
    if (sc.launched && t < 0.72) {
      g.globalAlpha = 0.30 * (1 - (t - 0.55) / 0.17);
      g.fillStyle = '#fff3c8'; g.fillRect(0, 0, G.W, G.H);
    }
    g.restore();
  },

  /* 结局画面 */
  drawEnding: function (g) {
    if (this.phase === 'defeat') {
      var key = 'def_' + (this.stage && this.stage.foe ? this.stage.foe.key : 'maodie');
      if (!Sprites.drawFull(g, key, 1)) {
        if (!Sprites.drawFull(g, 'end_cat', 1)) { g.fillStyle = '#12181a'; g.fillRect(0, 0, G.W, G.H); }
      }
      g.fillStyle = 'rgba(0,0,0,.58)';
      g.fillRect(0, G.H - 108, G.W, 108);
      UI.txtOut(g, this.player.name + ' 被 ' + this.enemy.name + ' 打败了',
        G.W / 2, G.H - 58, 30, '#ffb0a0', 'rgba(0,0,0,.9)', 7, 'center');
      UI.txt(g, '按 J / R 再打一次', G.W / 2, G.H - 22, 13, 'rgba(240,200,150,.85)', 'center');
      return;
    }
    if (this.phase === 'flatCat') {
      if (!Sprites.drawFull(g, 'end_cat', 1)) { g.fillStyle = '#12181a'; g.fillRect(0, 0, G.W, G.H); }
      g.fillStyle = 'rgba(0,0,0,.58)';
      g.fillRect(0, G.H - 104, G.W, 104);
      UI.txtOut(g, this.player.name + ' 被压瘪了', G.W / 2, G.H - 52, 32, '#ffb0a0', 'rgba(0,0,0,.9)', 7, 'center');
      UI.txt(g, '按 J 再打一次', G.W / 2, G.H - 22, 13, 'rgba(240,200,150,.85)', 'center');
      return;
    }
  },

  portraitKeyOf: function (who) {
    if (!who) return null;
    if (PORTRAIT_BY_NAME[who]) return PORTRAIT_BY_NAME[who];
    for (var k in PORTRAIT_BY_NAME) {
      if (PORTRAIT_BY_NAME.hasOwnProperty(k) &&
          (who.indexOf(k) >= 0 || k.indexOf(who) >= 0)) return PORTRAIT_BY_NAME[k];
    }
    return null;
  },

  /* 剧情立绘：说话的人亮、其他人压暗；第三方说话时居中出图 */
  drawStoryStage: function (g) {
    if (!this.enemy) return;
    // 两边的立绘都齐了才上立绘舞台，缺一边就保持场景演出
    if (!Sprites.get('jimi_p') || !Sprites.get(this.enemy.def.key + '_p')) return;
    var speaker = this.dialog ? this.dialog.lines[this.dialog.idx].who : null;
    var eName = this.enemy.name;
    var speakerKey = this.portraitKeyOf(speaker);
    var eKey = this.enemy.def.key + '_p';
    var pTalk = speakerKey === 'jimi_p';       // 「基米」/「基米（绝育）」都算主角
    // 「帝王」→「送葬的弗利撒」、「鱼人众」→「火之鱼人」这类别名也算对手在说话
    var eTalk = speakerKey === eKey ||
      speaker === eName || (speaker && eName && (eName.indexOf(speaker) >= 0 || speaker.indexOf(eName) >= 0));
    var extraTalk = !!(speakerKey && !pTalk && !eTalk && Sprites.get(speakerKey));

    g.save();
    g.fillStyle = 'rgba(6,12,14,.62)';
    g.fillRect(0, 0, G.W, G.H);

    var ph = 500, py = G.H + 62;
    var drewE = Sprites.drawPortrait(g, this.enemy.def.key + '_p', {
      x: 716, y: py, height: ph, flip: true,
      alpha: eTalk ? 1 : (extraTalk ? 0.34 : 0.5)
    });
    var drewP = Sprites.drawPortrait(g, 'jimi_p', {
      x: 244, y: py, height: ph,
      alpha: pTalk ? 1 : (extraTalk ? 0.34 : 0.5)
    });
    if (extraTalk) {
      Sprites.drawPortrait(g, speakerKey, {
        x: 480, y: py + 10, height: ph + 40,
        alpha: 1
      });
    }
    g.restore();

    // 没立绘就退回场景展示
    if (!drewP && !drewE) {
      // 什么都不做：上面那层压暗会在 draw 最后被覆盖，这里补画角色
    }
  },

  /* ---------- 元素角色的贴身特效：法环 + 光晕 + 浮游粒 ---------- */
  drawElemAura: function (g, f, sx, sy, shadowY, baseH) {
    var rgb = f.elem.rgb;
    // 脚下法环（贴地，跟影子同面）
    g.save();
    g.globalAlpha = 0.55;
    g.strokeStyle = f.elem.ring;
    g.lineWidth = 2.5;
    g.beginPath();
    g.ellipse(sx, shadowY, baseH * 0.34, baseH * 0.075, 0, 0, Math.PI * 2);
    g.stroke();
    g.globalAlpha = 0.22;
    g.lineWidth = 6;
    g.beginPath();
    g.ellipse(sx, shadowY, baseH * 0.30, baseH * 0.062, 0, 0, Math.PI * 2);
    g.stroke();
    g.restore();
    // 身后光晕
    var cy = sy - baseH * 0.48;
    var grd = g.createRadialGradient(sx, cy, baseH * 0.08, sx, cy, baseH * 0.62);
    grd.addColorStop(0, 'rgba(' + rgb + ',.20)');
    grd.addColorStop(1, 'rgba(' + rgb + ',0)');
    g.fillStyle = grd;
    g.fillRect(sx - baseH * 0.65, cy - baseH * 0.65, baseH * 1.3, baseH * 1.3);
  },

  drawElemMotes: function (g, f, sx, sy, baseH) {
    var t = f.animT || 0;
    var rgb = f.elem.rgb;
    var key = f.elemKey;
    for (var i = 0; i < 7; i++) {
      // 每颗粒子独立循环：0→1 从腰际升到头顶
      var ph = (t * (0.28 + (i % 3) * 0.07) + i * 0.147) % 1;
      var rise = ph * baseH * 0.92;
      var wob = Math.sin(t * 1.7 + i * 2.3) * (10 + (i % 4) * 4);
      var px = sx + wob * (f.scale || 1);
      var py = sy - baseH * 0.18 - rise;
      var al = Math.sin(ph * Math.PI) * 0.85;    // 两头淡、中间亮
      if (al <= 0.02) continue;
      g.save();
      g.globalAlpha = al;
      g.fillStyle = 'rgba(' + rgb + ',1)';
      g.strokeStyle = 'rgba(' + rgb + ',1)';
      if (key === 'fire') {
        // 小火苗：上尖下圆
        g.beginPath();
        g.moveTo(px, py - 8);
        g.quadraticCurveTo(px + 5, py, px, py + 5);
        g.quadraticCurveTo(px - 5, py, px, py - 8);
        g.fill();
      } else if (key === 'water') {
        g.beginPath();
        g.arc(px, py, 3.6, 0, Math.PI * 2);
        g.fill();
        g.globalAlpha = al * 0.5;
        g.beginPath();
        g.arc(px - 1.2, py - 1.2, 1.4, 0, Math.PI * 2);
        g.fillStyle = '#fff';
        g.fill();
      } else if (key === 'ice') {
        // 小冰晶：菱形 + 闪点
        g.beginPath();
        g.moveTo(px, py - 6); g.lineTo(px + 4, py); g.lineTo(px, py + 6); g.lineTo(px - 4, py);
        g.closePath(); g.fill();
        if ((i + Math.floor(t * 6)) % 3 === 0) {
          g.globalAlpha = al * 0.9;
          g.fillRect(px + 5, py - 1, 2, 2);
        }
      } else if (key === 'thunder') {
        // 电火花：短横线快速闪烁
        if ((Math.floor(t * 18) + i) % 2 === 0) {
          g.lineWidth = 2.2;
          g.beginPath();
          g.moveTo(px - 5, py - 2); g.lineTo(px - 1, py + 1); g.lineTo(px + 1, py - 2); g.lineTo(px + 5, py + 1);
          g.stroke();
        }
      } else if (key === 'grass') {
        // 落叶：旋转的小椭圆
        g.translate(px, py);
        g.rotate(t * 1.2 + i);
        g.beginPath();
        g.ellipse(0, 0, 4.6, 2.1, 0, 0, Math.PI * 2);
        g.fill();
      } else if (key === 'wind') {
        // 风纹：小弧线
        g.lineWidth = 2;
        g.beginPath();
        g.arc(px, py, 6, 0.4 + i, 1.9 + i);
        g.stroke();
      } else if (key === 'gold') {
        // 金身：四芒星闪
        var gs = 3 + ((i + Math.floor(t * 5)) % 3);
        g.beginPath();
        g.moveTo(px, py - gs * 2); g.lineTo(px + gs * 0.6, py - gs * 0.6);
        g.lineTo(px + gs * 2, py); g.lineTo(px + gs * 0.6, py + gs * 0.6);
        g.lineTo(px, py + gs * 2); g.lineTo(px - gs * 0.6, py + gs * 0.6);
        g.lineTo(px - gs * 2, py); g.lineTo(px - gs * 0.6, py - gs * 0.6);
        g.closePath(); g.fill();
      } else {
        // 岩：小石块
        g.translate(px, py);
        g.rotate(0.5 + i);
        g.fillRect(-3, -3, 6, 6);
      }
      g.restore();
    }
  },

  drawFighter: function (g, f) {
    var sx = f.x - this.camX;
    var sy = G.GY - f.y;
    var ph = 0;

    // 接触影子：画在脚下的实际支撑面上。人跳起来影子留在地上并缩小，
    // 这样才有"离地"的参照，而不是影子跟着人飞。
    var supH = (typeof Plat !== 'undefined') ? Plat.supportAt(f.x, f.y + 4) : 0;
    var shadowY = G.GY - supH;
    var gap = Math.max(0, f.y - supH);
    var near = clamp(1 - gap / 300, 0.26, 1);
    var baseH = f.def.spriteH || Sprites.SIZES[f.def.key] || Sprites.SPRITE_H;
    var mult = (Sprites.SHADOW && Sprites.SHADOW[f.def.key]) || 1;
    // 悬在虚空上（脚下无支撑）就不画影子，避免怪斑
    if (supH > -100) {
      g.save();
      g.globalAlpha = 0.40 * (0.55 + 0.45 * near);   // 离得远也要看得见，不然等于没有参照
      // 元素角色：影子带元素色
      g.fillStyle = f.elem ? ('rgba(' + f.elem.rgb + ',.85)') : '#08100f';
      g.beginPath();
      g.ellipse(sx, shadowY, baseH * 0.26 * mult * (0.5 + 0.5 * near),
                baseH * 0.048 * mult * (0.5 + 0.5 * near), 0, 0, Math.PI * 2);
      g.fill();
      g.restore();
    }

    // 元素角色：脚下法环 + 身后光晕（贴身特效，区别七元素）
    if (f.elem) this.drawElemAura(g, f, sx, sy, shadowY, baseH);

    if (f.move) ph = f.st / (f.move.startup + f.move.active + f.move.recover);
    else if (f.state === 'hurt') ph = f.st / f.hurtDur;
    else if (f.state === 'walk') ph = f.st;

    // 转身：来一下横向挤压，别硬翻面
    if (f.prevDir != null && f.prevDir !== f.dir) f.flipT = 0.13;
    f.prevDir = f.dir;
    if (f.flipT > 0) f.flipT = Math.max(0, f.flipT - (G.dt || 0));
    var flipK = f.flipT > 0 ? (1 - 0.26 * (f.flipT / 0.13)) : 1;

    // 皮肤角色只有一张精灵：出招时用前倾 + 拉伸 + 残影把动作做出来，
    // 否则玩家只能看到表情变化
    var skinUnit = (f.def.key === 'jiniang' || f.def.key === 'maodie_chan');
    var atkPose = skinUnit && (f.state === 'attack' || f.state === 'up' || f.state === 'heavy' || f.state === 'special');
    var atkK = 0;
    if (atkPose) {
      var seg = f.move ? clamp(f.st / ((f.move.startup || 0.1) + (f.move.active || 0.08)), 0, 1) : 0.5;
      atkK = Math.sin(clamp(seg, 0, 1) * Math.PI);   // 起手→命中→回收
    }
    if (atkK > 0.02) {
      g.save();
      g.globalAlpha = 0.22 * atkK;
      Sprites.draw(g, f.def.key, {
        x: sx - f.dir * 42 * atkK, y: sy + 2, dir: f.dir, scale: f.scale,
        height: f.def.spriteH, vy: f.vy, t: f.animT, state: f.state,
        phase: ph, stime: f.st, squashX: 1.06, squashY: 0.94, flash: 0
      });
      g.restore();
      g.save();
      g.translate(sx, sy);
      g.rotate(f.dir * 0.17 * atkK);
      g.translate(-sx, -sy);
    }
    var drew = Sprites.draw(g, f.def.key, {
      x: sx + (atkK ? f.dir * 16 * atkK : 0), y: sy, dir: f.dir, scale: f.scale,
      height: f.def.spriteH, vy: f.vy,
      t: f.animT, state: f.state, phase: ph, stime: f.st,
      squashX: (f.squashX || 1) * flipK * (1 + 0.17 * atkK),
      squashY: (f.squashY || 1) * (1 - 0.07 * atkK),
      flash: f.flash
    });
    if (atkK > 0.02) g.restore();

    if (!drew) {
      Art.draw(g, f.look, {
        character: f.def.key,
        x: sx, y: sy, dir: f.dir, scale: f.scale,
        t: f.animT, state: f.state, phase: ph,
        squashX: f.squashX, squashY: f.squashY,
        shadowScale: f.y > 0 ? clamp(1 - f.y / 900, 0.5, 1) : 1
      });
    }

    // 元素角色：身周浮游元素粒（在精灵前面飘）
    if (f.elem) this.drawElemMotes(g, f, sx, sy, baseH);

    // 判定框可视化（?dbg=boxes 或调试模式下按 B）
    if (G.showBoxes) {
      g.save();
      g.lineWidth = 2;
      var bw = f.bodyW || 86;
      g.strokeStyle = 'rgba(80,220,255,.9)';
      g.strokeRect(sx - bw / 2, sy - baseH * 0.94, bw, baseH * 0.94);
      if (f.move && f.move.range) {
        var mvb = f.move;
        var extraB = Math.max(0, bw / 2 - 75);
        var boxW = mvb.range + extraB + 26;
        g.strokeStyle = 'rgba(255,80,220,.95)';
        g.strokeRect(f.dir > 0 ? (sx + bw / 2 - 26) : (sx - bw / 2 - boxW + 26),
                     sy - baseH * 0.82, boxW, baseH * 0.5);
      }
      g.restore();
    }

    // 范围技蓄力预警环
    if (f.state === 'nova' && f.move) {
      var kk = clamp(f.st / f.move.startup, 0, 1);
      g.save();
      g.globalAlpha = 0.20 + 0.42 * kk;
      g.strokeStyle = '#bfe9e0';
      g.lineWidth = 3 + 11 * kk;
      g.beginPath();
      g.ellipse(sx, sy - 54 * f.scale, 44 + (f.move.area || 290) * kk,
                26 + 52 * kk, 0, 0, Math.PI * 2);
      g.stroke();
      g.restore();
    }

    if (!drew && f.flash > 0) {
      var k = clamp(f.flash / 0.09, 0, 1);
      g.save();
      g.globalCompositeOperation = 'lighter';
      g.globalAlpha = k * 0.5;
      g.strokeStyle = '#fff6e2';
      g.lineWidth = 5 * k;
      g.beginPath();
      g.ellipse(sx, sy - 72 * f.scale, (52 + (1 - k) * 34) * f.scale, (62 + (1 - k) * 34) * f.scale, 0, 0, Math.PI * 2);
      g.stroke();
      g.restore();
    }
  },

  /* ---------- 调试：六角色落地对表 ---------- */
  drawFeetSheet: function (g) {
    g.fillStyle = '#20272c';
    g.fillRect(0, 0, G.W, G.H);

    var rows = [
      { gy: 268, items: [
        ['jimi', '基米', 90, 205], ['maodie', '耄耋', 225, 205],
        ['dingdongji', '叮咚鸡', 355, 200], ['nilao', '溺捞鼠', 505, 250],
        ['dagoujiao', '大狗嚼', 690, 225]
      ]},
      { gy: 505, items: [['dayun', '大运', 470, 210]] }
    ];

    for (var r = 0; r < rows.length; r++) {
      var row = rows[r];
      for (var i = 0; i < row.items.length; i++) {
        var it = row.items[i];
        var key = it[0], label = it[1], x = it[2], h = it[3];
        var mult = (Sprites.SHADOW && Sprites.SHADOW[key]) || 1;

        g.save();
        g.globalAlpha = 0.40;
        g.fillStyle = '#08100f';
        g.beginPath();
        g.ellipse(x, row.gy, h * 0.26 * mult, h * 0.048 * mult, 0, 0, Math.PI * 2);
        g.fill();
        g.restore();

        var drew = Sprites.draw(g, key, {
          x: x, y: row.gy, dir: 1, scale: 1, height: h,
          state: 'idle', t: 0, phase: 0, stime: 0
        });
        if (!drew) {
          Art.draw(g, LOOKS[key] || LOOKS.jimi, {
            character: key, x: x, y: row.gy, dir: 1, scale: 1,
            t: 0, state: 'idle', phase: 0
          });
        }
        UI.txt(g, label + (drew ? '' : '（程序化）'), x, row.gy + 20, 12, '#cfe9dd', 'center');
      }
      g.fillStyle = '#7fd8b0';
      g.fillRect(0, row.gy - 1, G.W, 2);
    }

    UI.txt(g, '白线 = 地面线。脚应正好压线', 20, 28, 14, '#9fc0b8');
    return 250;
  },

  /* ---------- 调试：多帧对表 ---------- */
  drawFrameSheet: function (g) {
    var grd = g.createLinearGradient(0, 0, 0, G.H);
    grd.addColorStop(0, '#16232a');
    grd.addColorStop(1, '#0e181c');
    g.fillStyle = grd;
    g.fillRect(0, 0, G.W, G.H);

    var items = [
      { x: 118, y: 250, state: 'idle', stime: 0, label: 'idle' },
      { x: 348, y: 250, state: 'walk', stime: 0.00, label: 'walk A' },
      { x: 578, y: 250, state: 'walk', stime: 0.24, label: 'walk B' },
      { x: 808, y: 250, state: 'attack', stime: 0, phase: 0.45, label: 'attack' },
      { x: 200, y: 505, state: 'jump', stime: 0, label: 'jump' },
      { x: 480, y: 505, state: 'hurt', stime: 0, label: 'hurt' },
      { x: 760, y: 505, state: 'block', stime: 0, label: 'block' }
    ];
    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      Sprites.draw(g, 'jimi', {
        x: it.x, y: it.y, dir: 1, scale: 0.86,
        t: 1.2, stime: it.stime, state: it.state, phase: it.phase || 0
      });
      UI.txt(g, it.label, it.x, it.y + 26, 13, '#6f938c', 'center');
    }
    // 地面线画在角色之后，才看得出有没有悬空
    g.fillStyle = 'rgba(150,220,190,.5)';
    g.fillRect(0, 250, G.W, 1.5);
    g.fillRect(0, 505, G.W, 1.5);
    UI.txt(g, 'JIMI frames / walk = A↔B 交替', 20, 34, 15, '#8fb4ac');
    var wa = Sprites.get('jimi_walk_a'), wb = Sprites.get('jimi_walk_b');
    UI.txt(g, 'walkA ' + (wa ? wa.width + 'x' + wa.height : '缺失') +
      '   walkB ' + (wb ? wb.width + 'x' + wb.height : '缺失'), 20, 58, 13, '#5f8a84');
  },

  /* ---------- 调试：单角色美术大图 ---------- */
  drawArtSheet: function (g) {
    var grd = g.createLinearGradient(0, 0, 0, G.H);
    grd.addColorStop(0, '#16232a');
    grd.addColorStop(1, '#0e181c');
    g.fillStyle = grd;
    g.fillRect(0, 0, G.W, G.H);
    g.fillStyle = 'rgba(90,140,130,.14)';
    g.fillRect(0, 470, G.W, 70);

    var items = [
      { x: 150, state: 'idle', label: 'idle' },
      { x: 370, state: 'attack', label: 'attack' },
      { x: 590, state: 'hurt', label: 'hurt' },
      { x: 810, state: 'block', label: 'block' }
    ];
    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      Art.draw(g, LOOKS.jimi, {
        character: 'jimi',
        x: it.x, y: 470, dir: 1, scale: 1.15,
        t: 1.3, state: it.state, phase: 0.45
      });
      UI.txt(g, it.label, it.x, 500, 13, '#6f938c', 'center');
    }
    UI.txt(g, 'JIMI / 奶牛猫版', 24, 34, 15, '#8fb4ac');
  },

  /* ---------- 调试：姿势总览 ---------- */
  drawPoses: function (g) {
    g.fillStyle = '#14232a';
    g.fillRect(0, 0, G.W, G.H);
    var states = ['idle', 'walk', 'jump', 'attack', 'up', 'ranged', 'dash', 'heavy', 'block', 'hurt', 'down'];
    for (var i = 0; i < states.length; i++) {
      var col = i % 4, row = Math.floor(i / 4);
      var x = 120 + col * 232;
      var y = 186 + row * 158;
      Art.draw(g, LOOKS.jimi, {
        character: 'jimi',
        x: x, y: y, dir: 1, scale: 0.62,
        t: 1.1, state: states[i], phase: 0.45
      });
      UI.txt(g, states[i], x, y + 22, 12, '#9fc0b8', 'center');
    }
    UI.txt(g, 'pose sheet / jimi', 20, 34, 16, '#7ea79f');
  }
};

/* ---------- 启动 ---------- */
(function boot() {
  G.initCanvas();
  G.bindInput();
  Sprites.load();
  SFX.load();
  BGM.init();
  VO.load();

  var q = new URLSearchParams(location.search);
  G.debug = q.get('dbg');
  var sp = q.get('stage');
  if (sp) G.debugStage = Math.max(0, parseInt(sp, 10) - 1);

  Game.init();
  if (G.debugStage != null) Game.loadStage(G.debugStage);

  // 测试用存档开关：F9 写入隐藏角色解锁存档（永久生效），F10 还原
  window.addEventListener('keydown', function (ev) {
    if (ev.code === 'F9') {
      Progress.perfect = 10;
      Progress.perfectStages = [true, true, true, true, true, true, true, true, true, true];
      Progress.skins.jiniang = true;
      Progress.skins.maodie_chan = true;
      Progress.save();
      refreshMultiRoster();
      Game.showBanner('测试存档：基娘 / 耄耋娘化 已解锁', 2.2, { y: 132, size: 30, w: 620 });
    } else if (ev.code === 'F11') {
      // 测试：模拟全关卡 Perfect + 大乱斗全地图/全角色各赢一场
      Progress.perfectStages = [true, true, true, true, true, true, true, true, true, true];
      Progress.perfect = Math.max(Progress.perfect, 10);
      var mp = (typeof Smash !== 'undefined' && Smash.MAPS) ? Smash.MAPS : [];
      for (var mi = 0; mi < mp.length; mi++) Progress.smashWins.maps[mi] = true;
      var rs = (typeof MULTI_ROSTER !== 'undefined' && MULTI_ROSTER) ? MULTI_ROSTER : [];
      for (var ri = 0; ri < rs.length; ri++) Progress.smashWins.chars[rs[ri].key] = true;
      var gotTitle = Progress.checkTitleSkin();
      Progress.save();
      Game.showBanner(gotTitle ? '测试存档：新主视觉已解锁' : '测试存档：条件已填满', 2.2, { y: 132, size: 30, w: 560 });
    } else if (ev.code === 'F11') {
      // 测试：模拟全关卡 Perfect + 大乱斗全地图/全角色各赢一场
      Progress.perfectStages = [true, true, true, true, true, true, true, true, true, true];
      Progress.perfect = Math.max(Progress.perfect, 10);
      var mp = (typeof Smash !== 'undefined' && Smash.MAPS) ? Smash.MAPS : [];
      for (var mi = 0; mi < mp.length; mi++) Progress.smashWins.maps[mi] = true;
      var rs = (typeof MULTI_ROSTER !== 'undefined' && MULTI_ROSTER) ? MULTI_ROSTER : [];
      for (var ri = 0; ri < rs.length; ri++) Progress.smashWins.chars[rs[ri].key] = true;
      var gotTitle = Progress.checkTitleSkin();
      Progress.save();
      Game.showBanner(gotTitle ? '测试存档：新主视觉已解锁' : '测试存档：条件已填满', 2.2, { y: 132, size: 30, w: 560 });
    } else if (ev.code === 'F10') {
      // 全清：F9 / F11 的解锁全部作废，回到初始状态
      Progress.perfect = 0;
      Progress.perfectStages = [false, false, false, false, false, false, false, false, false, false];
      Progress.skins.jiniang = false;
      Progress.skins.maodie_chan = false;
      Progress.smashWins = { chars: {}, maps: {} };
      Progress.titleSkin = false;
      Progress.save();
      refreshMultiRoster();
      Game.showBanner('测试存档：已重置（皮肤与主视觉失效）', 2.4, { y: 132, size: 28, w: 660 });
    }
  });

  if (G.debug === 'fight') {
    Game.loadStage(G.debugStage != null ? G.debugStage : 0);
    Game.setPhase('fight');
    Game.player.x = 600;
    Game.enemy.x = 900;      // 和 beginMatch 一致，截图才反映真实开局间距
    Game.enemy.aiCd = 99;
  }
  if (G.debug === 'nova') {
    Game.loadStage(0);
    Game.setPhase('fight');
    Game.player.x = 420; Game.enemy.x = 620;
    Game.enemy.aiCd = 999;
    Combat.startAttack(Game.enemy, 'nova', 0);
    Game.enemy.st = Game.enemy.move.startup * 0.75;
    G.hitstop = 999;
  }
  if (G.debug === 'pounce') {
    Game.loadStage(0);
    Game.setPhase('fight');
    Game.player.x = 380; Game.enemy.x = 560;
    Game.enemy.aiCd = 999;
    Combat.startAttack(Game.player, 'special', 0);
    Game.player.st = Game.player.move.startup + Game.player.move.active * 0.55;
    G.hitstop = 999;
  }
  if (G.debug === 'boxes') {
    Game.loadStage(G.debugStage != null ? G.debugStage : 0);
    Game.setPhase('fight');
    Game.player.x = 560; Game.enemy.x = 760;
    Game.enemy.aiCd = 999;
    G.showBoxes = true;
    Combat.startAttack(Game.player, 'claw', 0);
    Game.player.st = Game.player.move.startup + Game.player.move.active * 0.5;
    G.hitstop = 999;
  }
  // 联机入口：?net=host / ?net=guest&room=CODE&ip=主机IP
  if (q.get('net') === 'guest') {
    Netplay.guest(q.get('room') || 'KITT',
      q.get('ip') ? ('ws://' + q.get('ip') + ':8765') : undefined);
    Game.scene = 'netWait';
    Game.mode = 'net';
  } else if (q.get('net') === 'host') {
    Game.enterDuelMenu();
    Game.menuMode = 2;
    Game.startNetHost();
  }
  if (G.debug === 'duel') {
    WorldMap.reset();
    Game.enterDuel();
    Game.setPhase('fight');
    Game.wins = [0, 0];
    Game.player.x = 620; Game.enemy.x = 900;
    G.hitstop = 999;
  }
  if (G.debug === 'wild') {
    Progress.cleared[4] = true;
    Game.player.name = '基米（绝育）';
    WorldMap.setArea('wild');
    WorldMap.reset();
    Game.scene = 'map';
  }
  if (G.debug === 'flisa') {
    Game.loadStage(8);
    Game.beginMatch();
    Game.flisaStep = 0;
    Game.setPhase('flisaMid');
    Game.flisaMidStep();
  }
  if (G.debug === 'smashmenu') {
    Game.enterDuelMenu();
  }
  if (G.debug === 'smash') {
    Game.enterSmash(parseInt(q.get('map') || '0', 10) % 3, (q.get('mode') === 'four') ? 'four' : 'duel');
    // 给点百分比和道具，截图更有信息量
    Game.enemies[0].percent = 78;
    if (Game.enemies[1]) Game.enemies[1].percent = 142;
    Game.player.percent = 35;
    Game.player.item = { type: 'sword', uses: 8 };
    if (q.get('edge')) {
      Game.player.x = -1300; Game.player.y = 0;
      Game.enemies[0].x = -1000; Game.enemies[0].y = 0;
    }
  }
  if (G.debug === 'flisa2') {
    Game.loadStage(8);
    Game.beginMatch();
    Game.startFlisaRound2();
  }
  if (G.debug === 'perfect') {
    Game.loadStage(1);
    Game.beginMatch();
    Game.setPhase('fight');
    Game.player.hp = Game.player.maxhp;
    Game.player.hpGhost = Game.player.maxhp;
    Game.enemy.hp = 0; Game.enemy.alive = false; Game.enemy.state = 'down';
    Game.triggerPerfect(Game.player);
    Game.perfectFx.t = 0.34;
    G.hitstop = 9999;
  }
  if (G.debug === 'chicks') {
    Game.loadStage(1);
    Game.setPhase('fight');
    Game.player.x = 380; Game.enemy.x = 780;
    Game.enemy.aiCd = 999;
    Chicks.spawn(Game.enemy.x, -1);
    G.hitstop = 999;
  }
  if (G.debug === 'legend') {
    Game.loadStage(9);
    Game.setPhase('legend');
    Game.phaseT = 3.2;
    G.hitstop = 9999;
  }
  if (G.debug === 'dayunlegend') {
    Game.loadStage(5);
    Game.setPhase('dayunLegend');
    Game.dayunLegendIdx = 1;
    Game.dayunLegendLineT = 1;
    G.hitstop = 9999;
  }
  if (G.debug === 'defeat') {
    Game.loadStage(G.debugStage != null ? G.debugStage : 1);
    Game.setPhase('fight');
    Game.setPhase('defeat');
  }
  if (G.debug === 'staff') {
    Game.startFinale();
    Game.setPhase('dayunAfter');
  }
  if (G.debug === 'smashmap') {
    var mapIdx = q.get('map') ? parseInt(q.get('map'), 10) : 0;
    Game.enterSmash(mapIdx, q.get('four') ? 'four' : 'duel', MULTI_ROSTER[0], MULTI_ROSTER[3]);
    if (q.get('qi')) {
      Game.player.qi = PHYS.SPECIAL_QI;
      Game.enemies.forEach(function (e) { e.qi = PHYS.SPECIAL_QI * 0.65; });
    }
    G.hitstop = 9999;
  }
  if (G.debug === 'aispecial') {
    Game.loadStage(1); Game.setPhase('fight');
    Game.enemy.qi = PHYS.SPECIAL_QI;
    Game.startAiSpecial(Game.enemy);
    Game.aiSpecialFx.t = 0.28;
    G.hitstop = 9999;
  }
  if (G.debug === 'pause') {
    Game.loadStage(G.debugStage != null ? G.debugStage : 0);
    Game.setPhase('fight');
    Game.mode = 'duel';
    Game.paused = true;
    Game.pauseSel = 0;
  }
  if (G.debug === 'afterend') {
    for (var ai = 0; ai < Progress.cleared.length; ai++) Progress.cleared[ai] = true;
    Progress.save();
    WorldMap.warpArena();
    Game.scene = 'map';
    Game.mapReturnLock = 0.01;
  }
  if (G.debug === 'refight') {
    for (var ri = 0; ri < Progress.cleared.length; ri++) Progress.cleared[ri] = true;
    Progress.save();
    WorldMap.setArea('street');
    WorldMap.reset();
    WorldMap.warp(82);
    Game.scene = 'map';
  }
  if (G.debug === 'unlock') {
    Progress.perfect = 10;
    Progress.perfectStages = [true, true, true, true, true, true, true, true, true, true];
    Progress.skins.jiniang = true;
    Progress.skins.maodie_chan = true;
    Progress.save();
    refreshMultiRoster();
    Game.showBanner('测试存档：已解锁', 2.2, { y: 132, size: 30, w: 420 });
  }
  if (G.debug === 'skins') {
    Progress.perfect = 10;
    Progress.perfectStages = [true, true, true, true, true, true, true, true, true, true];
    Progress.skins.jiniang = true;
    Progress.skins.maodie_chan = true;
    Progress.save();
    refreshMultiRoster();
    Game.enterCharSelect(0, 'duel');
    G.hitstop = 9999;
  }
  if (G.debug === 'skinarena') {
    Progress.skins.jiniang = true; Progress.skins.maodie_chan = true;
    refreshMultiRoster();
    Game.enterSmash(0, 'duel', SKIN_DEFS.jiniang, SKIN_DEFS.maodie_chan);
    G.hitstop = 9999;
  }
  if (G.debug === 'result' || G.debug === 'result2' || G.debug === 'result3' ||
      G.debug === 'resultb' || G.debug === 'resultc') {
    Game.loadStage(9);
    Game.scene = 'play';
    if (G.debug === 'result2') {
      Game.runStats = { melee: 180, ranged: 940, deaths: 2, maxCombo: 14 };
      Progress.perfect = 6;
    } else if (G.debug === 'resultb') {
      Game.runStats = { melee: 900, ranged: 120, deaths: 0, maxCombo: 18 };
      Progress.perfect = 4;
    } else if (G.debug === 'resultc') {
      Game.runStats = { melee: 700, ranged: 200, deaths: 3, maxCombo: 9 };
      Progress.perfect = 2;
    } else {
      Game.runStats = { melee: 1180, ranged: 420, deaths: 1, maxCombo: 27 };
      Progress.perfect = 12;
    }
    Progress.perfectStages = (G.debug === 'result3')
      ? [true, true, true, true, true, true, true, true, true, true]
      : [true, true, true, true, true, true, true, false, false, false];
    var rtq = q.get('rt');
    Game.resultT = rtq ? Math.max(0, parseFloat(rtq) || 0) : 0;
    Game.resultStep = 0;
    Game.resultRank = Game.calcRank();
    Game.resultVoiceDone = false;
    Game.setHint(false);
    Game.setPhase('result');
  }
  if (G.debug === 'gallery') {
    Game.enterGallery();
    var gi = parseInt(q.get('gi') || '0', 10) || 0;
    Gallery.cursor = Math.max(0, Math.min(gi, Gallery.ITEMS.length - 1));
    Gallery.preloadPage();
    if (q.get('big')) {
      Gallery.view = 'big';
      Gallery.viewT = 1;
      Gallery.ensure(Gallery.cursor);
    }
    G.hitstop = 9999;
  }
  if (G.debug === 'titleunlock') {
    Progress.titleSkin = true;
    Progress.save();
    Game.scene = 'title';
  }
  if (G.debug === 'skin4') {
    Progress.skins.jiniang = true; Progress.skins.maodie_chan = true;
    refreshMultiRoster();
    Game.enterSmash(0, 'four', SKIN_DEFS.jiniang, SKIN_DEFS.maodie_chan);
    G.hitstop = 9999;
  }
  if (G.debug === 'skinatk') {
    Progress.skins.jiniang = true; Progress.skins.maodie_chan = true;
    refreshMultiRoster();
    Game.enterSmash(0, 'duel', SKIN_DEFS.jiniang, SKIN_DEFS.maodie_chan);
    Game.player.state = 'attack'; Game.player.st = 0.2;
    if (Game.enemies[0]) { Game.enemies[0].state = 'attack'; Game.enemies[0].st = 0.2; }
    G.hitstop = 9999;
  }
  if (G.debug === 'skinunlock1') {
    Game.loadStage(9);
    Game.skinUnlockList = ['jiniang'];
    Game.setPhase('skinUnlock');
    Game.phaseT = 1.1;
    G.hitstop = 9999;
  }
  if (G.debug === 'skinunlock') {
    Game.loadStage(9);
    Game.skinUnlockList = ['jiniang', 'maodie_chan'];
    Game.setPhase('skinUnlock');
    Game.phaseT = 1.1;
    G.hitstop = 9999;
  }
  if (G.debug === 'charselect') {
    Game.enterCharSelect(0, 'duel');
    Game.menuChar1 = 0; Game.menuChar2 = 7;
  }
  if (G.debug === 'charrandom') {
    Game.enterCharSelect(0, 'duel');
    Game.charCursor = MULTI_ROSTER.length;
  }
  if (G.debug === 'charselect2') {
    Game.enterCharSelect(0, 'four');
    Game.menuChar1 = 2; Game.menuChar2 = 7;
    Game.charStage = 1; Game.charCursor = 7;
  }
  if (G.debug === 'dayunlegend') {
    Game.startFinale();
    Game.setHint(false);
    Game.setPhase('dayunLegend');
    Game.phaseT = 7.2;
  }
  if (G.debug === 'staffscene') {
    Game.startFinale();
    Game.setPhase('dayunStaff');
    Game.staffStarted = true; Game.staffSaid = true; Game.staffX = 960;
    Game.say([{ who: '工作人员', text: '咦，怎么这里有一只还没绝育的小猫咪？' }]);
  }
  if (G.debug === 'to3d') {
    Game.loadStage(9);
    Game.setHint(false);
    Game.setPhase('stoneTo3D');
    Game.phaseT = 0.22;
    Game.player.x = 520; Game.player.dir = 1;
    Game.enemy.x = 760; Game.enemy.y = 0; Game.enemy.dir = -1;
  }
  if (G.debug === 'stone') {
    Game.startStoneIntro();
  }
  if (G.debug === 'special') {
    Game.loadStage(0);
    Game.beginMatch();
    Game.player.x = 500; Game.player.dir = 1;
    Game.enemy.x = 760; Game.enemy.dir = -1;
    Game.specialCine = { t: 0.32, launched: false };
    Game.banner = null;
    G.flash = 0;
  }
  if (G.debug === 'portrait') {
    Game.loadStage(3);
    Game.setPhase('post');
    Game.say(Game.storyOf('post'));
    Game.dialog.idx = 0;
  }
  if (G.debug === 'stonepre') {
    Game.startStoneIntro();
    Game.enemy.y = 0;
    Game.setPhase('stonePre');
    Game.say(Game.storyOf('pre'));
  }
  if (G.debug === 'stonefight') {
    Game.loadStage(9);
    Game.setPhase('fight');
    Game.player.x = 520; Game.enemy.x = 1040; Game.enemy.y = 0;
  }
  if (G.debug === 'ending') {
    Game.startFinalEnding();
    Game.phaseT = 4.0;
  }
  if (G.debug === 'legend') {
    Game.startFinalEnding();
    Game.setPhase('legend');
    Game.phaseT = 3.0;
  }
  if (G.debug === 'theend') {
    Game.startFinalEnding();
    Game.setPhase('ending');
    Game.phaseT = 3.0;
  }
  if (G.debug === 'jump') {
    Game.loadStage(0);
    Game.setPhase('fight');
    Game.player.x = 620; Game.enemy.x = 900;
    Game.player.y = 170; Game.player.vy = 60; Game.player.state = 'jump';
    Game.camX = Game.camTarget = 260;
    G.hitstop = 999;      // 冻结逻辑，只画这一帧，方便看影子
  }
  if (G.debug === 'walk') {
    Game.loadStage(0);
    Game.setPhase('approach');
    Game.player.x = 452;
    Game.chapterA = 1;
  }
  if (G.debug === 'action') {
    Game.loadStage(0);
    Game.setPhase('fight');
    Game.player.x = 556; Game.player.dir = 1;
    Game.enemy.x = 646; Game.enemy.dir = -1;
    Game.player.hp = 88; Game.player.qi = PHYS.SPECIAL_QI; Game.player.combo = 3; Game.player.comboT = 1.2;
    Game.enemy.hp = 72;
    Game.player.state = 'attack'; Game.player.st = 0.16;
    Game.player.move = MOVES.claw[2];
    Game.enemy.state = 'hurt'; Game.enemy.st = 0.06; Game.enemy.hurtDur = 0.3;
    Game.enemy.squashX = 1.28; Game.enemy.squashY = 0.74;
    Game.enemy.flash = 0.09;
    Game.showBanner('连');
    Game.banner.t = 0.2;
    G.flash = 0.3;
    FX.star(700, 320); FX.spark(700, 320, 1, 12); FX.slash(690, 320, 1);
    FX.text(690, 292, '咔嚓', '#ffe6a8');
    FX.dust(760, G.GY, 1, 6);
    G.hitstop = 999;
  }
  if (G.debug === 'map') {
    var cl = parseInt(q.get('cleared') || '0', 10);
    for (var ci = 0; ci < cl; ci++) Progress.cleared[ci] = true;
    WorldMap.reset();
    Game.scene = 'map';
    var mx = q.get('mx');
    if (q.get('wild')) { WorldMap.debugWild(mx ? parseFloat(mx) : 0); G.hitstop = 9999; }
    else if (mx) { WorldMap.debugWarp(parseFloat(mx)); G.hitstop = 9999; }
  }
  if (G.debug === 'story') {
    Game.loadStage(G.debugStage != null ? G.debugStage : 0);
    Game.setPhase('pre');
    Game.say(Game.storyOf('pre'));
    if (Game.dialog) {
      Game.dialog.idx = Math.max(0, parseInt(q.get('line') || '0', 10));
      Game.dialog.idx = Math.min(Game.dialog.idx, Game.dialog.lines.length - 1);
      Game.dialog.charT = null;
    }
  }
  if (G.debug === 'truck') {
    Game.startFinale();
    Game.setPhase('fight');
    Game.player.x = 620; Game.enemy.x = 1060;
  }
  if (G.debug === 'flat') {
    Game.startFinale();
    Game.setPhase('dayunAfter');
  }
  if (G.debug === 'end') {
    Game.startFinale();
    Game.setPhase('dayunAfter');
  }
  if (G.debug === 'tut') {
    Game.loadStage(0);
    Game.setPhase('tutorial');
    Game.tutorial = { step: 0, total: TUTORIAL.length, t: 0, flash: 0, done: false, startX: Game.player.x, blockT: 0 };
    Game.tutorial.step = Math.max(0, Math.min(TUTORIAL.length - 1, parseInt(q.get('step') || '0', 10)));
    Game.setPhase('fight');
    Game.setPhase('tutorial');
  }

  var last = 0;
  function frame(ts) {
    if (!last) last = ts;
    var dt = Math.min(0.05, (ts - last) / 1000);
    last = ts;
    G.dt = dt;

    var stepped = false;
    if (G.hitstop > 0) {
      G.hitstop = Math.max(0, G.hitstop - dt);
    } else {
      Game.update(dt);
      FX.update(dt);
      stepped = true;
    }
    G.updateScreenFx(dt);
    Game.draw();
    if (Game.aiSpecialFx && Game.phase === 'fight') Game.drawAiSpecialCine(G.ctx);
    Game.drawPause();
    // 顿帧期间不清输入：那一瞬间按下的键留到恢复后生效（输入缓冲）
    if (stepped) G.endFrame();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
