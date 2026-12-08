/* 基战王 · 战斗：角色状态机、判定、飞行道具、AI
   键位参考《死神VS火影》：A/D 移动 · W 上（二段跳/上挑）· S 防御
   J 普攻/确定 · K 跳跃 · L 冲刺 · U 远程 · I 必杀（耗气） */
'use strict';

/* ---------- VirtualInput：动作缓冲队列 ----------
   灵感来自 ioNihal/Game2D 的 VirtualInput：把「意图」排队进缓冲，
   每帧采样成 ctrl。AI 连段、联机远端输入、回放都走这一个入口。 */
function VirtualInput() {
  this.q = [];        // 一次性动作 {act, at}
  this.held = {};     // 持续按键 act -> 过期时刻
  this.t = 0;
}
VirtualInput.prototype.tap = function (act, delay) {
  this.q.push({ act: act, at: this.t + (delay || 0) });
  if (this.q.length > 24) this.q.shift();
};
VirtualInput.prototype.hold = function (act, dur) {
  this.held[act] = this.t + (dur == null ? 0.12 : dur);
};
VirtualInput.prototype.sample = function (dt) {
  this.t += dt;
  var c = { left: false, right: false, up: false, jump: false, light: false,
            dash: false, ranged: false, heavy: false, block: false, blockHit: false,
            special: false, hiss: false, leftHit: false, rightHit: false };
  for (var k in this.held) {
    if (this.held.hasOwnProperty(k) && this.held[k] > this.t) c[k] = true;
  }
  for (var i = this.q.length - 1; i >= 0; i--) {
    if (this.q[i].at <= this.t) {
      c[this.q[i].act] = true;
      this.q.splice(i, 1);
    }
  }
  return c;
};
VirtualInput.prototype.clear = function () { this.q.length = 0; this.held = {}; };

function mergeCtrl(a, b) {
  var c = {};
  for (var k in a) if (a.hasOwnProperty(k)) c[k] = a[k];
  for (var k2 in b) if (b.hasOwnProperty(k2) && b[k2]) c[k2] = true;
  return c;
}

var PHYS = {
  GRAVITY: 2600,
  WALK: 380,          // 跑速：贴近格斗游戏
  JUMP: 980,
  AIR_CTRL: 1.15,     // 空中手感接近地面
  AIR_CAP: 1.06,      // 空中水平速度上限（相对走速）
  FRICTION: 0.86,
  DASH_V: 1500,
  DASH_T: 0.22,
  AIR_DASH_V: 1040,   // 空中冲刺
  AIR_DASH_T: 0.17,
  FAST_FALL: 1500,    // 急降速度
  SUPER_JUMP: 1.30,   // 大跳（S+K）
  AIR_JUMPS: 2,       // 二段 + 三段
  AIR_DASHES: 1,
  SPECIAL_QI: 75      // 必杀气槽上限（改短 1/4：100 → 75）
};

/* 大乱斗模式：机动性全面增强（多段跳/多段空冲/更快更飘） */
function physOf() {
  var sm = (typeof Game !== 'undefined' && Game && Game.smash);
  return {
    airJ: sm ? 5 : PHYS.AIR_JUMPS,
    airD: sm ? 2 : PHYS.AIR_DASHES,
    jumpMul: sm ? 1.26 : 1,
    speedMul: sm ? 1.34 : 1,
    dashMul: sm ? 1.35 : 1,
    airDashMul: sm ? 1.28 : 1,
    gravMul: sm ? 0.88 : 1
  };
}

var MOVES = {
  claw: [
    { name: '爪击', startup: 0.10, active: 0.08, recover: 0.15, dmg: 6, range: 172, kb: 130, hs: 0.05, shake: 4, sfx: 'swipe' },
    { name: '爪击', startup: 0.09, active: 0.08, recover: 0.16, dmg: 6, range: 178, kb: 165, hs: 0.06, shake: 5, sfx: 'swipe' },
    { name: '甩尾', startup: 0.14, active: 0.11, recover: 0.30, dmg: 10, range: 186, kb: 260, hs: 0.09, shake: 9, sfx: 'hit', banner: '连' }
  ],
  up: { name: '上挑', startup: 0.09, active: 0.10, recover: 0.24, dmg: 9, range: 162, kb: 30, hs: 0.10, shake: 5, stun: 0.48, sfx: 'swipe' },
  heavy: { name: '飞扑', poise: true, startup: 0.16, active: 0.16, recover: 0.34, dmg: 16, range: 208, kb: 300, hs: 0.08, shake: 10, lunge: 520, sfx: 'hit' },
  // 重攻击（按住方向 + J）：出手慢但砸得狠。不给霸体——按住方向无脑连打会被打断
  smash: { name: '重击', startup: 0.26, active: 0.12, recover: 0.48, dmg: 11, range: 185, kb: 300, hs: 0.12, shake: 12, lunge: 120, sfx: 'heavy', banner: '重' },
  // 空中攻击（空中 J）：滞空快爪，能打到地面目标
  air: { name: '空爪', startup: 0.08, active: 0.10, recover: 0.16, dmg: 8, range: 168, kb: 150, hs: 0.06, shake: 4, sfx: 'swipe', vtol: 200 },
  // 空中变体（空中按住方向 + J）：俯冲砸下去
  airdive: { name: '俯冲', startup: 0.13, active: 0.16, recover: 0.24, dmg: 14, range: 195, kb: 270, hs: 0.12, shake: 8, sfx: 'hit', vtol: 320, lunge: 560, banner: '俯冲' },
  ranged: { name: '哈气弹', startup: 0.13, active: 0.02, recover: 0.26, sfx: 'hiss' },
  special: { name: '饿虎扑食', poise: true, startup: 0.14, active: 0.24, recover: 0.42, dmg: 34, range: 250, kb: 430, hs: 0.16, shake: 18, lunge: 660, sfx: 'heavy', banner: '饿虎扑食' },

  // —— 敌人专属技能 ——
  // 耄耋老师：大范围哈气冲击波（以自身为中心，不分朝向）
  nova: { name: '哈气冲击波', poise: true, startup: 0.62, active: 0.22, recover: 0.55, dmg: 17, area: 290,
          kb: 240, hs: 0.16, shake: 15, stun: 0.55, sfx: 'heavy', banner: '哈气冲击波' },
  // 大狗嚼：抓取撕咬，不可格挡，会把人拽过来
  grab: { name: '抓取撕咬', poise: true, startup: 0.32, active: 0.14, recover: 0.72, dmg: 26, range: 132,
          kb: 300, hs: 0.55, shake: 12, unblockable: true, pull: true, sfx: 'heavy', banner: '撕咬' },
  // 溺捞鼠：伸长手臂的长距离近战
  longarm: { name: '长手', poise: true, startup: 0.36, active: 0.16, recover: 0.42, dmg: 13, range: 315,
             kb: 150, hs: 0.14, shake: 8, sfx: 'hit' }
};

/* 每个剧情敌人自己的必杀：名字、动作距离、伤害、颜色都不同，不能都叫饿虎扑食 */
var ULTIMATES = {
  maodie:      { name: '猫拳·碎星', color: '#d6b8ff', fx: 'palm',
                 move: { name: '猫拳·碎星', poise: true, startup: 0.18, active: 0.22, recover: 0.44, dmg: 27, range: 235, kb: 360, hs: 0.15, shake: 16, lunge: 540, sfx: 'heavy', banner: '猫拳·碎星' } },
  dingdongji:  { name: '鸡群冲锋', color: '#ffd36a', fx: 'rush',
                 move: { name: '鸡群冲锋', poise: true, startup: 0.12, active: 0.28, recover: 0.38, dmg: 24, range: 270, kb: 390, hs: 0.12, shake: 13, lunge: 760, sfx: 'swipe', banner: '鸡群冲锋' } },
  nilao:       { name: '溺海翻浪', color: '#65d6ff', fx: 'wave',
                 move: { name: '溺海翻浪', poise: true, startup: 0.22, active: 0.26, recover: 0.50, dmg: 29, range: 300, kb: 420, hs: 0.18, shake: 18, lunge: 420, sfx: 'heavy', banner: '溺海翻浪' } },
  dagoujiao:   { name: '疯狗撕咬', color: '#ff8a6a', fx: 'bite',
                 move: { name: '疯狗撕咬', poise: true, startup: 0.14, active: 0.20, recover: 0.40, dmg: 30, range: 245, kb: 350, hs: 0.16, shake: 15, lunge: 680, sfx: 'heavy', banner: '疯狗撕咬' } },
  dayun:       { name: '大运碾场', color: '#ffae6a', fx: 'crush',
                 move: { name: '大运碾场', poise: true, startup: 0.28, active: 0.24, recover: 0.55, dmg: 38, range: 230, kb: 520, hs: 0.22, shake: 24, lunge: 380, sfx: 'heavy', banner: '大运碾场' } },
  wailong:     { name: '外星龙息', color: '#b48aff', fx: 'beam',
                 move: { name: '外星龙息', poise: true, startup: 0.24, active: 0.18, recover: 0.42, dmg: 25, range: 330, kb: 330, hs: 0.14, shake: 14, lunge: 560, sfx: 'heavy', banner: '外星龙息' } },
  yuren:       { name: '咸鱼突刺', color: '#7fe0c0', fx: 'stab',
                 move: { name: '咸鱼突刺', poise: true, startup: 0.10, active: 0.16, recover: 0.30, dmg: 18, range: 285, kb: 300, hs: 0.10, shake: 10, lunge: 740, sfx: 'swipe', banner: '咸鱼突刺' } },
  gushen:      { name: '深渊触手', color: '#9a6aff', fx: 'tentacle',
                 move: { name: '深渊触手', poise: true, startup: 0.30, active: 0.22, recover: 0.52, dmg: 27, range: 290, kb: 380, hs: 0.18, shake: 17, lunge: 470, sfx: 'heavy', banner: '深渊触手' } },
  flisa:       { name: '送葬死光', color: '#ff6a8a', fx: 'beam',
                 move: { name: '送葬死光', poise: true, startup: 0.20, active: 0.16, recover: 0.38, dmg: 32, range: 360, kb: 440, hs: 0.17, shake: 20, lunge: 560, sfx: 'heavy', banner: '送葬死光' } },
  jiangjieshi: { name: '陨石天降', color: '#c9a6ff', fx: 'meteor',
                 move: { name: '陨石天降', poise: true, startup: 0.24, active: 0.20, recover: 0.48, dmg: 26, range: 300, kb: 400, hs: 0.16, shake: 18, lunge: 420, sfx: 'heavy', banner: '陨石天降' } }
};


