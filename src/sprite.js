/* 基战王 · 角色贴图渲染
   AI 出图当素材，代码负责动作：待机/攻击两套姿态切换 + 残影 + 挤压拉伸。
   没有素材的角色自动回落到 Art/CatRig 的程序化绘制。 */
'use strict';

var Sprites = {
  SPRITE_H: 168,
  // 个别角色固定显示高度（不依赖外部参数）
  SIZES: { dayun: 330, gushen: 205, wailong: 196, flisa: 188 },
  SHADOW: { dayun: 2.3, wailong: 1.55, gushen: 1.35 },   // 影子宽度倍数（车特别宽）
  YOFF: {},
  imgs: {},

  /* 多帧循环：没有登记的角色就用单张待机图 */
  FRAMES: {
    jimi: {
      walk: ['jimi_walk_a', 'jimi_walk_b'], fps: 4.5,
      alt: { jump: 'jimi_jump', fall: 'jimi_jump',
             hurt: 'jimi_hurt', down: 'jimi_hurt', block: 'jimi_block' }
    },
    jiniang: {
      alt: { jump: 'jiniang_idle', fall: 'jiniang_idle',
             hurt: 'jiniang_idle', down: 'jiniang_idle', block: 'jiniang_idle' }
    },
    maodie_chan: {
      alt: { jump: 'maodie_chan_idle', fall: 'maodie_chan_idle',
             hurt: 'maodie_chan_idle', down: 'maodie_chan_idle', block: 'maodie_chan_idle' }
    }
  },
  WALK_FPS: 4.5,
  // 按角色体型给行走帧略微不同的步频（大个子步子慢）
  STEP_FPS: { dayun: 1.6, dagoujiao: 2.6, nilao: 2.4 },

  MANIFEST: {
    // 战斗用（每个角色可有两张：待机 / 攻击）
    jimi: 'assets/jimi_idle.png',
    maodie: 'assets/maodie_idle.png',
    dingdongji: 'assets/dingdongji_idle.png',
    nilao: 'assets/nilao_idle.png',
    dagoujiao: 'assets/dagoujiao_idle.png',
    dayun: 'assets/dayun_idle.png',
    wailong: 'assets/wailong_idle.png',
    yuren: 'assets/yuren_idle.png',
    gushen: 'assets/gushen_idle.png',
    flisa: 'assets/flisa_idle.png',
    jiangjieshi: 'assets/jiangjieshi_idle.png',
    // 攻击姿态
    jimi_atk: 'assets/jimi_atk.png',
    maodie_atk: 'assets/maodie_atk.png',
    dingdongji_atk: 'assets/dingdongji_atk.png',
    nilao_atk: 'assets/nilao_atk.png',
    dagoujiao_atk: 'assets/dagoujiao_atk.png',
    wailong_atk: 'assets/wailong_atk.png',
    yuren_atk: 'assets/yuren_atk.png',
    gushen_atk: 'assets/gushen_atk.png',
    flisa_atk: 'assets/flisa_atk.png',
    jiangjieshi_atk: 'assets/jiangjieshi_atk.png',
    // 行走循环（两个相位交替）
    jimi_walk_a: 'assets/jimi_walk_a.png',
    jimi_walk_b: 'assets/jimi_walk_b.png',
    // 状态专用帧
    jimi_jump: 'assets/jimi_jump.png',
    jimi_hurt: 'assets/jimi_hurt.png',
    jimi_block: 'assets/jimi_block.png',
    // 剧情立绘
    jimi_p: 'assets/jimi_portrait.png',
    maodie_p: 'assets/maodie_portrait.png',
    dingdongji_p: 'assets/dingdongji_portrait.png',
    nilao_p: 'assets/nilao_portrait.png',
    dagoujiao_p: 'assets/dagoujiao_portrait.png',
    dayun_p: 'assets/dayun_portrait.png',
    wailong_p: 'assets/wailong_portrait.png',
    yuren_p: 'assets/yuren_portrait.png',
    gushen_p: 'assets/gushen_portrait.png',
    flisa_p: 'assets/flisa_portrait.png',
    jiangjieshi_p: 'assets/jiangjieshi_portrait.png',
    ending_explosion: 'assets/ending_explosion.png',
    legend_worship: 'assets/legend_worship.png',
    // 结局插画
    end_cat: 'assets/end_cat_flat.png',
    end_truck: 'assets/end_truck_flat.png',
    // 弗利撒篇图演出
    scene_explode: 'assets/scene_explode.png',
    scene_lick: 'assets/scene_lick.png',
    scene_hair: 'assets/scene_hair.png',
    title_bg: 'assets/title_bg.jpg',
    title_bg2: 'assets/title_bg2.jpg',
    // 解锁皮肤
    jiniang: 'assets/skins/jiniang_idle.png',
    jiniang_atk: 'assets/skins/jiniang_attack.png',
    jiniang_p: 'assets/skins/jiniang_portrait.png',
    maodie_chan: 'assets/skins/maodie_girl_idle.png',
    maodie_chan_atk: 'assets/skins/maodie_girl_attack.png',
    maodie_chan_jump: 'assets/skins/maodie_girl_jump.png',
    maodie_chan_p: 'assets/skins/maodie_girl_portrait.png',
    // 大乱斗·云上飞机平台
    smash_bomber: 'assets/smash_bomber.png',
    smash_fighter: 'assets/smash_fighter.png',
    // 结尾的工作人员
    staff: 'assets/staff.png',
    // 被各关敌人打败的专属图
    def_maodie: 'assets/def_maodie.jpg',
    def_dingdongji: 'assets/def_dingdongji.jpg',
    def_nilao: 'assets/def_nilao.jpg',
    def_dagoujiao: 'assets/def_dagoujiao.jpg'
  },

  PORTRAIT_H: 520,

  /* 结局插画：铺满画面 */
  drawFull: function (g, key, alpha) {
    var img = this.imgs[key];
    if (!img) return false;
    var s = Math.max(G.W / img.width, G.H / img.height);
    var dw = img.width * s, dh = img.height * s;
    g.save();
    g.globalAlpha = alpha == null ? 1 : alpha;
    g.drawImage(img, (G.W - dw) / 2, (G.H - dh) / 2, dw, dh);
    g.restore();
    return true;
  },

  load: function () {
    if (typeof Image === 'undefined') return;   // 无头环境跳过
    var self = this;
    for (var k in this.MANIFEST) {
      if (!this.MANIFEST.hasOwnProperty(k)) continue;
      (function (key) {
        var img = new Image();
        img.onload = function () { self.imgs[key] = img; };
        img.onerror = function () {};
        img.src = self.MANIFEST[key];
      })(k);
    }
  },

  get: function (key) { return this.imgs[key]; },

  drawPortrait: function (g, key, o) {
    var img = this.imgs[key];
    if (!img) return false;
    var s = (o.height || this.PORTRAIT_H) / img.height;
    var dw = img.width * s, dh = img.height * s;
    g.save();
    g.globalAlpha = (o.alpha == null ? 1 : o.alpha);
    g.translate(o.x, o.y);
    if (o.flip) g.scale(-1, 1);
    g.drawImage(img, -dw / 2, -dh, dw, dh);
    g.restore();
    return true;
  },

  // 皮肤素材画的是"面向左"，与本体素材相反，绘制时补一次镜像
  FLIPFIX: { jiniang: -1, maodie_chan: -1 },

  draw: function (g, key, o) {
    var idle = this.imgs[key];
    if (!idle) return false;
    var dirK = this.FLIPFIX[key] || 1;
    o = Object.assign({}, o, { dir: o.dir * dirK });
    var atk = this.imgs[key + '_atk'];

    var t = o.t || 0;
    var st = o.state || 'idle';
    var ph = o.phase || 0;
    var isAtk = (st === 'attack' || st === 'up' || st === 'heavy' || st === 'special' ||
                 st === 'smash' || st === 'air' || st === 'airdive' ||
                 st === 'nova' || st === 'grab' || st === 'longarm');
    var img = (isAtk && atk) ? atk : idle;
    var walkIdx = -1;

    // 状态专用帧（跳/落/受击/格挡），出招仍走 _atk
    var altMap = this.FRAMES[key] && this.FRAMES[key].alt;
    if (!isAtk && altMap && altMap[st] && this.imgs[altMap[st]]) img = this.imgs[altMap[st]];

    // 行走：在多张迈步图之间交替，缺图时退回待机图
    if (st === 'walk' || st === 'dash' || st === 'airdash') {
      var set = this.FRAMES[key] && this.FRAMES[key].walk;
      if (set) {
        var have = [];
        for (var fi = 0; fi < set.length; fi++) if (this.imgs[set[fi]]) have.push(this.imgs[set[fi]]);
        if (have.length > 1) {
          var f = this.STEP_FPS[key] || (this.FRAMES[key].fps || this.WALK_FPS);
          var wt = (o.stime == null ? t : o.stime);   // 从迈步第一帧起算，起步不会从半路开始
          walkIdx = Math.floor(wt * f) % have.length;
          img = have[walkIdx];
        } else if (have.length === 1) {
          img = have[0];
        }
      }
    }

    var bob = 0, rot = 0, leanX = 0, sqx = 1, sqy = 1, trail = 0;

    switch (st) {
      case 'idle':
        // 呼吸靠"压扁"，不靠整体上抬——上抬会变成悬空
        bob = 0;
        sqy = 1 + Math.sin(t * 2.4) * 0.014;
        break;
      case 'walk':
        var wph = t * 10;
        bob = 0;                                   // 脚必须钉在地上
        sqy = 1 - Math.abs(Math.sin(wph)) * 0.03;  // 落脚那一下压扁，重心自然起伏
        rot = Math.sin(wph) * 0.035;
        leanX = 3;
        break;
      case 'jump': {
        var kv = clamp((o.vy || 0) / 780, -1, 1);
        bob = 0; rot = -0.06 * kv;
        sqy = 1 + 0.10 * kv; sqx = 1 - 0.06 * kv;
        break;
      }
      case 'fall': {
        var kf = clamp(-(o.vy || 0) / 900, 0, 1);
        rot = 0.04 + 0.03 * kf;
        sqy = 1 + 0.06 * kf; sqx = 1 - 0.04 * kf;
        break;
      }
      case 'dash':
        leanX = 18; rot = 0.07; sqx = 1.10; sqy = 0.92; trail = 1;
        break;

      case 'airdash':
        leanX = 22; rot = 0.11; sqx = 1.12; sqy = 0.90; trail = 1;
        break;

      case 'fastfall':
        sqy = 1.16; sqx = 0.88; rot = 0.02; leanX = 0;
        break;

      case 'attack': {
        // 起手后撤 → 出手前扑 → 收招回落
        var a = ph;
        if (a < 0.28) {                      // 蓄
          var k1 = a / 0.28;
          leanX = -8 * k1;
          rot = 0.05 * k1;
          sqx = 1 - 0.06 * k1;
          sqy = 1 + 0.05 * k1;
        } else if (a < 0.62) {               // 发
          var k2 = (a - 0.28) / 0.34;
          leanX = -8 + 46 * easeOutQuad(k2);
          rot = 0.05 - 0.11 * k2;
          sqx = 0.94 + 0.16 * k2;
          sqy = 1.05 - 0.11 * k2;
          trail = k2;
        } else {                              // 收
          var k3 = (a - 0.62) / 0.38;
          leanX = 38 * (1 - k3);
          rot = -0.06 * (1 - k3);
          sqx = 1.10 - 0.10 * k3;
          sqy = 0.94 + 0.06 * k3;
          trail = 0.5 * (1 - k3);
        }
        break;
      }

      case 'up': {
        var u = Math.sin(Math.min(1, ph * 1.4) * Math.PI);
        leanX = 10 * u;
        rot = -0.13 * u;
        sqy = 1 + 0.07 * u;
        trail = u * 0.6;
        break;
      }

      case 'heavy': {
        var hh = Math.sin(Math.min(1, ph * 1.25) * Math.PI);
        leanX = 34 * hh;
        rot = 0.07 * hh;
        sqx = 1.12; sqy = 0.9;
        trail = hh;
        break;
      }
      case 'smash': {
        // 重击：高举狠砸，收招更沉
        var sm = Math.sin(Math.min(1, ph * 1.1) * Math.PI);
        leanX = 26 * sm;
        rot = -0.10 + 0.22 * sm;
        sqx = 1.06 + 0.10 * sm; sqy = 0.98 - 0.10 * sm;
        trail = sm * 0.8;
        break;
      }
      case 'air': {
        // 空爪：滞空轻快
        var aa = Math.sin(Math.min(1, ph * 1.5) * Math.PI);
        leanX = 14 * aa;
        rot = -0.08 + 0.14 * aa;
        sqx = 1.04; sqy = 0.98;
        trail = aa * 0.7;
        break;
      }
      case 'airdive': {
        // 俯冲：一头扎下去
        leanX = 22;
        rot = 0.38;
        sqx = 1.08; sqy = 0.94;
        trail = 1;
        break;
      }
      case 'special': {
        // 饿虎扑食：整只猫向前抻出去
        var sk = Math.sin(Math.min(1, ph * 1.35) * Math.PI);
        leanX = 22 + 34 * sk;
        rot = 0.05 + 0.13 * sk;
        sqx = 1.06 + 0.12 * sk; sqy = 1 - 0.14 * sk;
        trail = 1;
        break;
      }
      case 'ranged': {
        var rr = Math.sin(Math.min(1, ph * 2.2) * Math.PI);
        leanX = -8 * rr;
        rot = -0.04 * rr;
        break;
      }
      case 'block':
        sqx = 1.03; sqy = 0.97; rot = -0.02; leanX = -2;
        break;
      case 'hurt':
        // 大乱斗：被击飞就空中翻滚转圈飞出去；贴地/低速才是普通受击后仰
        if (G.smash && f.y > 4 && Math.abs(f.vx) + Math.abs(f.vy) > 260) {
          rot = (f.animT * f.dir * 9) % (Math.PI * 2);
          leanX = 0; sqx = 1.05; sqy = 0.95;
          trail = 1;
          break;
        }
        rot = -0.05; leanX = -5; sqx = 1.03; sqy = 0.97;
        break;
      case 'down':
        rot = -1.4; leanX = -14;
        break;
      case 'win':
        bob = Math.abs(Math.sin(t * 3.4)) * 5;   // 往上跳，不是往下沉
        rot = Math.sin(t * 3.4) * 0.05;
        break;
    }

    var baseH = o.height || this.SIZES[key] || this.SPRITE_H;
    var s = (o.scale || 1) * baseH / img.height;
    var sx = (o.squashX || 1) * sqx;
    var sy = (o.squashY || 1) * sqy;

    function blit(px, py, r, al, sx2, sy2) {
      g.save();
      g.globalAlpha = al;
      g.translate(px, py);
      g.scale(o.dir * s * sx2, s * sy2);
      if (r) g.rotate(r);
      g.drawImage(img, -img.width / 2, -img.height, img.width, img.height);
      g.restore();
    }

    // 残影：出手瞬间往后拖两层
    if (trail > 0.05) {
      var ga = (o.alpha == null ? 1 : o.alpha);
      for (var i = 2; i >= 1; i--) {
        blit(o.x - o.dir * i * 13 * trail, o.y - bob,
             rot * 0.7, ga * (0.10 + 0.07 * (3 - i)) * trail,
             sx * 1.02, sy * 0.99);
      }
    }

    blit(o.x + leanX * o.dir, o.y - bob + (this.YOFF[key] || 0), rot, (o.alpha == null ? 1 : o.alpha), sx, sy);

    // 命中闪白
    if (o.flash > 0) {
      g.save();
      g.globalCompositeOperation = 'lighter';
      g.globalAlpha = Math.min(0.5, o.flash * 4.5);
      g.translate(o.x + leanX * o.dir, o.y - bob);
      g.scale(o.dir * s * sx, s * sy);
      if (rot) g.rotate(rot);
      g.drawImage(img, -img.width / 2, -img.height, img.width, img.height);
      g.restore();
    }
    return true;
  }
};

function easeOutQuad(t) { return 1 - (1 - t) * (1 - t); }
