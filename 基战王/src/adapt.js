/* 基战王 · Boss「越打越聪明」
   在线观察玩家行为模式（乱按/爱跳/龟缩风筝/抓后摇），每隔几秒
   在安全范围内微调 Boss 的 AI 风格参数。不改招式数值，只改「脑子」。
   思路参考 FTGAI 竞赛的对手建模（轻量版，纯启发式，无依赖）。
   仅在 stage.adaptive = true 的关卡生效，不影响难度基线关卡。 */
'use strict';

var Adapt = {
  d: null,

  reset: function () {
    this.d = {
      t: 0, tuneT: 3.2, win: 0,
      atk: 0, jump: 0, dash: 0, block: 0, ranged: 0,
      punish: 0, closeT: 0, farT: 0, atkEndT: -9,
      mul: { block: 1, read: 1, jump: 1, dash: 1, aggro: 1, retreat: 1, cd: 1 }
    };
  },

  active: function (f) {
    return !!(f && typeof Game !== 'undefined' && Game && Game.player && f !== Game.player &&
      Game.stage && Game.stage.adaptive);
  },

  /* 每帧观察玩家（opp = 玩家） */
  observe: function (boss, opp, dt) {
    if (!this.d) this.reset();
    var d = this.d;
    d.t += dt;
    d.win += dt;

    // 玩家行为计数（按状态转移算一次）
    var s = opp.state;
    if (s !== d._lastState) {
      if (s === 'attack' || s === 'up' || s === 'heavy' || s === 'smash' ||
          s === 'air' || s === 'airdive' || s === 'special') d.atk++;
      else if (s === 'jump') d.jump++;
      else if (s === 'dash' || s === 'airdash') d.dash++;
      else if (s === 'block') d.block++;
      else if (s === 'ranged') d.ranged++;
    }
    d._lastState = s;

    // 距离习惯
    var ad = Math.abs(opp.x - boss.x);
    if (ad < 190) d.closeT += dt; else d.farT += dt;

    // Boss 收招后 0.6 秒内被打 = 玩家会抓后摇
    if (boss.state === 'attack' || boss.state === 'up' || boss.state === 'heavy' ||
        boss.state === 'smash' || boss.state === 'special' || boss.state === 'grab') {
      d.atkEndT = d.t;
    } else if (boss.state === 'hurt' && d.t - d.atkEndT < 0.6) {
      d.punish++;
      d.atkEndT = -9;
    }

    // 每 ~3.2 秒调一次参数
    if (d.t >= d.tuneT) {
      d.tuneT = d.t + 3.2;
      this._retune(boss, opp);
    }
  },

  _retune: function (boss, opp) {
    var d = this.d, m = d.mul;
    var w = Math.max(1, d.win);
    var atkR = d.atk / w * 6;        // 每 6 秒出招次数
    var jumpR = d.jump / w * 6;
    var farR = d.farT / Math.max(0.01, d.farT + d.closeT);
    var punR = d.punish / w * 6;

    // 乱按型 → 更爱格挡、读招
    if (atkR > 4.2) { m.block += 0.10; m.read += 0.10; m.cd -= 0.03; }
    else if (atkR < 1.6) { m.block -= 0.05; m.read -= 0.04; }

    // 爱跳 → 防空
    if (jumpR > 3.2) m.jump += 0.14;
    else m.jump -= 0.03;

    // 龟缩/风筝 → 贴身压制
    if (farR > 0.58 || d.ranged > 2) {
      m.dash += 0.13; m.aggro += 0.08; m.retreat -= 0.07;
    } else if (farR < 0.25) {
      m.retreat += 0.04;
    }

    // 会抓后摇 → 打得谨慎（多挡、收招后拉开）
    if (punR > 1.6) { m.block += 0.10; m.retreat += 0.06; m.cd += 0.05; }

    // 玩家残血 → 放点水；Boss 残血 → 收紧
    if (opp.maxhp && opp.hp / opp.maxhp < 0.28) {
      m.aggro -= 0.09; m.block -= 0.06; m.read -= 0.05;
    }
    if (boss.maxhp && boss.hp / boss.maxhp < 0.3) {
      m.aggro += 0.10; m.read += 0.08;
    }

    // 钳制：不让学到失控（0.55x ~ 1.7x）
    for (var k in m) {
      if (m.hasOwnProperty(k)) m[k] = clamp(m[k], 0.55, 1.7);
    }

    // 清窗口
    d.atk = 0; d.jump = 0; d.dash = 0; d.block = 0; d.ranged = 0;
    d.punish = 0; d.closeT = 0; d.farT = 0; d.win = 0;
  },

  /* 每次决策取调参后的风格（不改 AI_STYLES 原对象） */
  tune: function (f, st) {
    if (!this.d) this.reset();
    var m = this.d.mul;
    var t = f._tuned || (f._tuned = {});
    t.skill = st.skill;
    t.role = st.role;
    t.keepMin = st.keepMin;
    t.keepMax = st.keepMax;
    t.aggro = clamp(st.aggro * m.aggro, 0.05, 1);
    t.block = clamp(st.block * m.block, 0, 0.95);
    t.jump = clamp(st.jump * m.jump, 0, 1);
    t.dash = clamp(st.dash * m.dash, 0, 1);
    t.ranged = st.ranged;
    t.retreat = clamp(st.retreat * m.retreat, 0, 1);
    t.cdMul = clamp(st.cdMul * m.cd, 0.5, 2.2);
    t.read = clamp(st.read * m.read, 0, 0.95);
    t.move = st.move;
    return t;
  }
};