var DEFS = {
  jimi: { key: 'jimi', name: '基米', hp: 120, speed: 380, jump: 980, scale: 0.94, bodyW: 122, dmgMul: 1 },
  hajimi: { key: 'hajimi', name: '哈基米', hp: 130, speed: 176, jump: 640, scale: 0.95, bodyW: 114, dmgMul: 0.75 }
};

/* 七元素（鱼人众）：火水冰雷草风岩 —— 攻击特效与身上光效按元素分色 */
var ELEMS = {
  fire:    { name: '火', spark: ['#ffd0a0', '#ff8a50', '#fff3d0'], ring: '#ff9a5a', shot: '#ff8a50', shot2: '#b84a28', rgb: '255,138,80' },
  water:   { name: '水', spark: ['#9fd8ff', '#4aa8ff', '#e0f4ff'], ring: '#6fc2ff', shot: '#4aa8ff', shot2: '#1e5f9c', rgb: '74,168,255' },
  ice:     { name: '冰', spark: ['#d8f4ff', '#8fe0ff', '#ffffff'], ring: '#a8eaff', shot: '#8fe0ff', shot2: '#3a7fa8', rgb: '143,224,255' },
  thunder: { name: '雷', spark: ['#fff2a8', '#ffd24a', '#ffffff'], ring: '#ffe066', shot: '#ffd24a', shot2: '#9c7a10', rgb: '255,210,74' },
  grass:   { name: '草', spark: ['#c8f0b0', '#7fd46a', '#f0ffe0'], ring: '#8fe07a', shot: '#7fd46a', shot2: '#2e7a3a', rgb: '127,212,106' },
  wind:    { name: '风', spark: ['#e0ffe8', '#b8f0c8', '#ffffff'], ring: '#c8f5d8', shot: '#b8f0c8', shot2: '#4a8a68', rgb: '184,240,200' },
  rock:    { name: '岩', spark: ['#f0d8b0', '#d2a06a', '#fff0d8'], ring: '#e0b078', shot: '#d2a06a', shot2: '#7a5030', rgb: '210,160,106' },
  gold:    { name: '金', spark: ['#fff6c8', '#ffd76a', '#ffffff'], ring: '#ffd76a', shot: '#ffd76a', shot2: '#a87a10', rgb: '255,215,106' }
};

function Fighter(def, x) {
  this.def = def;
  this.look = LOOKS[def.key] || (def.lookKey && LOOKS[def.lookKey]) || LOOKS.jimi;
  this.name = def.name;
  this.x = x;
  this.y = 0;
  this.vx = 0;
  this.vy = 0;
  this.dir = 1;
  this.maxhp = def.hp;
  this.hp = def.hp;
  this.qi = 0;
  this.percent = 0;   // 大乱斗击飞百分比（0~200）
  this.item = null;   // 大乱斗拾取的道具
  this.vi = new VirtualInput();   // 动作缓冲队列（AI 连段 / 联机远端输入）
  this.state = 'idle';
  this.st = 0;
  this.animT = Math.random() * 10;
  this.scale = def.scale;
  this.bodyW = def.bodyW || 86;          // 身体宽度：软碰撞与受击都用它
  this.dmgMul = def.dmgMul || 1;
  this.aiStyle = (def.ai && typeof AI_STYLES !== 'undefined') ? AI_STYLES[def.ai] : null;
  this.elemKey = def.elem || null;
  this.elem = (def.elem && typeof ELEMS !== 'undefined') ? ELEMS[def.elem] : null;
  this.noMelee = !!def.noMelee;    // 只会远程的鱼人
  this.noRanged = !!def.noRanged;  // 只会近战的鱼人
  this.flash = 0;
  this.invuln = 0;
  this.combo = 0;
  this.comboT = 0;
  this.comboIdx = 0;
  this.comboGap = 0;
  this.blockTimer = 0;
  this.hurtDur = 0.26;
  this.move = null;
  this.hitDone = false;
  this.airJumps = PHYS.AIR_JUMPS;
  this.airDashLeft = PHYS.AIR_DASHES;
  this.fastFall = false;
  this.lastTapDir = 0;
  this.lastTapT = -9;
  this.dashCd = 0;
  this.shotCd = 0;
  this.squashX = 1;
  this.squashY = 1;
  this.aiCd = 0.6;
  this.aiBlockT = 0;
  this.aiJumpCd = 0;
  this.aiDashCd = 0;
  this.aiMoveCd = 0;
  this.aiMoveDir = 0;
  this.aiSkillCd = 2.2;
  this.aiThink = 0;
  this.aiBack = 0;
  this.aiFeint = 0;
  this.alive = true;
}

Fighter.prototype.reset = function (x) {
  this.x = x; this.y = 0; this.vx = 0; this.vy = 0;
  this.hp = this.maxhp; this.qi = 0; this.state = 'idle'; this.st = 0;
  this.percent = 0; this.item = null;
  this.scale = this.def.scale;                      // 恢复原尺寸（大乱斗会临时缩小）
  this.bodyW = this.def.bodyW || 86;
  this.flash = 0; this.invuln = 0; this.combo = 0; this.comboT = 0;
  this.alive = true; this.dir = 1; this.blockTimer = 0;
  this.dashCd = 0; this.shotCd = 0; this.hitDone = false; this.move = null;
  this.airJumps = physOf().airJ; this.airDashLeft = physOf().airD;
  this.fastFall = false; this.stepT = 0;
  this.aiCd = 0.6; this.aiBlockT = 0; this.aiJumpCd = 0;
  this.aiDashCd = 0; this.aiMoveCd = 0; this.aiMoveDir = 0; this.aiThink = 0;
  this.aiSkillCd = 2.2;
  this.aiBack = 0; this.aiFeint = 0;
  this.jumpBuf = 0; this.atkBuf = 0; this.dashBuf = 0; this.coyote = 0;
};

function squashTo(f, tx, ty, dt) {
  f.squashX = lerp(f.squashX, tx, Math.min(1, dt * 16));
  f.squashY = lerp(f.squashY, ty, Math.min(1, dt * 16));
}

