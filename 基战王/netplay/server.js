/* 基战王 · 联机对战中继服务器（pixel-fighter-2d 方向）
   用法：
     npm install ws        （首次）
     node netplay/server.js [端口]
   房间制：主机先开房拿房间码，客机带码加入；服务器只做双向转发。 */
'use strict';

const WebSocket = require('ws');

const PORT = parseInt(process.argv[2] || '8765', 10);
const wss = new WebSocket.Server({ port: PORT });

/** room -> { host: ws|null, guest: ws|null } */
const rooms = Object.create(null);

function peerOf(room, role) {
  const r = rooms[room];
  if (!r) return null;
  return role === 'host' ? r.guest : r.host;
}

function cleanup(room, ws) {
  const r = rooms[room];
  if (!r) return;
  if (r.host === ws) r.host = null;
  if (r.guest === ws) r.guest = null;
  const other = r.host || r.guest;
  if (other && other.readyState === 1) {
    try { other.send(JSON.stringify({ t: 'peer', joined: false })); } catch (e) {}
  }
  if (!r.host && !r.guest) delete rooms[room];
}

wss.on('connection', (ws) => {
  ws._room = null;
  ws._role = null;

  ws.on('message', (data) => {
    let m;
    try { m = JSON.parse(data.toString()); } catch (e) { return; }

    if (m.t === 'join') {
      const room = String(m.room || 'KITT').slice(0, 8).toUpperCase();
      const role = m.role === 'guest' ? 'guest' : 'host';
      if (!rooms[room]) rooms[room] = { host: null, guest: null };
      const r = rooms[room];
      if (role === 'host') {
        r.host = ws;
      } else {
        r.guest = ws;
        if (r.host && r.host.readyState === 1) {
          try { r.host.send(JSON.stringify({ t: 'peer', joined: true })); } catch (e) {}
        }
      }
      ws._room = room;
      ws._role = role;
      console.log(`[join] room=${room} role=${role}`);
      return;
    }

    if (!ws._room) return;
    const other = peerOf(ws._room, ws._role);
    if (other && other.readyState === 1) {
      try { other.send(data.toString()); } catch (e) {}
    }
  });

  ws.on('close', () => {
    if (ws._room) {
      console.log(`[close] room=${ws._room} role=${ws._role}`);
      cleanup(ws._room, ws);
    }
  });
  ws.on('error', () => {});
});

console.log(`[基战王联机中继] ws://0.0.0.0:${PORT}  （主机 index.html?net=host，客机 ?net=guest&room=房间码&ip=主机IP）`);
