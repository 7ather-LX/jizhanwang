/* 基战王 · 美术设定集（画廊）
   图片在 assets/gallery/，按需懒加载；数据由 manifest.json 生成。 */
'use strict';

var Gallery = {
  ITEMS: [
    { f: 'hand_01.jpg', g: '手稿' },
    { f: 'hand_02.jpg', g: '手稿' },
    { f: 'hand_03.jpg', g: '手稿' },
    { f: 'hand_04.jpg', g: '手稿' },
    { f: 'hand_05.jpg', g: '手稿' },
    { f: 'hand_06.jpg', g: '手稿' },
    { f: 'hand_07.jpg', g: '手稿' },
    { f: 'hand_08.jpg', g: '手稿' },
    { f: 'hand_17.jpg', g: '手稿' },
    { f: 'hand_18.jpg', g: '手稿' },
    { f: 'hand_19.jpg', g: '手稿' },
    { f: 'hand_09.jpg', g: '参考' },
    { f: 'hand_10.jpg', g: '参考' },
    { f: 'hand_11.jpg', g: '参考' },
    { f: 'hand_12.jpg', g: '参考' },
    { f: 'hand_13.jpg', g: '参考' },
    { f: 'hand_14.jpg', g: '参考' },
    { f: 'hand_15.jpg', g: '参考' },
    { f: 'hand_16.jpg', g: '参考' },
    { f: 'portrait_jimi.png', g: '游戏内作品' },
    { f: 'portrait_maodie.png', g: '游戏内作品' },
    { f: 'portrait_dingdongji.png', g: '游戏内作品' },
    { f: 'portrait_nilao.png', g: '游戏内作品' },
    { f: 'portrait_dagoujiao.png', g: '游戏内作品' },
    { f: 'portrait_dayun.png', g: '游戏内作品' },
    { f: 'portrait_wailong.png', g: '游戏内作品' },
    { f: 'portrait_yuren.png', g: '游戏内作品' },
    { f: 'portrait_gushen.png', g: '游戏内作品' },
    { f: 'portrait_flisa.png', g: '游戏内作品' },
    { f: 'portrait_jiangjieshi.png', g: '游戏内作品' },
    { f: 'action_jimi_idle.png', g: '游戏内作品' },
    { f: 'action_jimi_atk.png', g: '游戏内作品' },
    { f: 'action_maodie_idle.png', g: '游戏内作品' },
    { f: 'action_maodie_atk.png', g: '游戏内作品' },
    { f: 'action_dingdongji_idle.png', g: '游戏内作品' },
    { f: 'action_dingdongji_atk.png', g: '游戏内作品' },
    { f: 'action_nilao_idle.png', g: '游戏内作品' },
    { f: 'action_nilao_atk.png', g: '游戏内作品' },
    { f: 'action_dagoujiao_idle.png', g: '游戏内作品' },
    { f: 'action_dagoujiao_atk.png', g: '游戏内作品' },
    { f: 'action_dayun_idle.png', g: '游戏内作品' },
    { f: 'action_wailong_idle.png', g: '游戏内作品' },
    { f: 'action_wailong_atk.png', g: '游戏内作品' },
    { f: 'action_yuren_idle.png', g: '游戏内作品' },
    { f: 'action_yuren_atk.png', g: '游戏内作品' },
    { f: 'action_gushen_idle.png', g: '游戏内作品' },
    { f: 'action_gushen_atk.png', g: '游戏内作品' },
    { f: 'action_flisa_idle.png', g: '游戏内作品' },
    { f: 'action_flisa_atk.png', g: '游戏内作品' },
    { f: 'action_jiangjieshi_idle.png', g: '游戏内作品' },
    { f: 'action_jiangjieshi_atk.png', g: '游戏内作品' },
    { f: 'action_jimi_jump.png', g: '游戏内作品' },
    { f: 'action_jimi_hurt.png', g: '游戏内作品' },
    { f: 'action_jimi_block.png', g: '游戏内作品' },
    { f: 'scene_title_bg.jpg', g: '游戏内作品' },
    { f: 'scene_title_bg2.jpg', g: '游戏内作品' },
    { f: 'scene_legend_worship.jpg', g: '游戏内作品' },
    { f: 'scene_scene_explode.jpg', g: '游戏内作品' },
    { f: 'scene_scene_hair.jpg', g: '游戏内作品' },
    { f: 'scene_scene_lick.jpg', g: '游戏内作品' },
    { f: 'scene_ending_explosion.jpg', g: '游戏内作品' },
    { f: 'scene_end_cat_flat.jpg', g: '游戏内作品' },
    { f: 'scene_end_truck_flat.jpg', g: '游戏内作品' },
    { f: 'scene_staff.jpg', g: '游戏内作品' },
    { f: 'design_maodie.jpg', g: '游戏内作品' },
    { f: 'design_dingdongji.jpg', g: '游戏内作品' },
    { f: 'design_nilao.jpg', g: '游戏内作品' },
    { f: 'design_dagoujiao.jpg', g: '游戏内作品' },
    { f: 'big_Epic_2D_game_ending_illust.jpg', g: '游戏内作品' },
    { f: 'big_Full_body_original_game_bo.jpg', g: '游戏内作品' },
    { f: 'big_Use_image1_as_the_exact_ch.jpg', g: '游戏内作品' },
    { f: 'big_Wide_cinematic_16_9_final_.jpg', g: '游戏内作品' },
    { f: 'big_jiangjieshi_ai_full.jpg', g: '游戏内作品' },
    { f: 'ai_01.jpg', g: '游戏内作品' },
    { f: 'ai_02.jpg', g: '游戏内作品' },
    { f: 'ai_03.jpg', g: '游戏内作品' },
    { f: 'ai_04.jpg', g: '游戏内作品' },
    { f: 'ai_05.jpg', g: '游戏内作品' },
    { f: 'ai_06.jpg', g: '游戏内作品' },
    { f: 'ai_07.jpg', g: '游戏内作品' },
    { f: 'ai_08.jpg', g: '游戏内作品' },
    { f: 'ai_09.jpg', g: '游戏内作品' },
    { f: 'ai_10.jpg', g: '游戏内作品' },
    { f: 'ai_11.jpg', g: '游戏内作品' },
    { f: 'ai_12.jpg', g: '游戏内作品' },
    { f: 'ai_13.jpg', g: '游戏内作品' },
    { f: 'ai_14.jpg', g: '游戏内作品' },
    { f: 'ai_15.jpg', g: '游戏内作品' },
    { f: 'ai_16.jpg', g: '游戏内作品' },
    { f: 'ai_17.jpg', g: '游戏内作品' },
    { f: 'ai_18.jpg', g: '游戏内作品' },
    { f: 'ai_19.jpg', g: '游戏内作品' },
    { f: 'ai_20.jpg', g: '游戏内作品' },
    { f: 'ai_21.jpg', g: '游戏内作品' },
    { f: 'ai_22.jpg', g: '游戏内作品' },
    { f: 'ai_23.jpg', g: '游戏内作品' },
    { f: 'ai_24.jpg', g: '游戏内作品' },
    { f: 'ai_25.jpg', g: '游戏内作品' },
    { f: 'ai_26.jpg', g: '游戏内作品' },
    { f: 'ai_27.jpg', g: '游戏内作品' },
    { f: 'ai_28.jpg', g: '游戏内作品' },
    { f: 'ai_29.jpg', g: '游戏内作品' },
    { f: 'ai_30.jpg', g: '游戏内作品' },
    { f: 'ai_31.jpg', g: '游戏内作品' }
  ],
  GROUPS: ['手稿', '参考', '游戏内作品'],
  imgs: {},
  cache: {},
  cursor: 0,
  view: 'grid',
  viewT: 0,
  gridT: 0,
  COLS: 4,
  ROWS: 3,
  open: function () {
    this.view = 'grid';
    this.viewT = 0;
    this.cursor = Math.max(0, Math.min(this.cursor, this.ITEMS.length - 1));
    for (var i = 0; i < 12; i++) this.ensure(this.cursor + i - (this.cursor % this.COLS));
  },
  ensure: function (i) {
    if (i < 0 || i >= this.ITEMS.length) return;
    var it = this.ITEMS[i];
    if (this.imgs[it.f]) return;
    this.imgs[it.f] = 'loading';
    if (typeof Image === 'undefined') { this.imgs[it.f] = null; return; }
    var self = this, img = new Image();
    img.onload = function () { self.imgs[it.f] = img; };
    img.onerror = function () { self.imgs[it.f] = null; };
    img.src = 'assets/gallery/' + it.f;
  },
  groupRange: function () {
    var g0 = this.ITEMS[this.cursor].g, start = -1, end = -1;
    for (var i = 0; i < this.ITEMS.length; i++) {
      if (this.ITEMS[i].g !== g0) continue;
      if (start < 0) start = i;
      end = i + 1;
    }
    return { start: start, end: end, g: g0 };
  },
  pageStart: function () {
    var r = this.groupRange();
    var perPage = this.COLS * this.ROWS;
    return r.start + Math.floor((this.cursor - r.start) / perPage) * perPage;
  },
  pageCount: function () {
    var r = this.groupRange();
    return Math.max(1, Math.ceil((r.end - r.start) / (this.COLS * this.ROWS)));
  },
  page: function () {
    var r = this.groupRange();
    return Math.floor((this.cursor - r.start) / (this.COLS * this.ROWS));
  },
  preloadPage: function () {
    var st = this.pageStart();
    for (var i = 0; i < this.COLS * this.ROWS; i++) this.ensure(st + i);
  },
  update: function (dt) {
    this.gridT += dt;
    if (this.view === 'big') {
      this.viewT += dt;
      if (G.hit('KeyJ') || G.hit('Enter') || G.hit('Escape') || G.hit('Numpad1')) {
        this.view = 'grid'; SFX.ui(); return;
      }
      if (G.hit('KeyA') || G.hit('ArrowLeft')) { this.move(-1); }
      if (G.hit('KeyD') || G.hit('ArrowRight')) { this.move(1); }
      return;
    }
    var before = this.cursor;
    if (G.hit('KeyA') || G.hit('ArrowLeft')) this.move(-1);
    if (G.hit('KeyD') || G.hit('ArrowRight')) this.move(1);
    if (G.hit('KeyW') || G.hit('ArrowUp')) this.move(-this.COLS);
    if (G.hit('KeyS') || G.hit('ArrowDown')) this.move(this.COLS);
    if (before !== this.cursor) { SFX.ui(); this.preloadPage(); }
    if (G.hit('KeyJ') || G.hit('Enter') || G.hit('Numpad1')) {
      this.view = 'big'; this.viewT = 0; this.ensure(this.cursor); SFX.select ? SFX.select() : SFX.ui();
      return;
    }
    if (G.hit('Escape')) { Game.exitGallery(); }
  },
  move: function (d) {
    var n = this.cursor + d;
    if (n < 0 || n >= this.ITEMS.length) return;
    this.cursor = n;
    this.ensure(n);
    this.ensure(this.pageStart());
  },
  draw: function (g) {
    var bg = g.createLinearGradient(0, 0, 0, G.H);
    bg.addColorStop(0, '#0b0910');
    bg.addColorStop(0.55, '#171226');
    bg.addColorStop(1, '#08070c');
    g.fillStyle = bg; g.fillRect(0, 0, G.W, G.H);

    if (this.view === 'big') { this.drawBig(g); return; }

    var cur = this.ITEMS[this.cursor] || this.ITEMS[0];
    UI.txtOut(g, '美术设定集', 34, 50, 26, '#ffe9c6', 'rgba(18,8,14,.9)', 5, 'left');
    var gi = 0, gt = 0;
    for (var j = 0; j < this.ITEMS.length; j++) {
      if (this.ITEMS[j].g !== cur.g) continue;
      gt++;
      if (j <= this.cursor) gi = gt;
    }
    UI.txt(g, cur.g + '　' + gi + ' / ' + gt, 36, 76, 13, 'rgba(226,205,178,.85)', 'left');

    this.preloadPage();
    var gr = this.groupRange();
    var start = this.pageStart();
    var cw = 204, ch = 104, gapX = 24, gapY = 30;
    var totalW = this.COLS * cw + (this.COLS - 1) * gapX;
    var ox = (G.W - totalW) / 2;
    var oy = 92;
    for (var i = 0; i < this.COLS * this.ROWS; i++) {
      var idx = start + i;
      if (idx >= gr.end) break;
      var col = i % this.COLS, row = Math.floor(i / this.COLS);
      var x = ox + col * (cw + gapX), y = oy + row * (ch + gapY);
      var it = this.ITEMS[idx];
      var on = (idx === this.cursor);
      var k = on ? 1 : 0;
      g.save();
      UI.panel(g, x - 2, y - 2, cw + 4, ch + 4, 8, on ? 'rgba(240,161,58,.18)' : 'rgba(255,255,255,.04)',
               on ? '#f0a13a' : 'rgba(255,255,255,.10)', on ? 2.5 : 1);
      var img = this.imgs[it.f];
      if (img && img !== 'loading') {
        var s = Math.min(cw / img.width, ch / img.height);
        var dw = img.width * s, dh = img.height * s;
        g.drawImage(img, x + (cw - dw) / 2, y + (ch - dh) / 2, dw, dh);
      } else {
        UI.txt(g, '加载中…', x + cw / 2, y + ch / 2, 13, 'rgba(200,190,210,.5)', 'center');
      }
      g.restore();
    }

    UI.txt(g, '第 ' + (this.page() + 1) + ' / ' + this.pageCount() + ' 页', G.W / 2, G.H - 46, 13, 'rgba(210,196,224,.75)', 'center');
    UI.txt(g, 'WASD 选择　J 查看大图　ESC 退出', G.W / 2, G.H - 24, 14, 'rgba(255,226,170,.9)', 'center');
  },
  drawBig: function (g) {
    var it = this.ITEMS[this.cursor];
    var k = Math.min(1, this.viewT / 0.22);
    var img = this.imgs[it.f];
    g.save();
    g.globalAlpha = 0.55;
    g.fillStyle = '#05040a';
    g.fillRect(0, 0, G.W, G.H);
    g.restore();
    if (img && img !== 'loading') {
      var maxW = G.W - 120, maxH = G.H - 130;
      var s = Math.min(maxW / img.width, maxH / img.height, 1.6);
      var dw = img.width * s * (0.94 + 0.06 * k), dh = img.height * s * (0.94 + 0.06 * k);
      g.save();
      g.globalAlpha = k;
      g.drawImage(img, (G.W - dw) / 2, 64 + (maxH - dh) / 2, dw, dh);
      g.restore();
    } else {
      UI.txt(g, '加载中…', G.W / 2, G.H / 2, 20, 'rgba(220,210,230,.7)', 'center');
    }
    UI.txtOut(g, it.g, 34, 42, 20, '#ffe9c6', 'rgba(10,6,12,.9)', 5, 'left');
    UI.txt(g, '美术设定集', 36, G.H - 44, 12, 'rgba(210,196,224,.75)', 'left');
    UI.txt(g, 'A / D 切换　J 返回列表　(' + (this.cursor + 1) + '/' + this.ITEMS.length + ')',
           G.W - 34, G.H - 44, 13, 'rgba(255,226,170,.85)', 'right');
  }
};