/* ---------- 主更新 ---------- */
function stepFighter(f, ctrl, opp, bounds, dt, isPlayer) {
  f.animT += dt;
  f.st += dt;
  var aiAirCapable = (typeof Game !== 'undefined' && Game.smash);

  // 动作缓冲队列：AI/远端排队的意图和本帧输入合并（按 OR 语义）
  if (f.vi) ctrl = mergeCtrl(f.vi.sample(dt), ctrl || {});

  // 对手可以是单个 Fighter 或一队（鱼人众波次战）：取最近的活口做「正面」
  var opps = Array.isArray(opp) ? opp : (opp ? [opp] : []);
  var live = [];
  for (var oi = 0; oi < opps.length; oi++) {
    var od = opps[oi];
    if (od && od.alive && od.state !== 'down') live.push(od);
  }
  opp = null;
  for (var oi2 = 0; oi2 < live.length; oi2++) {
    if (!opp || Math.abs(live[oi2].x - f.x) < Math.abs(opp.x - f.x)) opp = live[oi2];
  }

  // 朝向锁定：任何时候都面向对手，后冲刺、空冲也不转身
  if (opp && opp.alive && !f.charge && Math.abs(opp.x - f.x) > 3) {
    f.dir = opp.x > f.x ? 1 : -1;
  }
  if (f.flash > 0) f.flash = Math.max(0, f.flash - dt);
  if (f.invuln > 0) f.invuln = Math.max(0, f.invuln - dt);
  if (f.dashCd > 0) f.dashCd = Math.max(0, f.dashCd - dt);
  if (f.shotCd > 0) f.shotCd = Math.max(0, f.shotCd - dt);
  if (f.comboT > 0) { f.comboT -= dt; if (f.comboT <= 0) f.combo = 0; }
  if (f.comboGap > 0) f.comboGap -= dt;
  if (f.atkRate > 0) f.atkRate -= dt * 0.75;
  if (f.gutHits > 0) {
    // 脱离受击 0.45 秒后连段衰减才重置：站着一直按不会被重置
    if (f.state !== 'hurt') f.gutT = (f.gutT || 0) + dt;
    if (f.gutT > 0.45) { f.gutHits = 0; f.gutT = 0; }
  }

  // 输入缓冲：按键按下后 0.14 秒内都算数。
  // 收招、受击、落地硬直里按的动作不会白按，状态一恢复就接上。
  if (ctrl.jump) f.jumpBuf = 0.14;
  if (ctrl.light) f.atkBuf = 0.14;
  if (ctrl.dash) f.dashBuf = 0.12;
  if (f.jumpBuf > 0) f.jumpBuf -= dt;
  if (f.atkBuf > 0) f.atkBuf -= dt;
  if (f.dashBuf > 0) f.dashBuf -= dt;

  // 站在地面或平台上
  var sup = Plat.supportAt(f.x, f.y + 0.5);
  var onGround = (f.y - sup) < 2.5 && f.vy <= 0;   // 起跳上升中不算着地
  if (onGround && f.vy <= 0) { f.y = sup; f.vy = 0; }
  // 脚踏地面就把空中资源补满（防止某些路径没走到落地分支）
  if (onGround && f.vy <= 0) {
    f.airJumps = physOf().airJ;
    f.airDashLeft = physOf().airD;
    f.fastFall = false;
    f.coyote = 0.09;              // 刚走下平台也能补一脚跳
  } else if (f.coyote > 0) {
    f.coyote -= dt;
  }
  var canAct = (f.state === 'idle' || f.state === 'walk' || f.state === 'block');

  squashTo(f, 1, 1, dt);

  // 倒下
  if (!f.alive) {
    if (f.state !== 'down') { f.state = 'down'; f.st = 0; }
    f.vx *= 0.9;
    f.x += f.vx * dt;
    f.x = clamp(f.x, bounds[0], bounds[1]);
    return;
  }

  // 受击
  if (f.state === 'hurt') {
    f.x += f.vx * dt;
    // 贴地与否看脚下支撑，不看高度（否则低空掠过虚空会被当成落地、滑着不出圈）
    var supHit = Plat.supportAt(f.x, f.y + 0.5);
    var groundedHit = (supHit > -100) && (f.y - supHit) < 2.5 && f.vy <= 0;
    // 击飞滑行：速度大时贴地也保持滑行（大乱斗式被抛出去），慢速才刹停
    var spH = Math.abs(f.vx);
    f.vx *= groundedHit ? (spH > 320 ? 0.972 : 0.90) : 0.9965;
    // 受击也吃重力：否则击飞的抬升力直接丢失，永远飞不出图
    if (!groundedHit) {
      f.vy -= PHYS.GRAVITY * physOf().gravMul * dt;
      f.y += f.vy * dt;
      if (f.vy <= 0) {
        var supHh = Plat.supportAt(f.x, f.y + 0.5);
        if (supHh > -100 && f.y - supHh < 3) { f.y = supHh; f.vy = 0; }
      }
    }
    if (f.st >= f.hurtDur) { f.state = 'idle'; f.st = 0; }
    f.x = clamp(f.x, bounds[0], bounds[1]);
    return;
  }

  // 冲刺（可以穿过对手，穿过去就是换边）
  if (f.state === 'dash') {
    f.x += f.vx * dt;
    f.vx *= 0.93;
    // 冲刺跳：贴着地冲出去再起跳，比原地跳远得多
    if (ctrl.jump && f.st > 0.03) {
      f.vy = f.def.jump * physOf().jumpMul; f.y += 1;
      f.state = 'jump'; f.st = 0;
      f.vx = f.dir * f.def.speed * 1.2;
      f.airJumps = physOf().airJ;
      f.airDashLeft = physOf().airD;
      f.fastFall = false;
      FX.dust(f.x, G.GY, -f.dir, 7);
      SFX.jump();
      return;
    }
    if (f.atkBuf > 0 && f.st > 0.05) { f.atkBuf = 0; Combat.startAttack(f, 'heavy', 0); return; }
    if (ctrl.up && f.st > 0.05) { Combat.startAttack(f, 'up', 0); return; }
    if (f.st >= PHYS.DASH_T) { f.state = 'idle'; f.st = 0; f.vx *= 0.45; }
    f.x = clamp(f.x, bounds[0], bounds[1]);
    return;
  }

  // 出招
  if (f.state === 'attack' || f.state === 'up' || f.state === 'heavy' || f.state === 'special' ||
      f.state === 'ranged' || f.state === 'nova' || f.state === 'grab' || f.state === 'longarm' ||
      f.state === 'smash' || f.state === 'air' || f.state === 'airdive') {
    var mv = f.move;
    if (!mv) { f.state = 'idle'; return; }

    if (f.state === 'heavy' || f.state === 'smash') {
      if (f.st < mv.startup) f.vx = f.dir * (mv.lunge || 0);
      else f.vx *= 0.88;
      f.x += f.vx * dt;
    } else if (f.state === 'air' || f.state === 'airdive') {
      // 空中出招：照样吃重力，可小幅漂移；俯冲一路往下砸
      if (f.state === 'airdive' && f.st < mv.startup + mv.active) {
        f.vx = f.dir * (mv.lunge || 0) * 0.55;
        f.vy = Math.min(f.vy, -520);
      }
      if (!onGround) {
        var apY = f.y;
        f.vy -= PHYS.GRAVITY * physOf().gravMul * dt;
        f.y += f.vy * dt;
        if (isPlayer || aiAirCapable) {
          var ac = f.def.speed * 0.55;
          if (ctrl.left) f.vx = -ac;
          else if (ctrl.right) f.vx = ac;
          else f.vx *= 0.985;
        }
        f.x += f.vx * dt;
        if (f.vy <= 0) {
          var lh = Plat.landOn(f.x, apY, f.y);
          // 虚空图（大乱斗）没有隐形地板：落不到平台就是自由落体
          if (lh < 0 && f.y <= 0 && !(typeof Plat !== 'undefined' && Plat.noGround)) lh = 0;
          if (lh >= 0) {
            f.y = lh; f.vy = 0;
            FX.dust(f.x, G.GY - lh, 0, f.state === 'airdive' ? 8 : 5);
            SFX.land();
            squashTo(f, 1.16, 0.86, dt);
          }
        }
      } else {
        f.vx *= 0.85;
        f.x += f.vx * dt;
      }
    } else if (f.state === 'special') {
      // 饿虎扑食：出招段一路向前猛扑，收招滑行
      if (f.st < mv.startup + mv.active) f.vx = f.dir * (mv.lunge || 660);
      else f.vx *= 0.86;
      f.x += f.vx * dt;
    } else if (f.state === 'ranged') {
      if (!f.hitDone && f.st >= mv.startup) {
        f.hitDone = true;
        Shots.fire(f, opp);
      }
      // 出手时还能走（边退边放），别站着当靶子
      var mspd = f.def.speed * 0.55;
      if (ctrl.left) f.vx = -mspd;
      else if (ctrl.right) f.vx = mspd;
      else f.vx *= 0.82;
      f.x += f.vx * dt;
    }

    var t = f.st;
    if (mv.dmg && t >= mv.startup && t < mv.startup + mv.active && !f.hitDone) {
      // 一挥扫全场：判定范围里的每个对手都吃这一下
      var hitAny = false;
      for (var hi = 0; hi < live.length; hi++) {
        if (Combat.overlaps(f, live[hi], mv)) {
          hitAny = true;
          Combat.resolve(f, live[hi], mv);
        }
      }
      if (hitAny) f.hitDone = true;
      Chicks.hit(f.x + f.dir * (mv.area ? mv.area * 0.55 : mv.range * 0.55), f.dir, mv.dmg || 6);
    }
    // 连段：攻击后段按 J 接下一段；玩家按住方向 + J 转成重击收尾
    if (f.state === 'attack' && isPlayer && t > mv.startup + mv.active * 0.6 && f.atkBuf > 0) {
      if (ctrl.left || ctrl.right) {
        f.atkBuf = 0;
        Combat.startAttack(f, 'smash', 0);
        return;
      }
      if (f.comboIdx < 2) {
        f.atkBuf = 0;
        f.comboIdx++;
        Combat.startAttack(f, 'claw', f.comboIdx);
        return;
      }
    }
    // 收招可以被冲刺取消：打空打中都能马上拉走，不用干等硬直
    if (isPlayer && f.dashBuf > 0 && f.dashCd <= 0 && t > mv.startup + mv.active) {
      f.dashBuf = 0; f.dashCd = 0.42;
      f.state = 'dash'; f.st = 0;
      f.vx = f.dir * PHYS.DASH_V * physOf().dashMul;
      f.invuln = Math.max(f.invuln, 0.08);
      FX.dust(f.x, G.GY - f.y, -f.dir, 6);
      SFX.swipe();
      return;
    }
    if (t >= mv.startup + mv.active + mv.recover) { f.state = 'idle'; f.st = 0; f.move = null; }
    f.x = clamp(f.x, bounds[0], bounds[1]);
    return;
  }

  // 空中
  if (!onGround) {
    // 空中冲刺：横向猛窜，期间不下落
    if (f.state === 'airdash') {
      f.x += f.vx * dt;
      f.vx *= 0.97;
      if (f.st >= PHYS.AIR_DASH_T) {
        f.state = 'fall'; f.st = 0;
        f.vx *= 0.62; f.vy = -60;
      }
      f.x = clamp(f.x, bounds[0], bounds[1]);
      return;
    }

    var prevY = f.y;
    f.vy -= PHYS.GRAVITY * physOf().gravMul * dt;
    f.y += f.vy * dt;
    f.x += f.vx * dt;

    // 空中出招（J）：空爪；玩家按住方向 + J 是俯冲变体；手里有道具先用道具
    if (f.atkBuf > 0) {
      f.atkBuf = 0;
      if (Game.smash && typeof Smash !== 'undefined' && Smash.useItem(f)) return;
      if (isPlayer && (ctrl.left || ctrl.right)) Combat.startAttack(f, 'airdive', 0);
      else Combat.startAttack(f, 'air', 0);
      return;
    }

    // 大乱斗 AI 也拥有玩家同款空中操控/多段跳，否则任何跨平台规划都等于蒙眼飞
    if (isPlayer || aiAirCapable) {
      var airCap = f.def.speed * physOf().speedMul * PHYS.AIR_CAP;
      if (ctrl.left) f.vx -= f.def.speed * physOf().speedMul * PHYS.AIR_CTRL * dt * 4;
      if (ctrl.right) f.vx += f.def.speed * physOf().speedMul * PHYS.AIR_CTRL * dt * 4;
      f.vx = clamp(f.vx, -airCap, airCap);

      // 空中冲刺（L）：左右方向按当前输入，不按就是朝向。只改速度，不转身
      if (f.dashBuf > 0 && f.airDashLeft > 0) {
        f.dashBuf = 0;
        f.airDashLeft--;
        var ad = (ctrl.left && !ctrl.right) ? -1 : (ctrl.right && !ctrl.left) ? 1 : f.dir;
        f.state = 'airdash'; f.st = 0;
        f.vx = ad * PHYS.AIR_DASH_V * physOf().airDashMul;
        f.vy = 0;
        f.invuln = Math.max(f.invuln, 0.06);
        FX.dust(f.x, G.GY - f.y, -ad, 5);
        FX.text(f.x, G.GY - f.y - 140, '空冲', '#bfe9ff');
        SFX.swipe();
        return;
      }

      // 离地容错：刚走出平台边缘 0.09 秒内按跳，按地面跳处理
      if (f.jumpBuf > 0 && f.coyote > 0) {
        f.jumpBuf = 0; f.coyote = 0;
        f.vy = f.def.jump * 0.96;
        f.fastFall = false;
        FX.dust(f.x, G.GY - f.y, 0, 5);
        SFX.jump();
        return;
      }

      // 多段跳：K 或 W，空中还能再跳两次
      if ((ctrl.up || f.jumpBuf > 0) && f.airJumps > 0) {
        if (f.jumpBuf > 0) f.jumpBuf = 0;
        f.airJumps--;
        f.vy = f.def.jump * (f.airJumps === 1 ? 0.92 : 0.80);
        f.fastFall = false;
        FX.dust(f.x, G.GY - f.y, 0, 6);
        FX.text(f.x, G.GY - f.y - 150, f.airJumps === 1 ? '二段' : '三段', '#bfe9ff');
        SFX.jump();
        return;
      }

      // 急降（S，空中按下才算）：直接砸下去
      if (ctrl.blockHit && !f.fastFall) {
        f.fastFall = true;
        f.vy = Math.min(f.vy, -PHYS.FAST_FALL);
        FX.dust(f.x, G.GY - f.y, 0, 4);
        return;
      }
    }

    var landH = -1;
    if (f.vy <= 0) {
      landH = Plat.landOn(f.x, prevY, f.y);
      // 虚空图（大乱斗）没有隐形地板：落不到平台就一路掉进虚空
      if (landH < 0 && f.y <= 0 && !(typeof Plat !== 'undefined' && Plat.noGround)) landH = 0;
    }
    if (landH >= 0) {
      f.y = landH; f.vy = 0;
      f.airJumps = physOf().airJ;
      f.airDashLeft = physOf().airD;
      f.fastFall = false;
      f.state = 'idle'; f.st = 0;
      FX.dust(f.x, G.GY - landH, 0, f.hardLand ? 9 : 5);
      f.hardLand = false;
      SFX.land();
      squashTo(f, 1.18, 0.84, dt);
    } else {
      f.state = f.vy > 30 ? 'jump' : 'fall';
      if (f.vy < -900) f.hardLand = true;
    }
    f.x = clamp(f.x, bounds[0], bounds[1]);
    return;
  }

  // 大跳（S + K）：比普通跳更高更远，用来抢高台
  if (onGround && ctrl.block && f.jumpBuf > 0) {
    f.jumpBuf = 0;
    f.vy = f.def.jump * PHYS.SUPER_JUMP * physOf().jumpMul;
    f.y += 1;
    f.state = 'jump'; f.st = 0;
    f.airJumps = physOf().airJ;
    f.airDashLeft = physOf().airD;
    f.fastFall = false;
    f.vx = f.dir * f.def.speed * 0.55;
    FX.dust(f.x, G.GY, 0, 10);
    FX.text(f.x, G.GY - 150, '大跳', '#ffe9a8');
    SFX.jump();
    return;
  }

  // 防御（S 长按）
  if (ctrl.block && canAct) {
    if (f.state !== 'block') { f.state = 'block'; f.st = 0; f.blockTimer = 0; }
    f.blockTimer += dt;
    f.vx *= 0.7;
    f.x += f.vx * dt;
    f.x = clamp(f.x, bounds[0], bounds[1]);
    return;
  }
  if (f.state === 'block' && !ctrl.block) { f.state = 'idle'; f.st = 0; f.blockTimer = 0; }

  // 跳跃（K）
  if (f.jumpBuf > 0 && (f.state === 'idle' || f.state === 'walk')) {
    f.jumpBuf = 0;
    f.vy = f.def.jump * physOf().jumpMul;
    f.y += 1;
    f.state = 'jump'; f.st = 0;
    f.airJumps = physOf().airJ;
    f.airDashLeft = physOf().airD;
    f.fastFall = false;
    FX.dust(f.x, G.GY, 0, 4);
    SFX.jump();
    return;
  }

  // 必杀（I，耗气）：饿虎扑食——向前猛扑，扑中就是大伤害+打斗烟雾
  if (ctrl.special && f.qi >= PHYS.SPECIAL_QI) {
    f.qi = 0;
    Combat.startAttack(f, 'special', 0);
    return;
  }
  // 专属技能（AI 用）
  if (ctrl.skill) {
    var sk = ctrl.skill;
    ctrl.skill = null;
    if (sk === 'summon') {
      Chicks.spawn(f.x, f.dir);
      f.aiSkillCd = rnd(5, 7.5);
      FX.text(f.x, G.GY - 190, '来人！', '#ffe9a8');
      SFX.hiss();
      return;
    }
    if (MOVES[sk]) {
      f.aiSkillCd = rnd(3.2, 5.2);
      Combat.startAttack(f, sk, 0);
      return;
    }
  }
  // 远程（U）
  if (ctrl.ranged && f.shotCd <= 0) {
    f.shotCd = 0.55;
    f.state = 'ranged'; f.st = 0; f.move = MOVES.ranged; f.hitDone = false;
    return;
  }
  // 冲刺（L）
  if (f.dashBuf > 0 && f.dashCd <= 0) {
    f.dashBuf = 0;
    var ddir = ctrl.back ? -f.dir : f.dir;
    f.state = 'dash'; f.st = 0;
    f.vx = ddir * PHYS.DASH_V;
    f.dashCd = 0.42;
    f.invuln = 0.08;
    FX.dust(f.x, G.GY, -ddir, 6);
    SFX.swipe();
    return;
  }
  // 飞扑（保留给 AI）
  if (ctrl.heavy) {
    Combat.startAttack(f, 'heavy', 0);
    return;
  }
  // 上挑（W）
  if (ctrl.up) {
    Combat.startAttack(f, 'up', 0);
    return;
  }
  // 普攻（J）：不按方向是三段爪击；玩家按住方向 + J 是重击；大乱斗手里有道具先用道具
  if (f.atkBuf > 0) {
    f.atkBuf = 0;
    if (Game.smash && typeof Smash !== 'undefined' && Smash.useItem(f)) return;
    if (isPlayer && (ctrl.left || ctrl.right)) {
      Combat.startAttack(f, 'smash', 0);
      return;
    }
    var idx = (f.comboGap > 0 && f.comboIdx < 2) ? f.comboIdx + 1 : 0;
    Combat.startAttack(f, 'claw', idx);
    return;
  }

  // 双击方向 = 冲刺（格斗游戏惯例）。只改移动方向，转身交给朝向锁定
  if (isPlayer && (ctrl.leftHit || ctrl.rightHit)) {
    var dd = ctrl.rightHit ? 1 : -1;
    if (f.lastTapDir === dd && (f.animT - f.lastTapT) < 0.26 && f.dashCd <= 0) {
      f.lastTapDir = 0;
      f.lastTapT = -9;
      f.state = 'dash'; f.st = 0;
      f.vx = dd * PHYS.DASH_V;
      f.dashCd = 0.30;
      f.invuln = Math.max(f.invuln, 0.08);
      FX.dust(f.x, G.GY, -dd, 6);
      SFX.swipe();
      return;
    }
    f.lastTapDir = dd;
    f.lastTapT = f.animT;
  }

  // 移动
  var moving = false;
  var spd = f.def.speed * (f.speedMul || 1) * physOf().speedMul;
  if (ctrl.left) { f.vx = -spd; moving = true; }
  else if (ctrl.right) { f.vx = spd; moving = true; }
  else f.vx *= PHYS.FRICTION * 0.6;

  f.x += f.vx * dt;
  f.x = clamp(f.x, bounds[0], bounds[1]);
  if (moving) {
    if (f.state !== 'walk') { f.state = 'walk'; f.st = 0; f.stepT = 0; }
    f.stepT = (f.stepT || 0) + dt;
    if (f.stepT > 0.22) {          // 和 4.5Hz 的迈步帧对齐，脚步落地才扬尘
      f.stepT = 0;
      FX.dust(f.x - f.dir * 12, G.GY - f.y, -f.dir, 2);
    }
  } else {
    if (f.state !== 'idle') { f.state = 'idle'; }
  }
  // 走出去就往下掉
  if (f.y > Plat.supportAt(f.x, f.y) + 2.5) { f.state = 'fall'; f.vy = 0; }
}

