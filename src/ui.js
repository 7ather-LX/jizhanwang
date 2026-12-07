/* 基战王 · 界面：HUD、横幅、对白、标题 */
'use strict';

var UI = (function () {

  function txt(g, s, x, y, size, fill, align, weight) {
    g.font = (weight || 'bold') + ' ' + size + 'px "Microsoft YaHei", "PingFang SC", sans-serif';
    g.textAlign = align || 'left';
    g.textBaseline = 'alphabetic';
    g.fillStyle = fill;
    g.fillText(s, x, y);
  }

  function txtOut(g, s, x, y, size, fill, stroke, lw, align) {
    g.font = 'bold ' + size + 'px "Microsoft YaHei", "PingFang SC", sans-serif';
    g.textAlign = align || 'left';
    g.lineJoin = 'round';
    g.lineWidth = lw;
    g.strokeStyle = stroke;
    g.strokeText(s, x, y);
    g.fillStyle = fill;
    g.fillText(s, x, y);
  }

  function panel(g, x, y, w, h, r, fill, stroke, lw) {
    g.beginPath();
    if (g.roundRect) g.roundRect(x, y, w, h, r);
    else {
      g.moveTo(x + r, y);
      g.arcTo(x + w, y, x + w, y + h, r);
      g.arcTo(x + w, y + h, x, y + h, r);
      g.arcTo(x, y + h, x, y, r);
      g.arcTo(x, y, x + w, y, r);
      g.closePath();
    }
    if (fill) { g.fillStyle = fill; g.fill(); }
    if (stroke) { g.lineWidth = lw || 3; g.strokeStyle = stroke; g.stroke(); }
  }

  /* ---------- 血条 ---------- */
  function bar(g, x, y, w, h, k, ghost, col1, col2) {
    panel(g, x, y, w, h, h / 2, 'rgba(8,14,16,.85)', 'rgba(0,0,0,.6)', 2);
    if (ghost > k) {
      g.save();
      g.beginPath();
      if (g.roundRect) g.roundRect(x + 2, y + 2, Math.max(0, (w - 4) * ghost), h - 4, (h - 4) / 2);
      else g.rect(x + 2, y + 2, Math.max(0, (w - 4) * ghost), h - 4);
      g.fillStyle = 'rgba(255,240,220,.55)';
      g.fill();
      g.restore();
    }
    if (k > 0) {
      var grd = g.createLinearGradient(x, y, x, y + h);
      grd.addColorStop(0, col2);
      grd.addColorStop(1, col1);
      g.save();
      g.beginPath();
      if (g.roundRect) g.roundRect(x + 2, y + 2, Math.max(0, (w - 4) * k), h - 4, (h - 4) / 2);
      else g.rect(x + 2, y + 2, Math.max(0, (w - 4) * k), h - 4);
      g.fillStyle = grd;
      g.fill();
      g.restore();
    }
  }

  /* ---------- 鱼人众：整队血条（元素名牌卡） ----------
     每条鱼一张卡：元素宝石 + 名字 + 元素色渐变血条 + 掉血残影 + 数值 */
  function enemyTeamGauges(g, enemies, dt) {
    var pad = 22;
    var w = 306, rowH = 36, gap = 8;
    var x = G.W - pad - w;
    var y0 = 76;
    var idx = 0;
    for (var i = 0; i < enemies.length; i++) {
      var eh = enemies[i];
      if (!eh || !eh.alive) continue;
      eh.hpGhost = eh.hpGhost == null ? eh.hp : approach(eh.hpGhost, eh.hp, dt * 60);
      var y = y0 + idx * (rowH + gap);
      idx++;
      var em = eh.elem;
      var c1 = em ? em.shot : '#b4483c';
      var c2 = em ? em.ring : '#f08a6a';
      var rgb = em ? em.rgb : '180,72,60';

      // 底板 + 元素色描边
      panel(g, x, y, w, rowH, 9, 'rgba(10,18,26,.86)', 'rgba(' + rgb + ',.55)', 1.6);
      // 左侧元素色竖条
      g.save();
      g.beginPath();
      if (g.roundRect) g.roundRect(x + 3, y + 5, 5, rowH - 10, 2.5);
      else g.rect(x + 3, y + 5, 5, rowH - 10);
      g.fillStyle = c2;
      g.fill();
      g.restore();

      // 元素宝石：光晕 + 旋转方块
      var gx = x + 24, gy = y + rowH / 2;
      var halo = g.createRadialGradient(gx, gy, 1, gx, gy, 17);
      halo.addColorStop(0, 'rgba(' + rgb + ',.55)');
      halo.addColorStop(1, 'rgba(' + rgb + ',0)');
      g.fillStyle = halo;
      g.fillRect(gx - 18, gy - 18, 36, 36);
      g.save();
      g.translate(gx, gy);
      g.rotate(Math.PI / 4);
      g.fillStyle = c2;
      g.fillRect(-6.5, -6.5, 13, 13);
      g.fillStyle = 'rgba(255,255,255,.5)';
      g.fillRect(-4, -4, 5, 5);
      g.restore();

      // 名字 + 数值
      txt(g, eh.name, x + 42, y + 15, 14, '#f4ecda', 'left');
      txt(g, Math.ceil(eh.hp) + ' / ' + eh.maxhp, x + w - 12, y + 15, 11, 'rgba(' + rgb + ',.95)', 'right');

      // 血条（元素渐变 + 掉血残影）
      bar(g, x + 42, y + 21, w - 58, 11, eh.hp / eh.maxhp, eh.hpGhost / eh.maxhp, c1, c2);
    }
  }

  function drawHUD(g, p, e, dt, team) {
    var pad = 22;
    var bw = 330, bh = 20;

    // 玩家
    p.hpGhost = p.hpGhost == null ? p.hp : approach(p.hpGhost, p.hp, dt * 60);
    e.hpGhost = e.hpGhost == null ? e.hp : approach(e.hpGhost, e.hp, dt * 60);

    g.save();
    // 头像底
    g.beginPath();
    g.arc(pad + 26, 52, 28, 0, Math.PI * 2);
    g.fillStyle = 'rgba(10,20,22,.9)';
    g.fill();
    g.lineWidth = 3;
    g.strokeStyle = '#f0a13a';
    g.stroke();
    // 简易头像：一个猫脸
    g.beginPath();
    g.ellipse(pad + 26, 54, 15, 14, 0, 0, Math.PI * 2);
    g.fillStyle = p.look.fur;
    g.fill();
    g.beginPath();
    g.moveTo(pad + 14, 44); g.lineTo(pad + 16, 32); g.lineTo(pad + 25, 42);
    g.moveTo(pad + 30, 42); g.lineTo(pad + 38, 32); g.lineTo(pad + 39, 45);
    g.fillStyle = p.look.fur;
    g.fill();
    g.beginPath();
    g.arc(pad + 21, 52, 2.6, 0, Math.PI * 2);
    g.arc(pad + 31, 52, 2.6, 0, Math.PI * 2);
    g.fillStyle = '#1a1a20';
    g.fill();

    txtOut(g, p.name, pad + 64, 40, 20, '#ffe0b0', 'rgba(0,0,0,.75)', 4, 'left');
    bar(g, pad + 64, 48, bw, bh, p.hp / p.maxhp, p.hpGhost / p.maxhp, '#c96a1e', '#f7c066');
    // 怒气
    panel(g, pad + 64, 74, bw, 9, 4, 'rgba(8,14,16,.85)', 'rgba(0,0,0,.5)', 1.5);
    if (p.qi > 0) {
      g.save();
      g.beginPath();
      if (g.roundRect) g.roundRect(pad + 65, 75, (bw - 2) * clamp(p.qi / PHYS.SPECIAL_QI, 0, 1), 7, 3);
      else g.rect(pad + 65, 75, (bw - 2) * clamp(p.qi / PHYS.SPECIAL_QI, 0, 1), 7);
      g.fillStyle = p.qi >= PHYS.SPECIAL_QI ? '#c9a6ff' : '#8e6ad8';
      g.fill();
      g.restore();
    }
    if (p.qi >= PHYS.SPECIAL_QI) {
      var a = 0.55 + Math.sin(G.t * 10) * 0.45;
      txt(g, '气满 · 按 I 放 饿虎扑食', pad + 64, 100, 12, 'rgba(214,190,255,' + a.toFixed(2) + ')');
    }

    // 敌人（右）：波次战换整队元素血条，普通战保持单条
    if (team && team.length) {
      enemyTeamGauges(g, team, dt);
    } else {
      var rx = G.W - pad - 64;
      txtOut(g, e.name, rx, 40, 20, '#ffd0c0', 'rgba(0,0,0,.75)', 4, 'right');
      bar(g, rx - bw, 48, bw, bh, e.hp / e.maxhp, e.hpGhost / e.maxhp, '#b4483c', '#f08a6a');
      // PVP 的 P2 必杀能量条
      if (typeof Game !== 'undefined' && (Game.mode === 'duel' || Game.mode === 'net')) {
        var eqk = clamp((e.qi || 0) / PHYS.SPECIAL_QI, 0, 1);
        panel(g, rx - bw, 74, bw, 9, 4, 'rgba(8,14,16,.85)', 'rgba(0,0,0,.5)', 1.5);
        if (eqk > 0) {
          g.fillStyle = eqk >= 1 ? '#d8b8ff' : '#8e6ad8';
          g.fillRect(rx - bw + 1, 75, (bw - 2) * eqk, 7);
        }
        txt(g, eqk >= 1 ? '气满 · 小键盘5' : '气', rx - bw, 92, 11,
          eqk >= 1 ? '#ffe6a8' : 'rgba(190,175,225,.7)', 'left');
      }
      g.beginPath();
      g.arc(G.W - pad - 26, 52, 28, 0, Math.PI * 2);
      g.fillStyle = 'rgba(10,20,22,.9)';
      g.fill();
      g.lineWidth = 3;
      g.strokeStyle = '#d8614a';
      g.stroke();
      g.beginPath();
      g.ellipse(G.W - pad - 26, 54, 15, 14, 0, 0, Math.PI * 2);
      g.fillStyle = (e.look && e.look.fur) || '#8a8f98';
      g.fill();
      g.beginPath();
      g.arc(G.W - pad - 31, 52, 2.6, 0, Math.PI * 2);
      g.arc(G.W - pad - 21, 52, 2.6, 0, Math.PI * 2);
      g.fillStyle = (e.look && e.look.eye) || '#101418';
      g.fill();
    }

    g.restore();
  }

  /* ---------- 章节名 ---------- */
  function chapter(g, main, sub, alpha, note) {
    g.save();
    g.globalAlpha = alpha;
    txtOut(g, main, G.W / 2, 132, 40, '#ffe9c8', 'rgba(20,14,10,.8)', 8, 'center');
    txt(g, sub, G.W / 2, 160, 15, 'rgba(240,200,150,.8)', 'center');
    if (note) txt(g, '（' + note + '）', G.W / 2, 182, 13, 'rgba(230,150,90,.85)', 'center');
    g.restore();
  }

  /* ---------- 漫画横幅 ---------- */
  function banner(g, b) {
    if (!b) return;
    var t = b.t;
    var inT = 0.16, hold = b.dur || 0.9, outT = 0.2;
    var total = inT + hold + outT;
    if (t > total) return;
    var k;
    if (t < inT) k = easeOutBack(t / inT);
    else if (t < inT + hold) k = 1;
    else k = 1 - easeInCubic((t - inT - hold) / outT);

    var y = b.y || 190;
    var x = lerp(-360, 60, k);
    g.save();
    g.globalAlpha = clamp(k * 1.6, 0, 1);
    g.translate(x, y);
    g.rotate(-0.035);

    var w = b.w || 330, h = b.h || 74;
    // 斜切紫底
    g.beginPath();
    g.moveTo(0, 6);
    g.lineTo(w, 0);
    g.lineTo(w - 22, h);
    g.lineTo(-18, h - 8);
    g.closePath();
    g.fillStyle = b.bg || '#4c2b62';
    g.fill();
    g.lineWidth = 4;
    g.strokeStyle = 'rgba(20,10,26,.9)';
    g.stroke();
    // 内描边
    g.beginPath();
    g.moveTo(6, 10);
    g.lineTo(w - 6, 5);
    g.lineTo(w - 24, h - 4);
    g.lineTo(-10, h - 12);
    g.closePath();
    g.lineWidth = 2;
    g.strokeStyle = 'rgba(255,220,255,.28)';
    g.stroke();

    txtOut(g, b.text, w / 2 - 4, h * 0.72, b.size || 44, '#ffffff', 'rgba(28,12,30,.9)', 7, 'center');
    g.restore();
  }

  /* ---------- 对话框（自动换行） ---------- */
  function wrapText(g, text, maxW) {
    var out = [], cur = '';
    for (var i = 0; i < text.length; i++) {
      var ch = text.charAt(i);
      var test = cur + ch;
      if (cur && g.measureText(test).width > maxW) {
        out.push(cur);
        cur = ch;
      } else {
        cur = test;
      }
    }
    if (cur) out.push(cur);
    return out;
  }

  function dialogue(g, d) {
    if (!d) return;
    var line = d.lines[d.idx];
    if (!line) return;

    var FS = 20, LH = 30, maxW = G.W - 220;
    g.font = FS + 'px "Microsoft YaHei", sans-serif';
    var rows = wrapText(g, line.text, maxW);
    if (rows.length > 4) rows = rows.slice(0, 4);

    var h = 56 + rows.length * LH + 18;
    var y = G.H - h - 18;

    g.save();
    g.globalAlpha = d.alpha == null ? 1 : d.alpha;
    panel(g, 60, y, G.W - 120, h, 14, 'rgba(10,16,18,.93)', '#f0a13a', 3);

    // 名字牌
    panel(g, 84, y - 20, 132, 38, 10, '#f0a13a', 'rgba(20,12,8,.9)', 3);
    txt(g, line.who, 150, y + 6, 20, '#20140c', 'center');

    // 打字机：按总字数推进，跨行连续
    var total = rows.join('').length;
    var shown = total;
    if (d.charT != null) {
      shown = Math.min(total, Math.floor(d.charT * 34));
    }
    var left = shown;
    g.font = FS + 'px "Microsoft YaHei", sans-serif';
    g.textAlign = 'left';
    g.fillStyle = '#f2efe6';
    for (var i = 0; i < rows.length; i++) {
      if (left <= 0) break;
      var seg = rows[i].slice(0, left);
      g.fillText(seg, 100, y + 52 + i * LH);
      left -= seg.length;
    }

    if (shown >= total) {
      var a = 0.45 + Math.sin(G.t * 6) * 0.35;
      txt(g, '空格 / J  继续', G.W - 100, y + h - 14, 13, 'rgba(240,200,150,' + a.toFixed(2) + ')', 'right');
    }
    g.restore();
  }

  /* ---------- 回合胜负点 ---------- */
  function winPips(g, pw, ew, need) {
    need = need || 2;
    g.save();
    for (var i = 0; i < need; i++) {
      var x = G.W / 2 - 26 - i * 22;
      g.beginPath();
      g.arc(x, 40, 7, 0, Math.PI * 2);
      g.fillStyle = i < pw ? '#f0a13a' : 'rgba(240,161,58,.16)';
      g.fill();
      g.lineWidth = 2;
      g.strokeStyle = 'rgba(240,161,58,.55)';
      g.stroke();

      var x2 = G.W / 2 + 26 + i * 22;
      g.beginPath();
      g.arc(x2, 40, 7, 0, Math.PI * 2);
      g.fillStyle = i < ew ? '#d8614a' : 'rgba(216,97,74,.16)';
      g.fill();
      g.lineWidth = 2;
      g.strokeStyle = 'rgba(216,97,74,.55)';
      g.stroke();
    }
    g.restore();
  }

  /* ---------- 新手教程面板 ---------- */
  function tutorialPanel(g, tut) {
    if (!tut) return;
    var x = 92, y = 112, w = 566, h = 116;   // 放在上方空白带，别挡角色
    g.save();
    g.globalAlpha = 0.97;
    panel(g, x, y, w, h, 14, 'rgba(12,18,20,.93)', tut.flash > 0 ? '#8ee2a0' : '#f0a13a', 3);

    // 键帽
    var kx = x + 18, ky = y + 24, kw = 104, kh = 68;
    panel(g, kx, ky, kw, kh, 10, '#241d16', 'rgba(240,200,150,.75)', 2.5);
    txtOut(g, tut.key, kx + kw / 2, ky + kh / 2 + 9, tut.key.length > 2 ? 24 : 30,
      '#ffe9c8', 'rgba(0,0,0,.6)', 4, 'center');

    // 文本
    txt(g, tut.name, x + 144, y + 48, 22, '#ffe0b0');
    txt(g, tut.hint, x + 144, y + 78, 14, 'rgba(226,220,204,.78)');

    // 进度
    txt(g, (tut.step + 1) + ' / ' + tut.total, x + w - 22, y + 34, 14, 'rgba(240,200,150,.7)', 'right');
    txt(g, '照着做就行', x + w - 22, y + h - 18, 12, 'rgba(200,200,190,.45)', 'right');

    if (tut.flash > 0) {
      g.globalAlpha = Math.min(1, tut.flash);
      g.fillStyle = 'rgba(140,226,160,.20)';
      g.fillRect(x + 2, y + 2, w - 4, h - 4);
    }
    g.restore();
  }

  /* ---------- 标题 ---------- */
  function title(g, t, hasArt, special) {
    g.save();
    if (!hasArt) {
      g.fillStyle = 'rgba(6,12,14,.45)';
      g.fillRect(0, 0, G.W, G.H);
    }

    // 终极奖励版式：解锁主视觉里人物居中，标题让到左上角，别糊脸
    if (special) {
      var bx = 30, by = 22, bw = 382, bh = 126;
      var gd = g.createLinearGradient(bx, by, bx + bw, by + bh);
      gd.addColorStop(0, 'rgba(5,8,13,.90)');
      gd.addColorStop(0.66, 'rgba(5,8,13,.55)');
      gd.addColorStop(1, 'rgba(5,8,13,0)');
      g.fillStyle = gd;
      g.fillRect(bx, by, bw, bh);
      txtOut(g, '基战王', bx + 22, by + 60, 56, '#f8e6c6', '#2a1208', 9, 'left');
      txt(g, '抽 象 与 梗 的 超 级 串 联', bx + 24, by + 92, 13, 'rgba(247,199,142,.96)', 'left');
      var sa = 0.55 + Math.sin(t * 4) * 0.22;
      panel(g, G.W / 2 - 108, 466, 216, 44, 10, 'rgba(8,12,14,.86)', 'rgba(240,161,58,.5)', 2);
      txtOut(g, '按 J 开 始', G.W / 2, 498, 26, 'rgba(255,240,210,' + sa.toFixed(2) + ')', 'rgba(0,0,0,.8)', 5, 'center');
      g.restore();
      return;
    }

    // 招牌横条
    g.save();
    g.translate(G.W / 2, 134);
    g.rotate(-0.03);
    var w = 460, h = 128;
    g.beginPath();
    g.moveTo(-w / 2, -h / 2 + 8);
    g.lineTo(w / 2, -h / 2);
    g.lineTo(w / 2 - 18, h / 2);
    g.lineTo(-w / 2 + 14, h / 2 - 6);
    g.closePath();
    g.fillStyle = '#2c1a30';
    g.fill();
    g.lineWidth = 6;
    g.strokeStyle = '#f0a13a';
    g.stroke();
    g.restore();

    txtOut(g, '基战王', G.W / 2, 180, 96, '#f7e3c0', '#3a1f14', 14, 'center');
    txt(g, '抽 象 与 梗 的 超 级 串 联', G.W / 2, 228, 17, 'rgba(240,190,140,.9)', 'center');

    var a = 0.5 + Math.sin(t * 4) * 0.5;
    var py = hasArt ? 498 : 386;
    if (hasArt) {
      g.globalAlpha = 0.55;
      panel(g, G.W / 2 - 108, py - 30, 216, 44, 10, 'rgba(8,12,14,.85)', 'rgba(240,161,58,.45)', 2);
      g.globalAlpha = 1;
    }
    txtOut(g, '按 J 开 始', G.W / 2, py, 26, 'rgba(255,240,210,' + a.toFixed(2) + ')', 'rgba(0,0,0,.8)', 5, 'center');
    g.restore();
  }

  function centerCard(g, big, small, alpha) {
    g.save();
    g.globalAlpha = alpha;
    g.fillStyle = 'rgba(6,10,12,.55)';
    g.fillRect(0, 0, G.W, G.H);
    txtOut(g, big, G.W / 2, G.H / 2 - 6, 64, '#ffe9c8', 'rgba(24,12,10,.85)', 12, 'center');
    if (small) txt(g, small, G.W / 2, G.H / 2 + 46, 18, 'rgba(240,210,170,.9)', 'center');
    g.restore();
  }

  function countdown(g, n) {
    var k = 1 - (n % 1);
    var size = 120 - 60 * (1 - k);
    g.save();
    g.globalAlpha = clamp(k * 1.4, 0, 1);
    txtOut(g, String(Math.ceil(n)), G.W / 2, G.H / 2 + 30, size, '#fff1cf', 'rgba(26,14,10,.85)', 12, 'center');
    g.restore();
  }

  function nameTag(g, f) {
    g.save();
    panel(g, 22, 20, 210, 38, 10, 'rgba(10,16,18,.82)', '#f0a13a', 2.5);
    txt(g, f.name, 38, 46, 18, '#ffe0b0');
    g.restore();
  }
  function nameTagRight(g, f) {
    g.save();
    panel(g, G.W - 232, 20, 210, 38, 10, 'rgba(10,16,18,.82)', '#d8614a', 2.5);
    txt(g, f.name, G.W - 38, 46, 18, '#ffd0c0', 'right');
    g.restore();
  }

  /* ---------- 大乱斗：击飞百分比 HUD（无血条） ---------- */
  function percentColor(pct) {
    if (pct >= 150) return '#ff5a4a';
    if (pct >= 100) return '#ffa04a';
    if (pct >= 50) return '#ffd76a';
    return '#cfe8b0';
  }

  function smashHUD(g, player, enemies) {
    var list = [player].concat(enemies || []);
    for (var i = 0; i < list.length; i++) {
      var f = list[i];
      if (!f) continue;
      var pct = Math.round(f.percent || 0);
      var col = percentColor(pct);
      var pos;
      if (i === 0) pos = { x: 30, y: G.H - 36, align: 'left' };
      else if (i === 1) pos = { x: G.W - 30, y: G.H - 36, align: 'right' };
      else if (i === 2) pos = { x: 30, y: 66, align: 'left' };
      else pos = { x: G.W - 30, y: 66, align: 'right' };

      var dead = !f.alive;
      g.save();
      g.globalAlpha = dead ? 0.32 : 1;
      var size = 30 + Math.min(22, pct * 0.11);   // 百分比越高字越大
      txtOut(g, f.name + (dead ? '（OUT）' : ''), pos.x, pos.y - size - 4, 13,
        dead ? '#888' : '#f2ead8', 'rgba(10,12,18,.72)', 3, pos.align);
      txtOut(g, pct + '%', pos.x, pos.y, size, col, 'rgba(20,14,10,.85)', 5, pos.align);
      // 必杀能量条：PVP 也能直接判断是否气满
      var qw = 104, qh = 6, qy = pos.y - size * 0.72 - 12;
      var qx = pos.align === 'right' ? pos.x - qw : pos.x;
      panel(g, qx, qy, qw, qh, 3, 'rgba(8,14,16,.86)', 'rgba(255,255,255,.16)', 1);
      var qk = clamp((f.qi || 0) / PHYS.SPECIAL_QI, 0, 1);
      if (qk > 0) {
        g.fillStyle = qk >= 1 ? '#d8b8ff' : '#8e6ad8';
        g.fillRect(qx + 2, qy + 1, (qw - 4) * qk, qh - 2);
      }
      txt(g, qk >= 1 ? '必杀就绪' : '气', pos.align === 'right' ? qx - 6 : qx + qw + 6, qy + 5, 9,
        qk >= 1 ? '#ffe6a8' : 'rgba(190,175,225,.75)', pos.align === 'right' ? 'right' : 'left');
      if (f.item) {
        txt(g, '持：' + ((typeof Smash !== 'undefined' && Smash.ITEMS[f.item.type]) ? Smash.ITEMS[f.item.type].name : '?'),
          pos.x, pos.y + 20, 12, '#bfe9ff', pos.align);
      }
      g.restore();
    }
    txt(g, '击飞百分比越高飞越远 · 掉出虚空即淘汰 · J 用道具',
      G.W / 2, G.H - 12, 12, 'rgba(230,220,200,.55)', 'center');
  }

  /* ---------- 大乱斗菜单：选地图 + 选模式 ---------- */
  function duelMenu(g, mapIdx, modeIdx) {
    var bg = g.createLinearGradient(0, 0, 0, G.H);
    bg.addColorStop(0, '#141026');
    bg.addColorStop(0.55, '#2a1c40');
    bg.addColorStop(1, '#120c1e');
    g.fillStyle = bg;
    g.fillRect(0, 0, G.W, G.H);
    for (var s = 0; s < 40; s++) {
      g.fillStyle = 'rgba(255,255,255,' + (0.12 + (s % 5) * 0.08).toFixed(2) + ')';
      g.fillRect((s * 167) % G.W, (s * 97) % (G.H - 120), 2, 2);
    }

    txtOut(g, '决 斗 场 · 大 乱 斗', G.W / 2, 86, 44, '#ffe9c8', 'rgba(20,10,30,.9)', 9, 'center');
    txt(g, '无血条 · 击飞百分比 · 掉出虚空即淘汰 · 道具空投', G.W / 2, 118, 14, 'rgba(220,200,255,.8)', 'center');

    txt(g, '模式（W/S 切换）', G.W / 2 - 330, 172, 15, 'rgba(200,190,230,.75)', 'left');
    var modes = ['1V1 双人单挑', '1V1v1v1 四人混战', '联机对战'];
    for (var m = 0; m < 3; m++) {
      var mx = G.W / 2 - 330 + m * 226;
      panel(g, mx, 186, 210, 52, 10,
        m === modeIdx ? 'rgba(240,161,58,.28)' : 'rgba(255,255,255,.06)',
        m === modeIdx ? '#f0a13a' : 'rgba(255,255,255,.18)', m === modeIdx ? 3 : 1.5);
      txt(g, modes[m], mx + 105, 219, 17, m === modeIdx ? '#ffe9c8' : '#9a92b8', 'center');
    }

    txt(g, '地图（A/D 切换）', 60, 292, 15, 'rgba(200,190,230,.75)', 'left');
    var maps = (typeof Smash !== 'undefined') ? Smash.MAPS : [];
    var mw = (G.W - 120) / Math.max(1, maps.length);
    for (var i = 0; i < maps.length; i++) {
      var mp = maps[i];
      var x0 = 60 + i * mw;
      var sel = (i === mapIdx);
      panel(g, x0, 308, mw - 18, 148, 10,
        sel ? 'rgba(90,120,220,.26)' : 'rgba(255,255,255,.05)',
        sel ? '#7fb0ff' : 'rgba(255,255,255,.16)', sel ? 3 : 1.5);
      g.save();
      g.beginPath();
      if (g.roundRect) g.roundRect(x0 + 10, 318, mw - 38, 90, 8);
      else g.rect(x0 + 10, 318, mw - 38, 90);
      g.clip();
      var sky2 = g.createLinearGradient(0, 318, 0, 408);
      sky2.addColorStop(0, mp.id === 'city' ? '#0a0e22' : (mp.id === 'plane' ? '#1c4f96' : '#2a6ed0'));
      sky2.addColorStop(1, mp.id === 'city' ? '#2c2438' : '#a8d4f0');
      g.fillStyle = sky2;
      g.fillRect(x0 + 10, 318, mw - 38, 90);
      for (var p = 0; p < mp.platforms.length; p++) {
        var pp = mp.platforms[p];
        var sx = x0 + 10 + (pp.x1 + 1600) / 3200 * (mw - 38);
        var sw = Math.max(8, (pp.x2 - pp.x1) / 3200 * (mw - 38));
        var sy = 392 - pp.h * 0.09;
        g.fillStyle = 'rgba(255,255,255,.55)';
        g.fillRect(sx, sy, sw, 6);
      }
      g.restore();
      txt(g, mp.name, x0 + (mw - 18) / 2, 432, 18, sel ? '#dff0ff' : '#8a86a8', 'center');
      txt(g, mp.sub, x0 + (mw - 18) / 2, 452, 11, 'rgba(180,190,220,.6)', 'center');
    }

    panel(g, G.W / 2 - 340, G.H - 92, 680, 58, 10, 'rgba(10,8,20,.72)', 'rgba(240,200,140,.4)', 2);
    txt(g, 'A/D 选图 · W/S 选模式 · J / 小键盘1 选角色 · K 返回大街',
      G.W / 2, G.H - 68, 15, '#ffe0b0', 'center');
    txt(g, 'P1：WASD+JKLUI　P2：方向键+小键盘12345　联机：先跑 node netplay/server.js，客机 ?net=guest&room=码&ip=IP',
      G.W / 2, G.H - 46, 11, 'rgba(220,200,170,.65)', 'center');
  }

  /* ---------- 大乱斗角色选择：参考龙珠Z真武道会2 ---------- */
  function charSelect(g, roster, stage, cursor, p1, p2, p1Random, p2Random) {
    var total = roster.length + 1;
    var bg = g.createLinearGradient(0, 0, 0, G.H);
    bg.addColorStop(0, '#031312'); bg.addColorStop(0.45, '#0b3b30'); bg.addColorStop(1, '#050b10');
    g.fillStyle = bg; g.fillRect(0, 0, G.W, G.H);
    // 斜向能量网格
    g.save(); g.globalAlpha = 0.16; g.strokeStyle = '#9fffd0'; g.lineWidth = 1;
    for (var q = -8; q < 12; q++) {
      g.beginPath(); g.moveTo(q * 92, 0); g.lineTo(q * 92 + 280, G.H); g.stroke();
      g.beginPath(); g.moveTo(q * 92, 0); g.lineTo(q * 92 - 200, G.H); g.stroke();
    }
    g.restore();
    // 中央选中角色的大幅虚影
    var ghost = (cursor === roster.length) ? roster[0] : roster[cursor];
    if (ghost) {
      g.save(); g.translate(G.W / 2, 315); g.rotate(-0.18);
      Sprites.drawPortrait(g, ghost.key + '_p', { x: 0, y: 330, height: 620, alpha: 0.075 });
      g.restore();
    }

    txtOut(g, '角 色 选 择', G.W / 2, 46, 36, '#f2ffe8', 'rgba(3,18,14,.95)', 7, 'center');
    txt(g, stage === 0 ? '玩家1 · 上下选择 · J 确定' : '玩家2 · 上下选择 · J 确定',
      G.W / 2, 76, 14, stage === 0 ? 'rgba(160,225,255,.95)' : 'rgba(230,190,255,.95)', 'center');

    // 侧边：已确定/正在预览的剧情立绘
    var leftIdx = (stage === 0) ? (cursor === roster.length ? null : cursor) : p1;
    var rightIdx = (stage === 1) ? (cursor === roster.length ? null : cursor) : null;
    if (leftIdx != null && roster[leftIdx]) {
      var pl = roster[leftIdx];
      Sprites.drawPortrait(g, pl.key + '_p', { x: 154, y: G.H + 54, height: 560, alpha: stage === 0 ? 0.76 : 0.96 });
      drawTag(g, 28, G.H - 160, 235, 'PLAYER 1', stage === 0 ? '#7fd8ff' : '#ffe39a');
      txtOut(g, (p1Random && stage === 1 ? 'RANDOM · ' : '') + pl.name, 42, G.H - 116, 20, '#f2ffe8', 'rgba(2,10,10,.95)', 4, 'left');
    }
    if (rightIdx != null && roster[rightIdx]) {
      var pr = roster[rightIdx];
      Sprites.drawPortrait(g, pr.key + '_p', { x: 806, y: G.H + 54, height: 560, flip: true, alpha: stage === 1 ? 0.96 : 0.58 });
      drawTag(g, G.W - 263, G.H - 160, 235, 'PLAYER 2', stage === 1 ? '#e0b0ff' : 'rgba(190,170,220,.45)');
      txtOut(g, (p2Random ? 'RANDOM · ' : '') + pr.name, G.W - 42, G.H - 116, 20, '#f2ffe8', 'rgba(2,10,10,.95)', 4, 'right');
    } else if (stage === 0) {
      txt(g, 'PLAYER 2', G.W - 54, G.H - 150, 22, 'rgba(210,180,255,.25)', 'right');
      txt(g, '等待选择', G.W - 54, G.H - 118, 14, 'rgba(210,180,255,.3)', 'right');
    }

    // 中央上下滚动选择框
    var bx = 390, by = 112, bw = 180, rh = 62, visible = 5;
    var start = Math.max(0, Math.min(total - visible, cursor - 2));
    panel(g, bx - 10, by - 10, bw + 20, rh * visible + 20, 8, 'rgba(2,16,14,.72)', 'rgba(160,255,215,.28)', 1.5);
    for (var v = 0; v < visible; v++) {
      var idx = start + v;
      if (idx >= total) break;
      var ry = by + v * rh;
      var on = idx === cursor;
      var isRandom = idx === roster.length;
      var label = isRandom ? 'RANDOM' : roster[idx].name;
      var key = isRandom ? null : roster[idx].key;
      // 六边形条目
      g.beginPath();
      g.moveTo(bx + 8, ry); g.lineTo(bx + bw - 8, ry);
      g.lineTo(bx + bw, ry + rh / 2); g.lineTo(bx + bw - 8, ry + rh);
      g.lineTo(bx + 8, ry + rh); g.lineTo(bx, ry + rh / 2); g.closePath();
      g.fillStyle = on ? 'rgba(240,190,70,.92)' : 'rgba(8,34,28,.82)';
      g.fill();
      g.strokeStyle = on ? '#fff0b0' : 'rgba(160,220,190,.28)'; g.lineWidth = on ? 2.5 : 1; g.stroke();
      if (isRandom) {
        txtOut(g, '?', bx + 34, ry + rh / 2 + 4, 28, on ? '#231a06' : '#9fffd0', 'rgba(0,0,0,0)', 1, 'center');
        txt(g, label, bx + 116, ry + rh / 2 + 6, on ? 19 : 17, on ? '#1d1606' : '#b8e8d8', 'center');
      } else {
        Sprites.draw(g, key, {
          x: bx + 36, y: ry + rh - 5, dir: 1, scale: 1, height: 45,
          t: 0, state: 'idle', phase: 0
        });
        txt(g, label, bx + 116, ry + rh / 2 + 6, on ? 19 : 17, on ? '#1d1606' : '#b8e8d8', 'center');
      }
      if (on) {
        txt(g, '▶', bx - 22, ry + rh / 2 + 7, 18, '#ffe08a', 'center');
        txt(g, '◀', bx + bw + 22, ry + rh / 2 + 7, 18, '#ffe08a', 'center');
      }
    }
    txt(g, '▲', bx + bw / 2, by - 26, 14, 'rgba(190,255,220,.55)', 'center');
    txt(g, '▼', bx + bw / 2, by + rh * visible + 28, 14, 'rgba(190,255,220,.55)', 'center');

    // 底部状态/操作
    panel(g, 40, G.H - 58, G.W - 80, 40, 8, 'rgba(2,14,12,.84)', 'rgba(150,255,210,.26)', 1);
    var line = 'W/S 或 ↑/↓ 移动 · J 确定 · K 返回';
    if (stage === 1 && p1 != null && roster[p1]) line = 'P1：' + (p1Random ? 'RANDOM → ' : '') + roster[p1].name + '　|　' + line;
    txt(g, line, G.W / 2, G.H - 32, 13, '#ffe6b0', 'center');
  }

  function drawTag(g, x, y, w, text, color) {
    g.save();
    g.beginPath();
    g.moveTo(x, y); g.lineTo(x + w, y - 10); g.lineTo(x + w - 18, y + 28); g.lineTo(x + 12, y + 38); g.closePath();
    g.fillStyle = 'rgba(2,10,10,.88)'; g.fill();
    g.strokeStyle = color; g.lineWidth = 1.5; g.stroke();
    txt(g, text, x + w / 2, y + 16, 15, color, 'center');
    g.restore();
  }

  /* ---------- 大乱斗结算卡  /* ---------- 大乱斗结算卡：再来一局 / 重新选择 / 返回大街 ---------- */
  function smashEndCard(g, result, sel, unlockedTitle) {
    g.save();
    g.fillStyle = 'rgba(8,10,20,.72)';
    g.fillRect(0, 0, G.W, G.H);
    txtOut(g, result || '对局结束', G.W / 2, 168, 52, '#ffe9c8', 'rgba(20,10,30,.9)', 9, 'center');
    if (unlockedTitle) txt(g, '★ 新主视觉已解锁 · 回标题界面看看', G.W / 2, 205, 14, '#ffe08a', 'center');
    var opts = ['再来一局', '重新选择', '返回大街'];
    for (var i = 0; i < opts.length; i++) {
      var y = 236 + i * 62;
      var on = (i === sel);
      panel(g, G.W / 2 - 170, y, 340, 48, 10,
        on ? 'rgba(240,161,58,.30)' : 'rgba(255,255,255,.06)',
        on ? '#f0a13a' : 'rgba(255,255,255,.16)', on ? 3 : 1.5);
      txt(g, opts[i], G.W / 2, y + 31, 21, on ? '#ffe9c8' : '#9a92b8', 'center');
      if (on) txt(g, '◀', G.W / 2 - 196, y + 31, 18, '#f0a13a', 'center');
    }
    txt(g, 'W/S 选择 · J / 小键盘1 确认', G.W / 2, 448, 13, 'rgba(220,200,170,.7)', 'center');
    g.restore();
  }

  function pause(g, sel) {
    g.save();
    g.fillStyle = 'rgba(3,6,8,.72)';
    g.fillRect(0, 0, G.W, G.H);
    panel(g, G.W / 2 - 220, G.H / 2 - 145, 440, 290, 14, 'rgba(12,18,22,.96)', 'rgba(240,161,58,.65)', 2);
    txtOut(g, '暂 停', G.W / 2, G.H / 2 - 92, 42, '#ffe9c8', 'rgba(20,10,12,.9)', 7, 'center');
    var opts = ['继续战斗', '退出战斗'];
    for (var i = 0; i < opts.length; i++) {
      var y = G.H / 2 - 36 + i * 64;
      var on = (i === sel);
      panel(g, G.W / 2 - 170, y, 340, 50, 10,
        on ? 'rgba(240,161,58,.28)' : 'rgba(255,255,255,.05)',
        on ? '#f0a13a' : 'rgba(255,255,255,.14)', on ? 3 : 1.5);
      txt(g, opts[i], G.W / 2, y + 33, 21, on ? '#ffe9c8' : '#98909a', 'center');
    }
    txt(g, 'W/S 选择 · J 确认 · ESC 继续', G.W / 2, G.H / 2 + 122, 13, 'rgba(220,200,170,.7)', 'center');
    g.restore();
  }

  return {
    drawHUD: drawHUD, nameTag: nameTag, nameTagRight: nameTagRight,
    enemyTeamGauges: enemyTeamGauges,
    smashHUD: smashHUD, duelMenu: duelMenu, charSelect: charSelect, smashEndCard: smashEndCard,
    percentColor: percentColor,
    winPips: winPips, tutorialPanel: tutorialPanel, banner: banner, dialogue: dialogue,
    title: title, centerCard: centerCard, countdown: countdown, chapter: chapter, pause: pause,
    txt: txt, txtOut: txtOut, panel: panel
  };
})();
