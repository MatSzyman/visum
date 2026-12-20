// Sygnalizacja WebSocket: jeden telefon i jeden pulpit. Serwer tylko przekazuje wiadomości między nimi.
const { WebSocketServer } = require('ws');
const { log } = require('./log');

const peers = { phone: null, desk: null };
const other = (role) => (role === 'phone' ? 'desk' : 'phone');
const ROLE_PL = { phone: 'TELEFON', desk: 'PULPIT' };

function send(ws, msg) {
  if (ws && ws.readyState === 1) ws.send(JSON.stringify(msg));
}

function attachSignaling(server) {
  const wss = new WebSocketServer({ server, path: '/ws', maxPayload: 1 << 20 });
  wss.on('error', () => {}); // błędy serwera (np. zajęty port) obsługuje server.on('error')

  wss.on('connection', (ws, req) => {
    ws.isAlive = true;
    ws.on('pong', () => { ws.isAlive = true; });
    let role = null;

    ws.on('message', (raw) => {
      let msg;
      try { msg = JSON.parse(raw); } catch { return; }

      if (msg.type === 'hello' && (msg.role === 'phone' || msg.role === 'desk')) {
        role = msg.role;
        const prev = peers[role];
        if (prev && prev !== ws) {
          send(prev, { type: 'replaced' });
          try { prev.close(4000, 'replaced'); } catch {}
        }
        peers[role] = ws;
        log(`połączono: ${ROLE_PL[role]} (${req.socket.remoteAddress})`);
        send(ws, { type: 'welcome', role, peer: !!peers[other(role)] });
        send(peers[other(role)], { type: 'peer', role, connected: true });
        return;
      }

      if (!role) return;
      send(peers[other(role)], msg);
    });

    ws.on('close', () => {
      if (role && peers[role] === ws) {
        peers[role] = null;
        log(`rozłączono: ${ROLE_PL[role]}`);
        send(peers[other(role)], { type: 'peer', role, connected: false });
      }
    });
  });

  // zrywa połączenia, które przestały odpowiadać (np. telefon zgasł)
  const heartbeat = setInterval(() => {
    for (const ws of wss.clients) {
      if (!ws.isAlive) { ws.terminate(); continue; }
      ws.isAlive = false;
      try { ws.ping(); } catch {}
    }
  }, 10000);

  return {
    // zamyka wszystkie połączenia i zeruje stan (potrzebne, gdy serwer działa wewnątrz aplikacji)
    close() {
      clearInterval(heartbeat);
      for (const ws of wss.clients) ws.terminate();
      peers.phone = null;
      peers.desk = null;
      wss.close();
    },
  };
}

module.exports = { attachSignaling };