/* ---------- 飞行道具 ---------- */
/* 叮咚鸡叫来的小黄鸡：血少、跑得快、会啄人 */
var Chicks = {
  list: [],
  clear: function () { this.list.length = 0; },
  spawn: function (x, dir) {
    for (var i = 0; i < 2; i++) {
      this.list.push({
        x: x + (i ? 46 : -46) * (dir || 1), y: 0, hp: 12,
        dir: dir || 1, t: Math.random() * 3, hitCd: 0, alive: true
      });
    }
  },
  update: function (dt, player) {
    for (var i = this.list.length - 1; i >= 0; i--) {
      var c = this.list[i];
      c.t += dt; c.hitCd -= dt;
      if (!player || !player.alive) continue;
      var dx = player.x - c.x;
      c.dir = dx >= 0 ? 1 : -1;
      c.x += c.dir * 128 * dt;
      c.x = clamp(c.x, ARENA[0], ARENA[1]);
      if (Math.abs(dx) < 46 && c.hitCd <= 0 && player.y < 40) {
        c.hitCd = 1.05;
        if (player.invuln <= 0) {
          player.hp = Math.max(0, player.hp - 4);
          player.state = 'hurt'; player.st = 0; player.hurtDur = 0.28;
          player.vx = c.dir * 130;
          player.flash = 0.08;
          FX.text(player.x, G.GY - 140, '啄！', '#ffd98a');
          SFX.hit(0.6);
          if (player.hp <= 0) {
            player.alive = false; player.state = 'down'; player.st = 0; SFX.ko();
          }
        }
      }
    }
  },
  // 玩家的招式扫过去就能打到
  hit: function (x, dir, dmg) {
    for (var i = this.list.length - 1; i >= 0; i--) {
      var c = this.list[i];
      if (Math.abs(c.x - x) > 66) continue;
      c.hp -= Math.max(3, dmg * 0.5);
      c.x += dir * 70;
      FX.spark(c.x, G.GY - 34, dir, 4);
      if (c.hp <= 0) {
        FX.text(c.x, G.GY - 78, '叽！', '#ffe9a8');
        this.list.splice(i, 1);
      }
    }
  },
  draw: function (g, camX) {
    for (var i = 0; i < this.list.length; i++) {
      var c = this.list[i];
      var x = c.x - camX;
      var hop = Math.abs(Math.sin(c.t * 6)) * 7;
      g.save();
      g.translate(x, G.GY - 16 - hop);
      g.scale(c.dir, 1);
      // 身体
      g.beginPath(); g.ellipse(0, 0, 15, 13, 0, 0, Math.PI * 2);
      g.fillStyle = '#f5c542'; g.fill();
      g.lineWidth = 3; g.strokeStyle = '#4a3a12'; g.stroke();
      // 头
      g.beginPath(); g.arc(10, -12, 10, 0, Math.PI * 2);
      g.fillStyle = '#f7d057'; g.fill(); g.stroke();
      // 嘴
      g.beginPath(); g.moveTo(19, -13); g.lineTo(27, -10); g.lineTo(19, -7); g.closePath();
      g.fillStyle = '#e8862a'; g.fill(); g.stroke();
      // 眼
      g.beginPath(); g.arc(13, -15, 2.1, 0, Math.PI * 2);
      g.fillStyle = '#2a2013'; g.fill();
      // 脚
      g.beginPath();
      g.moveTo(-3, 11); g.lineTo(-3, 17);
      g.moveTo(3, 11); g.lineTo(3, 17);
      g.strokeStyle = '#e8862a'; g.lineWidth = 3; g.lineCap = 'round'; g.stroke();
      g.restore();
    }
  }
};

