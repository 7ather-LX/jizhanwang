/* 基战王 · 核心：画布、输入、时钟、音效、特效 */
'use strict';

var G = {
  W: 960,
  H: 540,
  GY: 452,          // 地面在屏幕上的 y
  t: 0,
  dt: 0,
  hitstop: 0,
  shake: 0,
  shakeX: 0,
  shakeY: 0,
  flash: 0,
  flashColor: '255,255,255',
  keys: {},
  pressed: {},
  canvas: null,
  ctx: null,
  dpr: 1,
  debug: null
};

/* ---------- 数学 ---------- */
function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
function lerp(a, b, t) { return a + (b - a) * t; }
function rnd(a, b) { return a + Math.random() * (b - a); }
function rndInt(a, b) { return Math.floor(rnd(a, b + 1)); }
function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
function easeOutCubic(t) { return 1 - Math.pow(1 - t, 3); }
function easeInCubic(t) { return t * t * t; }
function easeOutBack(t) { var c = 1.70158; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); }
function sign(v) { return v < 0 ? -1 : 1; }
function approach(cur, target, delta) {
  if (cur < target) return Math.min(cur + delta, target);
  return Math.max(cur - delta, target);
}
/* 稳定伪随机（画背景用，避免每帧抖动） */
function hash(n) {
  var x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

/* ---------- 画布 ---------- */
G.initCanvas = function () {
  G.canvas = document.getElementById('game');
  G.ctx = G.canvas.getContext('2d');
  G.resize();
  window.addEventListener('resize', G.resize);
};

G.resize = function () {
  if (!G.canvas) return;
  var dpr = Math.min(window.devicePixelRatio || 1, 2);
  G.dpr = dpr;
  var scale = Math.min(window.innerWidth / G.W, (window.innerHeight - 22) / G.H);
  G.canvas.style.width = Math.round(G.W * scale) + 'px';
  G.canvas.style.height = Math.round(G.H * scale) + 'px';
  G.canvas.width = Math.round(G.W * dpr);
  G.canvas.height = Math.round(G.H * dpr);
};

/* ---------- 输入 ---------- */
G.bindInput = function () {
  window.addEventListener('keydown', function (e) {
    if (!G.keys[e.code]) G.pressed[e.code] = true;
    G.keys[e.code] = true;
    if (e.code === 'Space' || e.code.indexOf('Arrow') === 0) e.preventDefault();
    SFX.unlock();
  });
  window.addEventListener('keyup', function (e) { G.keys[e.code] = false; });
  window.addEventListener('blur', function () { G.keys = {}; });
};

G.down = function (code) { return !!G.keys[code]; };
G.hit = function (code) { return !!G.pressed[code]; };
G.endFrame = function () { G.pressed = {}; };

/* ---------- 音效（全合成，无外部文件） ---------- */
var SFX = {
  ac: null,
  noiseBuf: null,
  enabled: true,
  active: [],
  clips: {},
  samplesActive: [],
  MANIFEST: {
    punch_light: 'assets/sfx/punch_light.mp3',
    punch_medium: 'assets/sfx/punch_medium.mp3',
    punch_heavy: 'assets/sfx/punch_heavy.mp3',
    swipe_light: 'assets/sfx/swipe_light.mp3',
    swipe_heavy: 'assets/sfx/swipe_heavy.mp3',
    ki_blast: 'assets/sfx/ki_blast.mp3',
    explosion: 'assets/sfx/explosion.mp3',
    parry: 'assets/sfx/parry.mp3',
    special_charge: 'assets/sfx/special_charge.mp3',
    special_impact: 'assets/sfx/special_impact.mp3',
    ko: 'assets/sfx/ko.mp3'
  },
  load: function () {
    if (typeof Audio === 'undefined') return;
    for (var k in this.MANIFEST) {
      if (!this.MANIFEST.hasOwnProperty(k)) continue;
      try {
        var a = new Audio(this.MANIFEST[k]);
        a.preload = 'auto';
        this.clips[k] = a;
      } catch (e) {}
    }
  },
  sample: function (key, vol, rate) {
    if (!this.enabled) return;
    var base = this.clips[key];
    if (!base) return;
    try {
      var a = base.cloneNode();
      a.volume = clamp(vol == null ? 0.7 : vol, 0, 1);
      a.playbackRate = rate || 1;
      var self = this;
      this.samplesActive.push(a);
      a.onended = function () {
        var i = self.samplesActive.indexOf(a);
        if (i >= 0) self.samplesActive.splice(i, 1);
      };
      a.play();
    } catch (e) {}
  },
  unlock: function () {
    if (this.ac) {
      if (this.ac.state === 'suspended') { try { this.ac.resume(); } catch (e) {} }
      return;
    }
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ac = new AC();
      var len = Math.floor(this.ac.sampleRate * 0.5);
      var buf = this.ac.createBuffer(1, len, this.ac.sampleRate);
      var d = buf.getChannelData(0);
      for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      this.noiseBuf = buf;
    } catch (e) { this.ac = null; }
  },
  tone: function (f0, f1, dur, gain, type) {
    if (!this.ac || !this.enabled) return;
    try {
      var t = this.ac.currentTime;
      var o = this.ac.createOscillator();
      var g = this.ac.createGain();
      o.type = type || 'sine';
      o.frequency.setValueAtTime(f0, t);
      o.frequency.exponentialRampToValueAtTime(Math.max(24, f1), t + dur);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(gain, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(this.ac.destination);
      this.active.push(o);
      o.onended = function () {
        var i = SFX.active.indexOf(o);
        if (i >= 0) SFX.active.splice(i, 1);
        try { o.disconnect(); g.disconnect(); } catch (e) {}
      };
      o.start(t); o.stop(t + dur + 0.02);
    } catch (e) {}
  },
  noise: function (dur, cutoff, gain) {
    if (!this.ac || !this.noiseBuf || !this.enabled) return;
    try {
      var t = this.ac.currentTime;
      var s = this.ac.createBufferSource(); s.buffer = this.noiseBuf;
      var f = this.ac.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.setValueAtTime(cutoff, t);
      f.frequency.exponentialRampToValueAtTime(Math.max(120, cutoff * 0.25), t + dur);
      var g = this.ac.createGain();
      g.gain.setValueAtTime(gain, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      s.connect(f); f.connect(g); g.connect(this.ac.destination);
      this.active.push(s);
      s.onended = function () {
        var i = SFX.active.indexOf(s);
        if (i >= 0) SFX.active.splice(i, 1);
        try { s.disconnect(); f.disconnect(); g.disconnect(); } catch (e) {}
      };
      s.start(t); s.stop(t + dur);
    } catch (e) {}
  },
  swipe: function () {
    this.sample('swipe_light', 0.55, rnd(0.93, 1.08));
  },
  hit: function (power) {
    power = power || 1;
    var key = power >= 1.3 ? 'punch_heavy' : (power >= 0.95 ? 'punch_medium' : 'punch_light');
    this.sample(key, clamp(0.52 + power * 0.18, 0.55, 0.92), rnd(0.94, 1.06));
  },
  heavyHit: function () {
    this.sample('punch_heavy', 0.92, rnd(0.92, 1.03));
  },
  parry: function () {
    this.sample('parry', 0.72, rnd(0.96, 1.05));
  },
  kiBlast: function () {
    this.sample('ki_blast', 0.72, rnd(0.96, 1.05));
  },
  specialCharge: function () {
    this.sample('special_charge', 0.8, 1);
  },
  specialImpact: function () {
    this.sample('special_impact', 1.0, 1);
  },
  jump: function () { this.tone(320, 620, 0.10, 0.07, 'sine'); },
  land: function () { this.noise(0.08, 700, 0.12); },
  meow: function (hi) {
    var base = hi ? 720 : 480;
    this.tone(base, base * 1.5, 0.09, 0.10, 'sawtooth');
    this.tone(base * 1.5, base * 0.8, 0.22, 0.09, 'sawtooth');
  },
  hiss: function () { this.noise(0.28, 7000, 0.16); },
  ko: function () {
    this.sample('ko', 0.95, 1);
  },
  ui: function () { this.tone(880, 1320, 0.06, 0.07, 'square'); },
  scream: function () {
    // 猫被踩：噪声 + 上滑锯齿
    this.noise(0.7, 5200, 0.22);
    this.tone(900, 1600, 0.5, 0.16, 'sawtooth');
    this.tone(1400, 520, 0.6, 0.12, 'sawtooth');
  },
  stopAll: function () {
    for (var i = 0; i < this.active.length; i++) {
      try { this.active[i].stop(); this.active[i].disconnect(); } catch (e) {}
    }
    this.active.length = 0;
    for (var j = 0; j < this.samplesActive.length; j++) {
      try { this.samplesActive[j].pause(); this.samplesActive[j].currentTime = 0; } catch (e) {}
    }
    this.samplesActive.length = 0;
  }
};

/* ---------- 背景音乐（多条，按场景切换） ---------- */
var BGM = {
  tracks: {},
  cur: null,
  vol: 0.40,
  // 响度补偿：原始素材偏小的曲子按 dB 差折算成线性增益，统一到约 -16 dB
  GAIN: {
    dingdongji: 1.62,     // -20.2 -> -16.0
    nilao: 1.35,          // -18.6 -> -16.0
    stone_ending: 1.50,   // -19.5 -> -16.0
    battle: 1.45,         // -19.2 -> -16.0
    yuren: 1.08           // 鱼人众剧情：再抬 8%
  },
  gainOf: function (k) { return (this.GAIN && this.GAIN[k]) || 1; },
  FADE_IN: 2.0,
  fadeT: 0,
  fadeDur: 0,
  MANIFEST: {
    battle: 'assets/bgm_battle.mp3',            // 战斗曲（兜底）
    battle_1: 'assets/bgm_battle_1.mp3',        // 战斗随机池 1/6
    battle_2: 'assets/bgm_battle_2.mp3',        // 战斗随机池 2/6
    battle_3: 'assets/bgm_battle_3.mp3',        // 战斗随机池 3/6
    battle_4: 'assets/bgm_battle_4.mp3',        // 战斗随机池 4/6
    battle_5: 'assets/bgm_battle_5.mp3',        // 战斗随机池 5/6
    battle_6: 'assets/bgm_battle_6.mp3',        // 战斗随机池 6/6
    dingdongji: 'assets/bgm_dingdongji.mp3',    // 叮咚鸡剧情
    nilao: 'assets/bgm_nilao.mp3',              // 溺捞鼠剧情
    dagoujiao: 'assets/bgm_dagoujiao.mp3',      // 大狗嚼剧情
    maodie: 'assets/bgm_maodie_v2.mp3',         // 耄耋老师剧情（新版）
    dayun_win: 'assets/bgm_dayun_win.mp3',      // 打赢大运后的胜利曲
    yuren: 'assets/bgm_yuren_v2.mp3',           // 鱼人众（第七关）剧情与战斗（新版）
    gushen: 'assets/bgm_gushen.mp3',            // 古神（第八关）剧情与战斗
    flisa_story: 'assets/bgm_flisa_story.mp3',  // 送葬的弗利撒 剧情曲
    flisa_serious: 'assets/bgm_flisa_serious.mp3', // 弗利撒篇·基米变身觉醒曲（勿换）
    stone_ending: 'assets/bgm_stone_ending.mp3',   // 讲解石战后剧情·原曲 + 重金属伴奏
    charSelect: 'assets/bgm_charselect.mp3',       // 选人界面专属（原 battle_2，已移出战斗池）
    worldmap: 'assets/bgm_worldmap.mp3',          // 大地图专属
    worldmap_xmas: 'assets/bgm_worldmap_xmas_v2.mp3', // 终极解锁后的大地图曲（去掉前 64 秒）
    stone_legend: 'assets/bgm_stone_legend.mp3'  // 讲解石战后黑屏字幕专属
  },
  BATTLE_POOL: ['battle_1', 'battle_3', 'battle_4', 'battle_5', 'battle_6'],
  init: function () {
    if (typeof Audio === 'undefined') return;
    for (var k in this.MANIFEST) {
      if (!this.MANIFEST.hasOwnProperty(k)) continue;
      try {
        var a = new Audio(this.MANIFEST[k]);
        a.loop = true;
        a.volume = this.vol;
        this.tracks[k] = a;
      } catch (e) {}
    }
  },
  play: function (key) {
    // 战斗曲随机池：开战时抽一首，战斗中锁定不换（变身曲等显式 key 不受影响）
    if (key === 'battle') {
      if (this.cur && this.BATTLE_POOL.indexOf(this.cur) >= 0) return;
      var pool = this.BATTLE_POOL;
      key = pool[Math.floor(Math.random() * pool.length)] || 'battle';
      this.stop();
      var a0 = this.tracks[key];
      if (!a0) return;
      this.cur = key;
      this.fadeT = 0;
      this.fadeDur = this.FADE_IN;
      try { a0.volume = 0; a0.currentTime = 0; a0.play(); } catch (e) {}
      return;
    }
    if (this.cur === key) return;
    this.stop();
    var a = this.tracks[key];
    if (!a) return;
    this.cur = key;
    this.fadeDur = 0;
    try { a.volume = clamp(this.vol * this.gainOf(key), 0, 1); a.currentTime = 0; a.play(); } catch (e) {}
  },
  playFade: function (key, dur) {
    if (this.cur === key) return;
    this.stop();
    var a = this.tracks[key];
    if (!a) return;
    this.cur = key;
    this.fadeT = 0;
    this.fadeDur = dur || 1.5;
    try { a.volume = 0; a.currentTime = 0; a.play(); } catch (e) {}
  },
  update: function (dt) {
    if (this.fadeDur <= 0 || !this.cur) return;
    this.fadeT += dt;
    var k = clamp(this.fadeT / this.fadeDur, 0, 1);
    var e = k * k * (3 - 2 * k);
    var a = this.tracks[this.cur];
    if (a) { try { a.volume = clamp(this.vol * this.gainOf(this.cur) * e, 0, 1); } catch (er) {} }
    if (k >= 1) this.fadeDur = 0;
  },
  stop: function () {
    // 全轨道静音：杜绝剧情曲/战斗曲叠音
    for (var k in this.tracks) {
      if (!this.tracks.hasOwnProperty(k)) continue;
      try { this.tracks[k].pause(); this.tracks[k].currentTime = 0; } catch (e) {}
    }
    this.cur = null;
    this.fadeDur = 0;
    this.fadeT = 0;
  },
  duck: function (v) {
    var a = this.cur ? this.tracks[this.cur] : null;
    if (a) { try { a.volume = v; } catch (e) {} }
  }
};

/* ---------- 台词配音 ---------- */
var VO = {
  clips: {},
  MANIFEST: {
    nige: 'assets/voice/nige.mp3',     // 你个你个你个
    laowu: 'assets/voice/laowu.mp3',   // 老吴
    ha: 'assets/voice/ha.mp3',         // 哈
    dayun: 'assets/voice/dayun.mp3',   // 大运：登场 / 碾压
    wailong_laugh: 'assets/voice/wailong_laugh.mp3',   // 外星龙：哈哈哈哈哈哈哈哈哈
    meow: 'assets/voice/meow.mp3',      // 大运战后惨叫（LX 指定，高音量）
    stone_boom: 'assets/voice/stone_boom.mp3', // 讲解石自爆
    rank_c: 'assets/voice/rank_c.mp3',
    rank_b: 'assets/voice/rank_b.mp3',
    rank_a: 'assets/voice/rank_a.mp3',
    rank_p: 'assets/voice/rank_p.mp3',
    rank_wheel: 'assets/voice/rank_wheel.mp3'
  },
  // 关键词 → 音源；按句中最早出现的关键词决定放哪段
  RULES: [
    { key: 'laowu', words: ['老吴'] },
    { key: 'nige', words: ['你个', '那个那个', '欧那个'] },
    { key: 'ha', words: ['哈'] }
  ],
  load: function () {
    if (typeof Audio === 'undefined') return;
    for (var k in this.MANIFEST) {
      if (!this.MANIFEST.hasOwnProperty(k)) continue;
      try {
        var a = new Audio(this.MANIFEST[k]);
        a.preload = 'auto';
        a.volume = 0.85;
        this.clips[k] = a;
      } catch (e) {}
    }
  },
  pick: function (text) {
    if (!text) return null;
    var best = null, bestAt = 1e9;
    for (var i = 0; i < this.RULES.length; i++) {
      var r = this.RULES[i];
      for (var j = 0; j < r.words.length; j++) {
        var at = text.indexOf(r.words[j]);
        if (at >= 0 && at < bestAt) { bestAt = at; best = r.key; }
      }
    }
    return best;
  },
  play: function (key) {
    var a = this.clips[key];
    if (!a) return;
    try { a.currentTime = 0; a.volume = (key === 'meow' || key === 'stone_boom') ? 1.0 : 0.85; a.play(); } catch (e) {}
  },
  stopAll: function () {
    for (var k in this.clips) {
      if (!this.clips.hasOwnProperty(k)) continue;
      try { this.clips[k].pause(); this.clips[k].currentTime = 0; } catch (e) {}
    }
  }
};

/* ---------- 粒子特效 ---------- */
var FX = {
  list: [],
  clear: function () { this.list.length = 0; },
  add: function (p) { if (this.list.length < 260) this.list.push(p); },

  spark: function (x, y, dir, n, cols) {
    n = n || 8;
    cols = cols || ['#fff3d0', '#ffd27a', '#ffffff'];
    for (var i = 0; i < n; i++) {
      var a = rnd(-0.9, 0.9) + (dir > 0 ? 0 : Math.PI);
      var sp = rnd(120, 420);
      this.add({ type: 'spark', x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 60, life: rnd(0.16, 0.34), max: 0.34, size: rnd(2, 5), col: pick(cols) });
    }
  },
  dust: function (x, y, dir, n) {
    n = n || 6;
    for (var i = 0; i < n; i++) {
      this.add({ type: 'dust', x: x + rnd(-14, 14), y: y - rnd(0, 10), vx: rnd(-1, 1) * 60 - dir * 40, vy: rnd(-90, -20), life: rnd(0.3, 0.55), max: 0.55, size: rnd(6, 14), col: 'rgba(190,205,200,' });
    }
  },
  star: function (x, y) {
    this.add({ type: 'star', x: x, y: y, vx: 0, vy: 0, life: 0.22, max: 0.22, size: 46, rot: rnd(0, 3), col: '#fff6d8' });
  },
  /* 命中冲击圈：扩散圆环 + 速度线，打击感的核心一击 */
  impact: function (x, y, dir, power, col) {
    power = power || 1;
    this.add({ type: 'ring', x: x, y: y, vx: 0, vy: 0, life: 0.16, max: 0.16, size: 30 * power, col: col || '#fff4d8' });
    for (var i = 0; i < 3; i++) {
      this.add({ type: 'slash', x: x + rnd(-12, 12), y: y + rnd(-16, 16), vx: 0, vy: 0, life: 0.11, max: 0.11, dir: dir, size: 44 * power });
    }
  },
  /* 漫画打斗烟雾团：饿虎扑食命中那一下的"砰！"尘云 */
  smokePuff: function (x, y) {
    for (var i = 0; i < 8; i++) {
      var a = rnd(0, Math.PI * 2), r = rnd(8, 50);
      this.add({
        type: 'smoke', x: x + Math.cos(a) * r, y: y + Math.sin(a) * r * 0.55,
        vx: Math.cos(a) * 90, vy: Math.sin(a) * 60 - 40,
        life: rnd(0.32, 0.62), max: 0.62, size: rnd(22, 46),
        col: 'rgba(226,226,232,'
      });
    }
    for (var j = 0; j < 8; j++) this.dust(x + rnd(-30, 30), y + 34, j % 2 ? 1 : -1, 2);
    this.star(x, y);
  },
  slash: function (x, y, dir) {
    this.add({ type: 'slash', x: x, y: y, vx: 0, vy: 0, life: 0.16, max: 0.16, dir: dir, size: 70 });
  },
  text: function (x, y, txt, col) {
    this.add({ type: 'text', x: x, y: y, vx: rnd(-20, 20), vy: -120, life: 0.75, max: 0.75, txt: txt, col: col || '#ffe6a8' });
  },

  update: function (dt) {
    for (var i = this.list.length - 1; i >= 0; i--) {
      var p = this.list[i];
      p.life -= dt;
      if (p.life <= 0) { this.list.splice(i, 1); continue; }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.type === 'spark' || p.type === 'dust' || p.type === 'smoke') p.vy += 900 * dt;
      if (p.type === 'dust') p.vx *= 0.96;
      if (p.type === 'smoke') { p.vx *= 0.92; p.vy *= 0.92; }
      if (p.type === 'text') p.vy += 260 * dt;
    }
  },

  draw: function (g) {
    for (var i = 0; i < this.list.length; i++) {
      var p = this.list[i];
      var k = p.life / p.max;
      g.save();
      if (p.type === 'spark') {
        g.globalAlpha = k;
        g.fillStyle = p.col;
        g.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
      } else if (p.type === 'dust') {
        g.globalAlpha = k * 0.45;
        g.fillStyle = p.col + (k * 0.6).toFixed(2) + ')';
        g.beginPath();
        g.arc(p.x, p.y, p.size * (1.6 - k * 0.6), 0, Math.PI * 2);
        g.fill();
      } else if (p.type === 'star') {
        g.globalAlpha = k;
        g.translate(p.x, p.y);
        g.rotate(p.rot);
        g.fillStyle = p.col;
        g.beginPath();
        for (var s = 0; s < 8; s++) {
          var ang = (s / 8) * Math.PI * 2;
          var r = (s % 2 === 0) ? p.size * (0.6 + k * 0.6) : p.size * 0.22;
          if (s === 0) g.moveTo(Math.cos(ang) * r, Math.sin(ang) * r);
          else g.lineTo(Math.cos(ang) * r, Math.sin(ang) * r);
        }
        g.closePath(); g.fill();
      } else if (p.type === 'smoke') {
        var sk2 = 1 - k;
        g.globalAlpha = k * 0.62;
        g.fillStyle = p.col + (k * 0.5).toFixed(2) + ')';
        g.beginPath();
        g.arc(p.x, p.y, p.size * (0.55 + sk2 * 0.9), 0, Math.PI * 2);
        g.fill();
      } else if (p.type === 'ring') {
        var rk = 1 - k;
        g.globalAlpha = k * 0.95;
        g.strokeStyle = p.col;
        g.lineWidth = 2 + 6 * k;
        g.beginPath();
        g.arc(p.x, p.y, p.size * (0.35 + rk * 1.7), 0, Math.PI * 2);
        g.stroke();
      } else if (p.type === 'slash') {
        g.globalAlpha = k;
        g.translate(p.x, p.y);
        g.scale(p.dir, 1);
        g.strokeStyle = '#fffdf2';
        g.lineCap = 'round';
        for (var c = 0; c < 3; c++) {
          g.lineWidth = 7 - c;
          g.beginPath();
          g.arc(0, 0, p.size * (0.5 + c * 0.18), -0.9 + c * 0.25, 0.5 + c * 0.25);
          g.stroke();
        }
      } else if (p.type === 'text') {
        g.globalAlpha = Math.min(1, k * 1.6);
        g.font = 'bold 30px "Microsoft YaHei", sans-serif';
        g.textAlign = 'center';
        g.lineWidth = 6;
        g.strokeStyle = 'rgba(30,20,20,.85)';
        g.strokeText(p.txt, p.x, p.y);
        g.fillStyle = p.col;
        g.fillText(p.txt, p.x, p.y);
      }
      g.restore();
    }
  }
};

/* ---------- 屏幕抖动 / 顿帧 / 相机回弹 ----------
   移植 sajmoni/screen-shake（GDC 演讲算法）：
   trauma² 控幅度 + 平滑噪声轨迹 + 线性衰减 —— 比随机乱抖更有"打实了"的手感 */
G.trauma = 0;
G.camKick = 0;            // 相机回弹：重击瞬间取景弹一下
G.reduceMotion = false;   // 无障碍：降低晃动/闪白（localStorage 'jzw_reduce_motion' = '1' 开）
try { G.reduceMotion = window.localStorage && window.localStorage.getItem('jzw_reduce_motion') === '1'; } catch (e) {}

function _shHash(n) {
  var x = Math.sin(n * 127.1) * 43758.5453;
  return x - Math.floor(x);
}
function _shNoise(x) {
  var i = Math.floor(x), f = x - i;
  var u = f * f * (3 - 2 * f);
  return _shHash(i) * (1 - u) + _shHash(i + 1) * u;
}

G.addTrauma = function (t) {
  if (G.reduceMotion) t *= 0.28;
  G.trauma = Math.min(1, Math.max(0, (G.trauma || 0) + t));
};

G.kick = function (hitstop, shake) {
  if (hitstop) G.hitstop = Math.max(G.hitstop, hitstop);
  // shake 参数沿用旧量纲（3~16），开方映射成 trauma（trauma² 输出幅度 ≈ shake 线性）
  if (shake) G.addTrauma(Math.sqrt(Math.min(1, shake / 16)));
};

G.updateScreenFx = function (dt) {
  // 旧接口兼容：直接写 G.shake = n 的调用点并入 trauma
  if (G.shake > 0) {
    G.addTrauma(Math.sqrt(Math.min(1, G.shake / 16)));
    G.shake = 0;
  }
  if (G.trauma > 0) {
    G.trauma = Math.max(0, G.trauma - dt * 2.2);
    var amp = G.trauma * G.trauma;
    var tt = (G.t || 0) * 22;
    G.shakeX = (_shNoise(tt) * 2 - 1) * 18 * amp;
    G.shakeY = (_shNoise(tt + 100) * 2 - 1) * 12 * amp;
  } else {
    G.shakeX = 0; G.shakeY = 0;
  }
  // 相机回弹衰减
  if (G.camKick > 0) G.camKick = Math.max(0, G.camKick - dt * 5.5);
  // 闪白限频（防光敏）：1 秒内超过 3 次就把后续闪白压成微亮
  if (G.flash > 0 && !G._flashPrev) {
    if (!G._flashHits) G._flashHits = [];
    G._flashHits.push(G.t || 0);
  }
  G._flashPrev = G.flash > 0;
  if (G._flashHits && G._flashHits.length) {
    while (G._flashHits.length && (G.t || 0) - G._flashHits[0] > 1) G._flashHits.shift();
    G._flashHot = G._flashHits.length > 3;
  }
  if (G.flash > 0) G.flash = Math.max(0, G.flash - dt * 3.2);
};
