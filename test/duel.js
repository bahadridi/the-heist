// Exercises real sockets, independent of any running game or deployment port.
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { pathToFileURL } from 'node:url';
import WebSocket from 'ws';
import { serve } from '../server.js';

export async function exerciseSockets() {
  const server = serve(0);
  const peers = [];
  await once(server, 'listening');
  const port = server.address().port;
  const connect = async (data) => {
    const ws = new WebSocket('ws://127.0.0.1:' + port);
    peers.push(ws);
    const receive = (predicate) =>
      new Promise((resolve, reject) => {
        const timer = setTimeout(() => {
          ws.off('message', onMessage);
          reject(new Error('Timeout waiting for ' + predicate.toString()));
        }, 3000);
        function onMessage(raw) {
          const message = JSON.parse(raw);
          if (predicate(message)) {
            clearTimeout(timer);
            ws.off('message', onMessage);
            resolve(message);
          }
        }
        ws.on('message', onMessage);
      });
    const send = (payload) => ws.send(JSON.stringify(payload));
    const snapshot = (predicate = () => true) => receive((m) => m.t === 's' && predicate(m));
    await once(ws, 'open');
    const response = receive((m) => m.t === 'you' || m.t === 'error');
    ws.send('{bad');
    send({ t: 'join', ...data });
    return { ws, send, snapshot, ...(await response) };
  };
  try {
    const host = await connect({ name: 'Host' });
    const { code } = host;
    assert.match(code, /^[A-Z]{4}$/);
    const qr = await fetch('http://127.0.0.1:' + port + '/qr?room=' + code, {
      headers: { 'x-forwarded-proto': 'https' },
    });
    const { link, svg } = await qr.json();
    assert.equal(new URL(link).searchParams.get('room'), code);
    assert(svg.includes('<svg'));
    const rest = await Promise.all(Array.from({ length: 5 }, (_, i) => connect({ code, name: 'Guest' + i })));
    const second = rest.find((p) => p.id === '2');
    const full = await connect({ code });
    assert.equal(full.t, 'error');
    assert(!(await host.snapshot()).players.some((p) => p.token));
    second.send({ t: 'start' });
    assert.equal((await second.snapshot()).phase, 'lobby');
    host.send({ t: 'start' });
    const started = await host.snapshot((s) => s.phase === 'play');
    assert.equal(started.players.length, 6);
    const hostSeat = started.players.find((p) => p.id === host.id);
    host.send({ t: 'move', p: [-16, 0, 0], yaw: 0, pitch: 0 });
    host.send({ t: 'use', at: 'library' });
    const check = await host.snapshot();
    assert.equal(check.panel, null);
    assert.deepEqual(check.players.find((p) => p.id === host.id).p, hostSeat.p);
    host.ws.close();
    await second.snapshot((s) => s.host === second.id);
    assert.equal((await connect({ code, token: 'wrong' })).t, 'error');
    const reconnect = await connect({ code, token: host.token });
    assert.equal(reconnect.id, host.id);
    const joined = await reconnect.snapshot((s) => s.phase === 'play');
    assert.deepEqual(joined.players.find((p) => p.id === host.id).p, hostSeat.p);
    assert(joined.players.every((p) => p.online));
    console.log('OK  QR, six sockets, room cap, malformed input, host migration and reconnect');
  } finally {
    for (const ws of peers) ws.terminate();
    server.closeAllConnections();
    server.close();
    await once(server, 'close');
  }
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) await exerciseSockets();