var Shots = {
  list: [],
  clear: function () { this.list.length = 0; },
  fire: function (owner, opp) {
    var dark = owner.name === '哈基米';
    var ec = owner.elem;
    this.list.push({
      x: owner.x + owner.dir * 52,
      y: owner.y + 85,
      vx: owner.dir * 470,
      dir: owner.dir,
      owner: owner,
      life: 1.4,
      t: 0,
      dmg: (dark ? 6 : 5) * (owner.dmgMul || 1),
      r: dark ? 17 : 15,
      col: ec ? ec.shot : (dark ? '#6a558c' : '#cfe9e0'),
      col2: ec ? ec.shot2 : (dark ? '#2b2340' : '#7fb8ab')
    });
    FX.dust(owner.x + owner.dir * 50, G.GY - owner.y - 74, owner.dir, 4);
    SFX.kiBlast();
  },
  /* 大乱斗道具弹：自定义伤害/速度/颜色/击飞；arc=true 走抛物线（炸弹） */
  fireCustom: function (owner, spec) {
    this.list.push({
      x: owner.x + owner.dir * 56,
      y: owner.y + 85,
      vx: owner.dir * (spec.speed || 500),
      vy: spec.arc ? 260 : 0,
      dir: owner.dir,
      owner: owner,
      life: spec.arc ? 1.05 : 1.5,
      t: 0,
      dmg: spec.dmg || 6,
      kb: spec.kb || 260,
      r: spec.r || 12,
      col: spec.col || '#ffe0a0',
      col2: spec.col2 || '#8a6a30',
      arc: !!spec.arc
    });
    SFX.noise(0.06, spec.arc ? 900 : 2200, 0.09);
  },
  update: function (dt, a, b) {
    // b 可以是单个对手或一队（波次战）
    var targets = Array.isArray(b) ? [a].concat(b) : [a, b];
    for (var i = this.list.length - 1; i >= 0; i--) {
      var s = this.list[i];
      s.t += dt;
      s.life -= dt;
      s.x += s.vx * dt;
      if (s.arc) { s.vy -= 1500 * dt; s.y += s.vy * dt; }
      var minX = -60, maxX = G.W + 60;
      if (typeof Game !== 'undefined' && Game) {
        if (Game.smash) { minX = -60; maxX = 3600; }
        else if (Game.bounds) { minX = Game.bounds[0] - 220; maxX = Game.bounds[1] + 220; }
      }
      var dead = s.life <= 0 || s.x < minX || s.x > maxX;
      if (!dead) {
        for (var k = 0; k < targets.length; k++) {
          var d = targets[k];
          if (!d || d === s.owner || !d.alive || d.state === 'down') continue;
          if (Math.abs(s.x - d.x) < ((d.bodyW || 82) * 0.5 + 12) && Math.abs(s.y - (d.y + 78)) < 52) {
            Combat.shotHit(d, s);
            dead = true;
            break;
          }
        }
        if (!dead && s.owner === a) Chicks.hit(s.x, s.dir, s.dmg || 5);   // 玩家的弹打小黄鸡
      }
      if (dead) this.list.splice(i, 1);
    }
  },
  draw: function (g, camX) {
    for (var i = 0; i < this.list.length; i++) {
      var s = this.list[i];
      var sx = s.x - camX;
      var sy = G.GY - s.y;
      g.save();
      g.globalAlpha = 0.22;
      g.fillStyle = s.col;
      g.beginPath();
      g.ellipse(sx - s.dir * 26, sy, s.r * 1.9, s.r * 0.72, 0, 0, Math.PI * 2);
      g.fill();
      g.globalAlpha = 0.95;
      g.fillStyle = s.col;
      g.beginPath();
      g.arc(sx, sy, s.r, 0, Math.PI * 2);
      g.fill();
      g.lineWidth = 3;
      g.strokeStyle = s.col2;
      g.stroke();
      g.strokeStyle = s.col2;
      g.globalAlpha = 0.55;
      g.lineWidth = 2;
      g.beginPath();
      g.arc(sx, sy, s.r * 0.55, s.t * 14, s.t * 14 + 2.2);
      g.stroke();
      g.beginPath();
      g.arc(sx, sy, s.r * 0.3, -s.t * 18, -s.t * 18 + 2);
      g.stroke();
      g.restore();
    }
  }
};

/* ---------- 战斗结算 ---------- */
function pvpMode() {
  return typeof Game !== 'undefined' && (Game.mode === 'duel' || Game.mode === 'net' || Game.smash === true);
}

