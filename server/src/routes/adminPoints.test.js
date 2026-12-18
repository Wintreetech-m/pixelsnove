import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { mkdtemp, readFile, rmdir, unlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import express from 'express';

test('an admin can edit Points with a history entry and stale or unauthorized changes are rejected', async () => {
  const folder = await mkdtemp(join(tmpdir(), 'pixelsnove-admin-test-'));
  const store = join(folder, 'store.json');
  const config = {
    PIXELSNOVE_STORE_PATH: store,
    ADMIN_EMAIL: 'admin-points@example.test',
    ADMIN_PASSWORD: 'test-password-points',
    JWT_SECRET: randomUUID(),
  };
  const oldEnv = Object.fromEntries(Object.keys(config).map(key => [key, process.env[key]]));
  Object.assign(process.env, config);
  let server;
  try {
    const { default: api } = await import('./api.js');
    const app = express();
    app.use(express.json(), api);
    server = app.listen(0, '127.0.0.1');
    await once(server, 'listening');
    const base = `http://127.0.0.1:${server.address().port}`;

    async function send(path, { method = 'GET', token, body } = {}) {
      const headers = { 'Content-Type': 'application/json' };
      if (token) headers.Authorization = `Bearer ${token}`;
      const response = await fetch(base + path, { method, headers, body: JSON.stringify(body) });
      return { status: response.status, body: await response.json() };
    }

    const { body: admin } = await send('/auth/login', {
      method: 'POST', body: { email: config.ADMIN_EMAIL, password: config.ADMIN_PASSWORD },
    });
    assert.equal(admin.user.role, 'admin');
    const { body: player } = await send('/auth/register', {
      method: 'POST', body: { username: 'Points Player', email: 'player-points@example.test', password: 'test-password-player' },
    });
    const path = `/admin/users/${player.user.id}/points`;
    const setBalance = (balance, expectedBalance, token = admin.token) =>
      send(path, { method: 'PUT', token, body: { balance, expectedBalance } });

    assert.equal((await setBalance(50, 40, null)).status, 401);
    assert.equal((await setBalance(50, 40, player.token)).status, 403);
    for (const invalid of [-1, 50.5, '50', Number.MAX_SAFE_INTEGER + 1]) {
      assert.equal((await setBalance(invalid, 40)).status, 400);
    }
    assert.equal((await send('/admin/users/missing/points', {
      method: 'PUT', token: admin.token, body: { balance: 50, expectedBalance: 40 },
    })).status, 404);

    const added = await send(path, { method: 'PUT', token: admin.token, body: { amount: 500, expectedBalance: 40 } });
    assert.equal(added.body.user.credits, 540);
    const retry = await send(path, { method: 'PUT', token: admin.token, body: { amount: 500, expectedBalance: 40 } });
    assert.equal(retry.status, 409);
    assert.equal(retry.body.user.credits, 540);

    const increased = await setBalance(75, 540);
    assert.equal(increased.status, 200);
    assert.equal(increased.body.user.credits, 75);
    assert.equal(Object.hasOwn(increased.body.user, 'passwordHash'), false);

    const stale = await setBalance(80, 40);
    assert.equal(stale.status, 409);
    assert.equal(stale.body.user.credits, 75);
    assert.equal((await setBalance(75, 75)).status, 200);
    assert.equal((await setBalance(0, 75)).body.user.credits, 0);
    assert.deepEqual((await send('/credits/balance', { token: player.token })).body, { credits: 0 });

    const { body: history } = await send('/credits/transactions', { token: player.token });
    assert.deepEqual(history.transactions.map(({ type, amount }) => [type, amount]), [
      ['admin_adjustment', -75], ['admin_adjustment', -465], ['admin_adjustment', 500],
    ]);
    const saved = JSON.parse(await readFile(store, 'utf8'));
    assert.equal(saved.users.find(user => user.id === player.user.id).credits, 0);
    assert.ok(saved.transactions.every(entry => entry.reference.startsWith(`admin:${admin.user.id}:`)));
  } finally {
    if (server) await new Promise(resolve => server.close(resolve));
    await unlink(store).catch(error => { if (error.code !== 'ENOENT') throw error; });
    await rmdir(folder);
    for (const [key, value] of Object.entries(oldEnv)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
});
