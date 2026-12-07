/* 基战王 · 联机对战（pixel-fighter-2d 方向：Node.js + WebSocket 中继）
   主机权威：主机跑完整模拟，30Hz 广播紧凑状态；
   客机只发输入（VirtualInput 动作事件 + 持续键）+ 插值渲染快照。
   启动方式：
     服务器：node netplay/server.js
     主机：  决斗场菜单选「联机对战」（或 index.html?net=host）
     客机：  index.html?net=guest&room=房间码&ip=主机IP
*/
'use strict';

var Netplay = {
  ws: null,
  role: null,          // 'host' | 'guest'
  room: null,
  url: 'ws://localhost:8765',
  connected: false,
  guestJoined: false,
  started: false,
  quitReq: false,
  remoteVi: null,      // host：客机动作队列
  remoteHolds: null,   // host：客机持续键 {act: 过期秒}
  lastIn: null,        // host：最近一帧输入消息
  snap: null,          // guest：最新快照
  snapPrev: null,      // guest：上一快照（插值用）
  sendT: 0,
  stateT: 0,

  makeRoom: function () {
    var s = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    var r = '';
    for (var i = 0; i < 4; i++) r += s.charAt(Math.floor(Math.random() * s.length));
    return r;
  },

  host: function (room) {
    this.role = 'host';
    this.room = room || this.makeRoom();
    this.remoteVi = new VirtualInput();
    this.remoteHolds = {};
    this._connect();
  },

  guest: function (room, url) {
    this.role = 'guest';
    this.room = room || 'KITT';
    if (url) this.url = url;
    this._connect();
  },

  _connect: function () {
    try {
      this.ws = new WebSocket(this.url);
    } catch (e) { this.ws = null; return; }
    var self = this;
    this.ws.onopen = function () {
      self.connected = true;
      self._send({ t: 'join', room: self.room, role: self.role });
    };
    this.ws.onclose = function () { self.connected = false; };
    this.ws.onerror = function () { self.connected = false; };
    this.ws.onmessage = function (ev) {
      var m;
      try { m = JSON.parse(ev.data); } catch (e) { return; }
      self._onMsg(m);
    };
  },

  _send: function (o) {
    if (this.ws && this.ws.readyState === 1) {
      try { this.ws.send(JSON.stringify(o)); } catch (e) {}
    }
  },

  _onMsg: function (m) {
    if (m.t === 'peer') {
      if (this.role === 'host' && m.joined) this.guestJoined = true;
    } else if (m.t === 'in') {
      // host：灌进 VirtualInput
      if (this.role === 'host' && this.remoteVi) {
        var taps = m.taps || [];
        for (var i = 0; i < taps.length; i++) this.remoteVi.tap(taps[i], 0);
        this.lastIn = m;
      }
    } else if (m.t === 'st') {
      if (this.role === 'guest') {
        this.snapPrev = this.snap;
        this.snap = m;
      }
    } else if (m.t === 'start') {
      this.started = true;
    } else if (m.t === 'quit') {
      this.quitReq = true;
    }
  },

  /* host：把客机输入合成 ctrl（动作队列 + 持续键） */
  remoteCtrl: function (dt) {
    var c = this.remoteVi ? this.remoteVi.sample(dt) : {};
    var h = (this.lastIn && this.lastIn.holds) || {};
    if (h.left) c.left = true;
    if (h.right) c.right = true;
    if (h.block) c.block = true;
    if (h.up) c.up = true;
    return c;
  },

  sendStart: function () { this._send({ t: 'start' }); },

  /* host：30Hz 广播状态快照 */
  sendState: function (Game) {
    this.stateT -= (G.dt || 0.016);
    if (this.stateT > 0) return;
    this.stateT = 1 / 30;
    var p = Game.player, e = Game.enemy;
    if (!p || !e) return;
    function fp(f) {
      return {
        x: Math.round(f.x), y: Math.round(f.y), dir: f.dir, state: f.state,
        st: +f.st.toFixed(2), hp: Math.round(f.hp), maxhp: f.maxhp,
        qi: Math.round(f.qi || 0), percent: Math.round(f.percent || 0),
        alive: f.alive, flash: +f.flash.toFixed(2), name: f.name
      };
    }
    var shots = [];
    for (var i = 0; i < Shots.list.length && i < 8; i++) {
      var s = Shots.list[i];
      shots.push({ x: Math.round(s.x), y: Math.round(s.y), dir: s.dir, col: s.col, r: s.r });
    }
    this._send({
      t: 'st', phase: Game.phase, wins: Game.wins,
      p: fp(p), e: fp(e), shots: shots
    });
  },

  /* guest：30Hz 上行本地输入（一次性动作 + 持续键） */
  guestSendInput: function () {
    this.sendT -= (G.dt || 0.016);
    if (this.sendT > 0) return;
    this.sendT = 1 / 30;
    var taps = [];
    if (G.hit('KeyJ')) taps.push('light');
    if (G.hit('KeyK')) taps.push('jump');
    if (G.hit('KeyL')) taps.push('dash');
    if (G.hit('KeyU')) taps.push('ranged');
    if (G.hit('KeyI')) taps.push('special');
    if (G.hit('KeyW')) taps.push('up');
    if (G.hit('KeyA')) taps.push('leftHit');
    if (G.hit('KeyD')) taps.push('rightHit');
    this._send({
      t: 'in', taps: taps,
      holds: {
        left: G.down('KeyA') ? 1 : 0,
        right: G.down('KeyD') ? 1 : 0,
        block: G.down('KeyS') ? 1 : 0,
        up: G.down('KeyW') ? 1 : 0
      }
    });
  },

  /* guest：把快照写进实体（位置做 1 帧插值） */
  applyState: function (Game) {
    var s = this.snap;
    if (!s) return;
    Game.phase = s.phase;
    Game.wins = s.wins || [0, 0];
    var prev = this.snapPrev;
    function ap(f, o, po) {
      if (!f || !o) return;
      var k = po ? 0.5 : 1;
      f.x = po ? (po.x + (o.x - po.x) * k) : o.x;
      f.y = po ? (po.y + (o.y - po.y) * k) : o.y;
      f.dir = o.dir; f.state = o.state; f.st = o.st;
      f.hp = o.hp; f.maxhp = o.maxhp; f.qi = o.qi;
      f.percent = o.percent; f.alive = o.alive; f.flash = o.flash;
      f.name = o.name;
    }
    ap(Game.player, s.p, prev && prev.p);
    ap(Game.enemy, s.e, prev && prev.e);
    Shots.list.length = 0;
    for (var i = 0; i < (s.shots || []).length; i++) {
      Shots.list.push({
        x: s.shots[i].x, y: s.shots[i].y, vx: 0, dir: s.shots[i].dir,
        col: s.shots[i].col, col2: s.shots[i].col, r: s.shots[i].r,
        life: 1, t: 0, owner: null, dmg: 0
      });
    }
    if (s.banner) Game.showBanner(s.banner.text, s.banner.dur, s.banner.opt);
  },

  /* guest：把远端状态当"本地时间轴"跑特效（可选） */
  sendQuit: function () { this._send({ t: 'quit' }); },

  disconnect: function () {
    try { if (this.ws) this.ws.close(); } catch (e) {}
    this.ws = null; this.connected = false; this.role = null;
  }
};