var Combat = {
  startAttack: function (f, kind, idx) {
    var mv;
    if (kind === 'claw') mv = MOVES.claw[idx];
    else if (kind === 'up') mv = MOVES.up;
    else mv = MOVES[kind];

    f.ultimate = null;
    if (kind === 'special' && f.def && f.def.key !== 'jimi' && ULTIMATES[f.def.key]) {
      f.ultimate = ULTIMATES[f.def.key];
      mv = f.ultimate.move;
    }
    f.move = mv;
    f.state = (kind === 'claw') ? 'attack' : kind;
    f.st = 0;
    f.hitDone = false;
    f.comboIdx = (kind === 'claw') ? idx : 0;
    f.atkRate = Math.min(3, (f.atkRate || 0) + 1);
    f.comboGap = (kind === 'claw') ? 0.55 : 0;

    if (kind === 'heavy') f.vx = f.dir * 180;
    if (kind === 'smash') f.vx = f.dir * 130;
    if (kind === 'airdive') { f.vy = Math.min(f.vy, -720); f.vx = f.dir * 220; }
    if (kind === 'special') {
      f.invuln = 0.55;                 // 扑击途中霸体
      if (!pvpMode()) {
        var uc = f.ultimate;
        G.flash = 0.55;
        G.flashColor = uc ? '235,220,255' : '255,240,200';
        FX.star(f.x + f.dir * 60, G.GY - 110);
        FX.impact(f.x + f.dir * 60, G.GY - f.y - 110, f.dir, 1.35, uc ? uc.color : '#ffe6a3');
        FX.dust(f.x, G.GY - f.y, -f.dir, 9);
        if (uc) FX.text(f.x, G.GY - f.y - 190, uc.name, uc.color);
        SFX.swipe();
      }
    }
    if (kind === 'claw' || kind === 'up' || kind === 'air') SFX.swipe();
  },

  // 判定盒：以「朝向前方」为准，dx 为正表示对手在攻击方向那侧
  overlaps: function (a, d, mv) {
    if (!d || !d.alive) return false;
    if (d.state === 'down') return false;
    if (d.invuln > 0) return false;
    // 距离算到"对方身体的近边"，不是算到中心点。
    // 普通体型（半身 < 75）保持不变；大运这种超宽体型按近边算，
    // 否则玩家得走进车身里才够得着。
    var extra = Math.max(0, (d.bodyW || 150) * 0.5 - 75);
    if (mv.area) {
      // 范围技：以自身为中心一圈，不分朝向
      var rad = Math.abs(d.x - a.x) - extra;
      if (rad > mv.area) return false;
    } else {
      var gap = (d.x - a.x) * a.dir - extra;
      if (gap < -26 || gap > mv.range) return false;
    }
    if (Math.abs(a.y - (d.y + (d.def.yOff || 0))) > (mv.vtol ||
        ((typeof Game !== 'undefined' && Game.smash) ? 140 : 68))) return false;
    return true;
  },

  shotHit: function (d, s) {
    // 结算统计：玩家打出的远程伤害
    if (typeof Game !== 'undefined' && Game.statHit && d !== Game.player) Game.statHit('ranged', s.dmg);
    var hitX = d.x - s.dir * 10;
    var hitY = G.GY - s.y;
    if (Game.smash) {
      d.percent = clamp((d.percent || 0) + s.dmg * 1.7, 0, 200);
      var growthS = (s.kb || 260) * 0.035 + s.dmg * 0.55;
      var launchS = Math.min(2000, (s.kb || 260) * 0.5 + d.percent * growthS);
      var angS = (d.percent > 140 ? 37 : 44) * Math.PI / 180;
      d.vx = s.dir * Math.cos(angS) * launchS;
      d.vy = Math.sin(angS) * launchS;
      d.state = 'hurt'; d.st = 0; d.lastHitT = G.t;
      d.hurtDur = clamp(0.2 + launchS * 0.00035, 0.26, 1.0);
      d.flash = 0.11; d.invuln = 0.04;
      squashTo(d, 1.25, 0.76, 0.05);
      FX.spark(hitX, hitY, s.dir, 8);
      FX.star(hitX, hitY);
      FX.impact(hitX, hitY, s.dir, 1.1);
      G.kick(0.03, 4);
      SFX.hit(1);
      return;
    }
    var blocking = (d.state === 'block' && (s.x - d.x) * d.dir > 0);
    if (blocking) {
      d.hp = Math.max(0, d.hp - 1);
      d.qi = Math.min(100, d.qi + 4);
      SFX.noise(0.06, 3000, 0.1);
      FX.spark(hitX, hitY, -s.dir, 3);
      FX.text(d.x, hitY - 60, '弹开', '#bfe9ff');
      if (d.hp <= 0) { d.alive = false; d.state = 'down'; }
      return;
    }
    d.hp = Math.max(0, d.hp - s.dmg);
    d.state = 'hurt'; d.st = 0; d.hurtDur = 0.2;
    d.vx = s.dir * 70;
    d.flash = 0.07;
    d.qi = Math.min(100, d.qi + 5);
    FX.spark(hitX, hitY, s.dir, 6);
    FX.star(hitX, hitY);
    G.kick(0.02, 3);
    SFX.hit(1);
    if (d.hp <= 0) {
      d.alive = false; d.state = 'down'; d.st = 0;
      SFX.ko(); G.kick(0.16, 14);
    }
  },

  resolve: function (a, d, mv) {
    var hitX = (a.x + d.x) / 2 + a.dir * 10;
    var hitY = G.GY - Math.max(a.y, d.y) - 100;

    // —— 大乱斗：攻击不掉血，只涨击飞百分比 + 把人抛出去（对标任天堂明星大乱斗）——
    if (Game.smash) {
      var blocked = (d.state === 'block' && !mv.unblockable && (a.x - d.x) * d.dir > 0);
      d.percent = clamp((d.percent || 0) + mv.dmg * (blocked ? 0.8 : 1.7), 0, 200);
      // 击飞速度 = 基础击退（小推力）+ 百分比成长；44° 抛物线（高百分比稍压平）
      // 标定：0% ≈ 撞一下挪窝，100% ≈ 明确起飞，200% ≈ 中场能飞出图
      var growth = mv.kb * 0.035 + mv.dmg * 0.55;
      var launch = (mv.kb * 0.5 + d.percent * growth) * (blocked ? 0.5 : 1);
      launch = Math.min(2200, launch);
      var ang = (d.percent > 140 ? 37 : 44) * Math.PI / 180;
      d.vx = a.dir * Math.cos(ang) * launch;
      d.vy = Math.sin(ang) * launch;
      d.state = 'hurt'; d.st = 0;
      d.hurtDur = clamp(0.22 + launch * 0.00035, 0.28, 1.1);
      d.flash = 0.13; d.invuln = 0.04;
      d.qi = Math.min(100, (d.qi || 0) + 3);
      a.qi = Math.min(100, (a.qi || 0) + 4);
      squashTo(d, 1.28, 0.74, 0.05);
      G.kick(mv.hs * 0.75, mv.shake * 0.9);
      if (mv.dmg >= 16) {
        SFX.heavyHit();
        G.flash = Math.max(G.flash, 0.12); G.flashColor = '255,244,214';
        G.camKick = Math.max(G.camKick, 0.7);       // 相机回弹
      } else SFX.hit(1 + mv.dmg / 40);
      FX.spark(hitX, hitY, a.dir, mv.dmg >= 16 ? 14 : 8);
      FX.star(hitX, hitY);
      FX.slash(hitX - a.dir * 20, hitY, a.dir);
      FX.impact(hitX, hitY, a.dir, mv.dmg >= 16 ? 1.5 : 1);
      // 饿虎扑食命中：漫画打斗烟雾团
      if (a.state === 'special') FX.smokePuff(hitX, G.GY - Math.max(a.y, d.y) - 60);
      if (mv.dmg >= 11) FX.text(hitX, hitY - 20, ['砰', '啪', '咔嚓', '咚'][rndInt(0, 3)], '#ffe6a8');
      if (a === Game.player) { a.combo++; a.comboT = 1.4; }
      return;
    }

    // 抓取撕咬不可格挡
    if (!mv.unblockable && d.state === 'block' && (a.x - d.x) * d.dir > 0) {
      if (d.blockTimer <= 0.16) {
        SFX.parry();
        G.kick(0.10, 8);
        G.flash = 0.22; G.flashColor = '180,230,255';
        FX.star(hitX, hitY);
        FX.text(d.x, G.GY - 190, '完美格挡', '#bfe9ff');
        FX.spark(hitX, hitY, -a.dir, 10);
        d.qi = Math.min(100, d.qi + 18);
        a.state = 'hurt'; a.st = 0; a.hurtDur = 0.55;
        a.vx = -a.dir * 160;
        a.hitDone = true;
        return;
      }
      // 挡下来就立刻反击：无脑按 J 进防御等于送机会
      d.aiCd = 0.02;
      d.aiCounter = true;
      var chip = Math.max(1, Math.round(mv.dmg * 0.14));
      d.hp = Math.max(0, d.hp - chip);
      d.vx = a.dir * 70;
      d.qi = Math.min(100, d.qi + 6);
      SFX.noise(0.07, 2600, 0.12);
      FX.spark(hitX, hitY, -a.dir, 4);
      G.kick(0.03, 3);
      if (d.hp <= 0) d.alive = false;
      return;
    }

    if (mv.pull) {
      // 抓取：把人拽到面前
      d.x = a.x + a.dir * 74;
    }
    // 连段伤害衰减：一直连着打，后面的伤害会掉到 4 成。
    // 逼玩家拉开距离重置，而不是站桩无脑 J。
    d.gutHits = (d.gutHits || 0) + 1;
    d.gutT = 0;
    var scale = Math.max(0.30, 1 - 0.16 * (d.gutHits - 1));
    // 出招中被打更疼：对着别人乱按会被反打
    var vuln = (d.move && (d.state === 'attack' || d.state === 'up' ||
                d.state === 'heavy' || d.state === 'smash' || d.state === 'air' ||
                d.state === 'airdive' || d.state === 'nova' || d.state === 'grab' ||
                d.state === 'longarm')) ? 1.18 : 1;
    var dmg = Math.max(1, Math.round(mv.dmg * (a.dmgMul || 1) * scale * vuln));
    if (typeof Game !== 'undefined' && Game.statHit && d !== Game.player) Game.statHit('melee', dmg);
    d.hp = Math.max(0, d.hp - dmg);

    // 霸体：蓄力技/重击不被打断，只掉血。
    // 敌人的招一旦出到生效段也不吃硬直 —— 无脑乱按会被换血换输。
    var outNow = d.move && (d.move.poise ||
      (d.def && d.def.ai && (d.def.ai === 'tank' || d.st >= (d.move.startup || 0) - 0.02)));
    if (outNow) {
      FX.text(d.x, G.GY - 170, '霸体', '#ffd98a');
      if (d.hp <= 0) { d.alive = false; d.state = 'down'; d.st = 0; SFX.ko(); }
      return;
    }

    // 连到第 4 下强制脱身：乱按接不满一套，必须拉开再打
    if (d.gutHits >= 4) {
      d.gutHits = 0; d.gutT = 0;
      d.invuln = Math.max(d.invuln, 0.38);
      d.vx = a.dir * 340;
      d.aiCd = Math.min(d.aiCd, 0.15);     // 脱身方稍后就能还手
      d.state = 'hurt'; d.st = 0; d.lastHitT = G.t; d.hurtDur = 0.34;
      FX.text(d.x, G.GY - 180, '脱身', '#bfe9ff');
      FX.spark(hitX, hitY, a.dir, 8);
      SFX.parry();
      if (d.hp <= 0) { d.alive = false; d.state = 'down'; d.st = 0; SFX.ko(); }
      return;
    }
    d.state = 'hurt';
    d.st = 0;
    d.hurtDur = mv.stun || (mv.hs > 0.1 ? 0.42 : 0.26);
    d.vx = a.dir * mv.kb;
    d.flash = 0.15;
    d.invuln = 0.05;
    d.qi = Math.min(100, d.qi + 7);
    a.qi = Math.min(100, a.qi + 9);
    squashTo(d, 1.3, 0.72, 0.045);

    // 打击感：顿帧加长（抓取这类长顿帧保持原值）、震屏放大
    var hs2 = mv.hs >= 0.3 ? mv.hs : mv.hs * 1.35;
    G.kick(hs2, mv.shake * 1.25);
    if (mv.dmg >= 16) {
      SFX.heavyHit();
      // 重击带一瞬全屏闪白 + 相机回弹，砸实的感觉
      G.flash = Math.max(G.flash, 0.16);
      G.flashColor = '255,244,214';
      G.camKick = Math.max(G.camKick, 0.7);
    } else SFX.hit(1 + mv.dmg / 40);
    FX.spark(hitX, hitY, a.dir, mv.dmg >= 16 ? 16 : 9, a.elem && a.elem.spark);
    FX.star(hitX, hitY);
    FX.slash(hitX - a.dir * 20, hitY, a.dir);
    FX.impact(hitX, hitY, a.dir, mv.dmg >= 16 ? 1.5 : 1, a.elem && a.elem.ring);
    FX.dust(d.x, G.GY, a.dir, 4);
    // 饿虎扑食命中：漫画打斗烟雾团 + 必杀专属爆发
    if (a.state === 'special' && !pvpMode()) {
      var ach = a.ultimate ? a.ultimate.color : '#ffe6a3';
      FX.smokePuff(hitX, G.GY - Math.max(a.y, d.y) - 60);
      SFX.specialImpact();
      G.flash = 0.82; G.flashColor = a.ultimate ? '235,220,255' : '255,235,160';
      G.kick(0.2, 24);
      FX.impact(hitX, hitY, a.dir, 2.4, ach);
    }
    // 七元素：攻击特效按元素区分
    if (a.elem) {
      if (a.elemKey === 'thunder') {
        G.flash = Math.max(G.flash, 0.12); G.flashColor = '255,240,140';
      } else if (a.elemKey === 'fire') {
        FX.spark(hitX, hitY, a.dir, 6, ['#ff9a5a', '#ffd0a0']);
      } else if (a.elemKey === 'ice') {
        FX.star(hitX + a.dir * 12, hitY - 8);
      } else if (a.elemKey === 'water') {
        FX.spark(hitX, hitY, a.dir, 6, ['#9fd8ff']);
      } else if (a.elemKey === 'grass') {
        FX.dust(hitX, G.GY - 40, a.dir, 3);
      } else if (a.elemKey === 'wind') {
        FX.slash(hitX + a.dir * 18, hitY + 10, a.dir);
      } else if (a.elemKey === 'rock') {
        G.shake = Math.max(G.shake, 6);
      }
    }

    if (mv.dmg >= 11) FX.text(hitX, hitY - 20, ['砰', '啪', '咔嚓', '咚'][rndInt(0, 3)], '#ffe6a8');

    if (a === Game.player) { a.combo++; a.comboT = 1.4; }
    if (d.hp <= 0) {
      d.alive = false;
      d.state = 'down'; d.st = 0;
      SFX.ko();
      G.kick(0.22, 16);
      G.flash = Math.max(G.flash, 0.28);
      G.flashColor = '255,240,200';
      G.camKick = 1;
    }
  }
};

