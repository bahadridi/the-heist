import http from 'node:http';
import os from 'node:os';
import { randomInt } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { WebSocketServer } from 'ws';
import QRCode from 'qrcode';
import { handle, seat, snapshot, table, tick } from './match.js';

function lan() {
  const cards = Object.entries(os.networkInterfaces()).flatMap(([name, list]) =>
    list.filter((a) => a.family === 'IPv4' && !a.internal).map((a) => ({ name, address: a.address })),
  );
  return (
    (
      cards.find((a) => /wi-?fi|wlan/i.test(a.name)) ||
      cards.find((a) => !/vEthernet|WSL|docker|virtual/i.test(a.name))
    )?.address || 'localhost'
  );
}

async function servePage(req, res) {
  try {
    const u = new URL(req.url, 'http://localhost');
    if (u.pathname === '/qr') {
      const host = String(req.headers.host || '');
      const local = !host || /^(localhost|127\.|\[::1\])/.test(host);
      const https = req.headers['x-forwarded-proto']?.split(',')[0].trim() === 'https';
      const base = local
        ? 'http://' + lan() + ':' + req.socket.localPort
        : (https ? 'https://' : 'http://') + host;
      const code = (u.searchParams.get('room') || '').slice(0, 4);
      const link = base + '/?room=' + encodeURIComponent(code);
      const svg = await QRCode.toString(link, { type: 'svg', margin: 2 });
      res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
      return res.end(JSON.stringify({ link, svg }));
    }
    if (u.pathname !== '/') return res.writeHead(404).end();
    const html = await readFile(new URL('./heist.html', import.meta.url));
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(html);
  } catch {
    res.writeHead(500).end('Could not load the house. Run npm run build before starting the server.');
  }
}

const now = () => performance.now() / 1000;
const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
export function serve(port) {
  const server = http.createServer(servePage);
  const wss = new WebSocketServer({ server, maxPayload: 4096 });
  const rooms = new Map();

  function join(ws, m) {
    const reject = (text) => ws.send(JSON.stringify({ t: 'error', text }));
    let code = String(m.code || '')
      .trim()
      .toUpperCase();
    if (!code && !m.token) {
      do {
        code = Array.from({ length: 4 }, () => letters[randomInt(letters.length)]).join('');
      } while (rooms.has(code));
      rooms.set(code, table(code, now()));
    }
    const r = rooms.get(code);
    if (!r) return reject('No room with that code.');
    let p;
    if (m.token) {
      p = r.players.find((q) => q.token === m.token);
      if (!p) return reject('That seat has expired. Join the room again.');
      const old = p.ws;
      p.ws = ws;
      old?.close(4001, 'Rejoined on another connection');
    } else {
      if (r.phase !== 'lobby') return reject('Already playing. Ask the host to return to the lobby.');
      p = seat(r, m.name, ws, now());
      if (!p) return reject('The room is full.');
    }
    ws.send(JSON.stringify({ t: 'you', id: p.id, token: p.token, code }));
    if (r.phase === 'play') ws.send(JSON.stringify({ t: 'warp', p: p.p }));
    return { r, p };
  }

  wss.on('connection', (ws) => {
    let session;
    ws.alive = true;
    ws.on('error', () => {});
    ws.on('pong', () => {
      ws.alive = true;
    });
    ws.on('message', (raw) => {
      let m;
      try {
        m = JSON.parse(raw);
      } catch {
        return;
      }
      if (!m || typeof m.t !== 'string') return;
      if (!session) {
        if (m.t === 'join') session = join(ws, m);
        return;
      }
      const { r, p } = session;
      if (ws !== p.ws) return;
      if (m.t === 'leave') {
        if (r.phase === 'lobby') r.players = r.players.filter((q) => q !== p);
        p.ws = null;
        ws.close();
        return;
      }
      handle(r, p, m, now());
    });
    ws.on('close', () => {
      if (session?.p.ws === ws) {
        session.p.ws = null;
        session.p.left = now();
      }
    });
  });

  const loop = setInterval(() => {
    const t = now();
    for (const [code, r] of rooms) {
      if (r.phase === 'lobby') r.players = r.players.filter((p) => p.ws || t - p.left < 30);
      if (!r.players.some((p) => p.ws)) {
        if (!r.players.length || t - r.seen > 120) rooms.delete(code);
        continue;
      }
      r.seen = t;
      tick(r, t);
      for (const p of r.players) {
        if (p.ws?.readyState === 1 && p.ws.bufferedAmount < 32768) p.ws.send(JSON.stringify(snapshot(r, p, t)));
      }
    }
  }, 50);

  const heartbeat = setInterval(() => {
    for (const ws of wss.clients) {
      if (!ws.alive) ws.terminate();
      else {
        ws.alive = false;
        ws.ping();
      }
    }
  }, 10000);
  server.on('close', () => {
    clearInterval(loop);
    clearInterval(heartbeat);
    wss.close();
  });
  return server.listen(port);
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const server = serve(Number(process.env.PORT || 8125));
  server.once('listening', () => {
    const port = server.address().port;
    console.log(
      'The House That Lies\nThis computer: http://localhost:' +
        port +
        '\nPhones on the same Wi-Fi: http://' +
        lan() +
        ':' +
        port,
    );
  });
}