/* ---------- 哈基米的 AI ---------- */
/* ---------- 敌人性格：决定它怎么打，而不是只会站桩挥爪 ---------- */
var AI_STYLES = {
  // 老练：保持中距离，读招格挡，抓你收招的空档反击（进攻欲望上调）
  counter: { skill: 'nova', role: 'melee', keepMin: 150, keepMax: 240, aggro: 0.60, block: 0.42, jump: 0.10,
             dash: 0.14, ranged: 0, retreat: 0.32, cdMul: 1.05, read: 0.48, move: 0.35 },
  // 骚扰：拉开距离放弹、频繁起跳、突进一下就跑（进攻欲望上调）
  harass:  { skill: 'summon', role: 'ranged', keepMin: 235, keepMax: 335, aggro: 0.54, block: 0.30, jump: 0.55,
             dash: 0.55, ranged: 1, retreat: 0.33, cdMul: 0.92, read: 0.40, move: 0.7 },
  // 压制：贴身缠斗，几乎不退
  tank:    { skill: 'longarm', role: 'melee', keepMin: 100, keepMax: 175, aggro: 0.85, block: 0.52, jump: 0.06,
             dash: 0.22, ranged: 0, retreat: 0.08, cdMul: 0.87, read: 0.56, move: 0.25 },
  // 突进：疯狂冲刺贴身，飞扑连段
  rush:    { skill: 'grab', keepMin: 105, keepMax: 190, aggro: 0.9, block: 0.34, jump: 0.22,
             dash: 0.70, ranged: 0, retreat: 0.12, cdMul: 0.75, read: 0.44, move: 0.40 },
  // 鱼人·近战：贴身缠斗，无特殊技能
  fishMelee:  { skill: null, role: 'melee', keepMin: 70, keepMax: 165, aggro: 0.88, block: 0.20, jump: 0.12,
                dash: 0.35, ranged: 0, retreat: 0.10, cdMul: 0.68, read: 0.28, move: 0.55 },
  // 鱼人·远程：拉开距离丢元素弹，无特殊技能
  fishRanged: { skill: null, role: 'ranged', keepMin: 250, keepMax: 380, aggro: 0.10, block: 0.15, jump: 0.25,
                dash: 0.35, ranged: 1, retreat: 0.50, cdMul: 0.9, read: 0.30, move: 0.80 },
  // —— 多人选角用的差异化性格 ——
  balanced:   { skill: null, role: 'melee', keepMin: 130, keepMax: 230, aggro: 0.68, block: 0.38, jump: 0.28,
                dash: 0.42, ranged: 0, retreat: 0.22, cdMul: 0.90, read: 0.40, move: 0.55, heavy: 0.12, combo: 0.65 },
  sensei:     { skill: null, role: 'melee', keepMin: 155, keepMax: 255, aggro: 0.55, block: 0.58, jump: 0.15,
                dash: 0.18, ranged: 0, retreat: 0.35, cdMul: 1.02, read: 0.62, move: 0.35, heavy: 0.18, combo: 0.40 },
  zoner:      { skill: null, role: 'ranged', keepMin: 240, keepMax: 360, aggro: 0.35, block: 0.20, jump: 0.35,
                dash: 0.50, ranged: 0.80, retreat: 0.40, cdMul: 0.95, read: 0.35, move: 0.70, heavy: 0.05, combo: 0.30 },
  brawler:    { skill: null, role: 'melee', keepMin: 90, keepMax: 180, aggro: 0.95, block: 0.28, jump: 0.20,
                dash: 0.60, ranged: 0, retreat: 0.08, cdMul: 0.70, read: 0.32, move: 0.45, heavy: 0.35, combo: 0.75 },
  juggernaut: { skill: null, role: 'melee', keepMin: 110, keepMax: 190, aggro: 0.90, block: 0.62, jump: 0.04,
                dash: 0.12, ranged: 0, retreat: 0.06, cdMul: 1.00, read: 0.50, move: 0.20, heavy: 0.45, combo: 0.45 },
  aerial:     { skill: null, role: 'melee', keepMin: 120, keepMax: 240, aggro: 0.65, block: 0.25, jump: 0.55,
                dash: 0.50, ranged: 0.20, retreat: 0.25, cdMul: 0.85, read: 0.30, move: 0.60, heavy: 0.15, combo: 0.60 },
  elemental:  { skill: null, role: 'ranged', keepMin: 190, keepMax: 320, aggro: 0.50, block: 0.22, jump: 0.30,
                dash: 0.45, ranged: 0.70, retreat: 0.35, cdMul: 0.82, read: 0.30, move: 0.65, heavy: 0.08, combo: 0.35 },
  boss:       { skill: null, role: 'melee', keepMin: 100, keepMax: 200, aggro: 0.80, block: 0.55, jump: 0.08,
                dash: 0.20, ranged: 0.15, retreat: 0.10, cdMul: 0.85, read: 0.55, move: 0.25, heavy: 0.38, combo: 0.50 },
  duelist:    { skill: null, role: 'melee', keepMin: 140, keepMax: 230, aggro: 0.70, block: 0.45, jump: 0.25,
                dash: 0.55, ranged: 0.15, retreat: 0.25, cdMul: 0.80, read: 0.45, move: 0.50, heavy: 0.25, combo: 0.70 }
};

function aiControl(f, opp, dt) {
  var c = { left: false, right: false, up: false, jump: false, light: false, dash: false,
            ranged: false, heavy: false, block: false, special: false, hiss: false };
  if (!opp || !opp.alive || !f.alive) return c;
  // Boss 自适应：即使自己在出招/受击也持续观察玩家
  if (typeof Adapt !== 'undefined' && Adapt.active(f)) Adapt.observe(f, opp, dt);
  if (f.state === 'hurt' || f.state === 'down' || f.state === 'attack' || f.state === 'up' ||
      f.state === 'heavy' || f.state === 'smash' || f.state === 'air' || f.state === 'airdive' ||
      f.state === 'special' || f.state === 'ranged' ||
      f.state === 'dash' || f.state === 'airdash') return c;

  var st = f.aiStyle || AI_STYLES.rush;
  // 多人 AI 单独加强：更凶、更快、更爱跳，但不直接改剧情 style
  if (f.multiplayer) {
    var ms = {};
    for (var mk in st) if (st.hasOwnProperty(mk)) ms[mk] = st[mk];
    ms.aggro = Math.min(1, (st.aggro || 0.6) * 1.35 + 0.06);
    ms.cdMul = Math.max(0.5, (st.cdMul || 1) * 0.68);
    ms.jump = Math.min(1, (st.jump || 0.2) * 1.55 + 0.12);
    ms.block = Math.min(0.72, (st.block || 0.2) + 0.08);
    ms.read = Math.min(0.8, (st.read || 0.3) + 0.08);
    st = ms;
  }
  // Boss 越打越聪明：Adapt 在线微调风格参数（只在开了 adaptive 的关卡生效）
  if (typeof Adapt !== 'undefined' && Adapt.active(f)) st = Adapt.tune(f, st);
  var dx = opp.x - f.x;
  var ad = Math.abs(dx);
  var dir = dx >= 0 ? 1 : -1;

  f.aiCd -= dt; f.aiBlockT -= dt; f.aiJumpCd -= dt;
  f.aiDashCd -= dt; f.aiMoveCd -= dt; f.aiThink -= dt;
  if (f.aiSkillCd > 0) f.aiSkillCd -= dt;
  f.aiBack -= dt; f.aiFeint -= dt;

  var oppAtk = (opp.state === 'attack' || opp.state === 'up' ||
                opp.state === 'heavy' || opp.state === 'smash' ||
                opp.state === 'air' || opp.state === 'airdive' ||
                opp.state === 'special');
  var oppRecover = oppAtk && opp.move &&
    opp.st > (opp.move.startup + opp.move.active) * 0.75;
  // 危险半径贴着招式射程：站得比爪击远还举盾就成摆烂了
  var danger = oppAtk && ad < 225 && Math.abs(opp.y - f.y) < 105;

  // —— 感知：每 0.15~0.28 秒重新读一次场，不做逐帧抖动
  if (f.aiThink <= 0) {
    f.aiThink = rnd(0.15, 0.28);
    // 玩家越是一顿乱按，对手越会读招防守 —— 无脑普攻会被防住并被反击
    var boost = clamp((opp.atkRate || 0) * 0.20, 0, 0.40);
    if (danger && Math.random() < st.read + boost) {
      if (Math.random() < Math.min(0.9, st.block + boost)) f.aiBlockT = rnd(0.24, 0.42);
      else f.aiBack = rnd(0.12, 0.22);
    }
  }
  if (f.aiBlockT > 0) {
    // 挡到就打反击，别抱着防御不放
    if (f.aiCounter && ad <= 230) {
      f.aiBlockT = 0;
    } else {
      c.block = true;
      return c;
    }
  }
  if (f.aiBack > 0) { if (dir > 0) c.left = true; else c.right = true; return c; }

  // 持续走位：决策一次就连续走一段，不做原地抖动
  if (f.aiMoveCd <= 0) {
    f.aiMoveCd = rnd(0.3, 0.5);
    if (st.role === 'ranged') {
      if (ad < st.keepMin + 25) f.aiMoveDir = -dir;
      else if (ad > st.keepMax - 25) f.aiMoveDir = dir;
      else f.aiMoveDir = (Math.random() < 0.5 ? -dir : dir);
    } else if (Math.random() < st.move) {
      f.aiMoveDir = (Math.random() < 0.55 ? dir : -dir);
    } else {
      f.aiMoveDir = 0;
    }
  }
  if (f.aiMoveDir) {
    if (f.aiMoveDir > 0) c.right = true; else c.left = true;
  }

  // 够不到就远程压制：多人 AI 不再因为跨平台安全规则变成站桩
  if (f.multiplayer && ad > 235 && f.shotCd <= 0 && Math.random() < 0.46) {
    c.ranged = true; f.shotCd = rnd(0.55, 0.92);
    return c;
  }
  // —— 多人模式：更频繁跳跃换位，空中也敢出手
  if (f.multiplayer && f.aiJumpCd <= 0 && ad > 100) {
    f.aiJumpCd = rnd(0.42, 0.82);
    if (Math.random() < 0.72) {
      c.jump = true;
      var go = (Math.random() < 0.45) ? -dir : dir;
      c.left = go < 0; c.right = go > 0;
      return c;
    }
  }
  if (f.multiplayer && f.y > 18 && ad < 205 && f.aiCd <= 0 && Math.random() < 0.55) {
    c.light = true; f.aiCd = rnd(0.28, 0.48) * st.cdMul;
    return c;
  }

  // 远距离突进：敢压上去，不做站桩看戏
  if (f.multiplayer && ad > 240 && f.aiDashCd <= 0 && Math.random() < 0.34) {
    c.dash = true; c.right = dir > 0; c.left = dir < 0;
    f.aiDashCd = rnd(0.62, 1.0);
    return c;
  }

  // —— 惩罚：你打空了他就冲上来
  if (oppRecover && ad < 300 && ad > 120 && f.aiCd <= 0) {
    if (dir > 0) c.right = true; else c.left = true;
    if (ad < 205) {
      c.heavy = true; f.aiCd = rnd(0.5, 0.8) * st.cdMul;
      // 队列里排一记跟进，别打一下就看戏
      if (f.vi && Math.random() < (st.combo || 0.5)) f.vi.tap('light', 0.42);
    }
    return c;
  }

  // —— 专属技能
  if (!f.multiplayer && st.skill && f.aiSkillCd <= 0 && f.aiCd <= 0) {
    var want = false;
    if (st.skill === 'nova') want = (ad > 130 && ad < 330);
    else if (st.skill === 'grab') want = (ad < 178);
    else if (st.skill === 'longarm') want = (ad > 185 && ad < 345);
    else if (st.skill === 'summon') want = (Chicks.list.length < 3 && ad > 150);
    if (want) { c.skill = st.skill; return c; }
  }

  // —— 远程型：贴身就翻身后撤，拉开距离
  if (st.role === 'ranged' && ad < st.keepMin + 40 && f.aiDashCd <= 0) {
    c.dash = true; c.back = true;
    f.aiDashCd = rnd(0.7, 1.1);
    return c;
  }
  // —— 远程型：只要拉得开就持续丢弹
  if (st.role === 'ranged' && ad > 195 && f.shotCd <= 0) {
    c.ranged = true; f.shotCd = rnd(0.85, 1.35) * (f.multiplayer ? 0.65 : 1);
    f.aiMoveDir = -dir;                                                   // 边退边放
    return c;
  }

  // —— 防空：对手在头顶就跳起来招呼
  if (opp.y > 70 && ad < 245 && f.aiJumpCd <= 0 && Math.random() < st.jump) {
    c.jump = true; f.aiJumpCd = rnd(1.1, 2.0);
    return c;
  }

  // —— 距离管理
  if (ad > st.keepMax) {
    if (f.aiDashCd <= 0 && Math.random() < st.dash * dt * 5) {
      c.dash = true; f.aiDashCd = rnd(0.8, 1.5); return c;
    }
    if (dir > 0) c.right = true; else c.left = true;
    if (ad > 300 && f.shotCd <= 0 && Math.random() < st.ranged * dt * 4) {
      c.ranged = true; f.shotCd = rnd(1.1, 1.9); return c;
    }
    return c;
  }
  if (ad < st.keepMin && f.aiMoveCd <= 0) {
    f.aiMoveCd = rnd(0.3, 0.55);
    if (Math.random() < st.retreat) {
      if (dir > 0) c.left = true; else c.right = true;
      return c;
    }
  }

  // —— 格挡反击：挡下你的招就立刻还手
  if (f.aiCounter && ad <= 230) {
    f.aiCounter = false;
    c.heavy = true;                       // 挡下就还一记重的
    f.aiCd = rnd(0.7, 1.0) * st.cdMul;
    return c;
  }

  // —— 出手（够得着才出，远处空挥就是站着不动）
  if (f.aiCd <= 0 && ad <= 215) {
    var r = Math.random();
    if (f.qi >= PHYS.SPECIAL_QI && r < (f.multiplayer ? 0.24 : 0.14)) { c.special = true; f.aiCd = rnd(1.1, 1.6); return c; }
    if (st.heavy && r < st.heavy) {
      c.heavy = true; f.aiCd = rnd(0.70, 1.05) * st.cdMul;
      if (f.vi && Math.random() < (st.combo || 0.5)) f.vi.tap('light', 0.46);
      return c;
    }
    if (r < 0.14 + st.aggro * 0.54 + (f.multiplayer ? 0.12 : 0)) {
      if (st.role === 'ranged') { if (dir > 0) c.left = true; else c.right = true; f.aiCd = 0.3; return c; }
      c.light = true; f.aiCd = rnd(0.35, 0.65) * st.cdMul;
      // VirtualInput 连段：把后两爪排进缓冲，真连上而不是打一下看戏
      if (f.vi && Math.random() < 0.55) {
        f.vi.tap('light', 0.30);
        f.vi.tap('light', 0.62);
      }
      return c;
    }
    if (r < 0.72) { c.up = true; f.aiCd = rnd(0.70, 1.05) * st.cdMul; return c; }
    if (r < 0.88) { c.heavy = true; f.aiCd = rnd(1.0, 1.6) * st.cdMul; return c; }
    if (dir > 0) c.right = true; else c.left = true;
    f.aiCd = rnd(0.25, 0.4);
    return c;
  }

  return c;
}
