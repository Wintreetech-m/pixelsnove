import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { randomBytes, randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { createInterface } from 'node:readline';
import { setTimeout as pause } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import mongoose from 'mongoose';

const uri = process.env.TEST_MONGODB_URI;
const archiveRoot = process.env.TEST_CPANEL_ROOT;
const appRoot = archiveRoot || fileURLToPath(new URL('../../../', import.meta.url));

test('a production cPanel app retains admin and Points history across a MongoDB-backed restart', {
  skip: !uri,
  timeout: 30_000,
}, async () => {
  const dbName = `pixelsnove_test_${randomUUID().replaceAll('-', '')}`;
  const admin = { email: 'admin@example.test', password: randomUUID() };
  const player = { username: 'Mongo Player', email: 'player@example.test', password: randomUUID() };
  const env = {
    ...process.env,
    NODE_ENV: 'production',
    DATABASE_ENABLED: 'true',
    MONGODB_URI: uri,
    MONGODB_DB: dbName,
    JWT_SECRET: randomBytes(32).toString('hex'),
    ADMIN_EMAIL: admin.email,
    ADMIN_PASSWORD: admin.password,
    PORT: '0',
  };
  let processHandle;
  let base;

  async function start() {
    processHandle = spawn(process.execPath, ['app.js'], { cwd: appRoot, env, stdio: ['ignore', 'pipe', 'pipe'] });
    const lines = createInterface({ input: processHandle.stdout });
    let errors = '';
    processHandle.stderr.on('data', chunk => { errors += chunk; });
    for await (const line of lines) {
      const match = line.match(/^Pixelsnove API listening on (\d+)$/);
      if (match) {
        base = `http://127.0.0.1:${match[1]}`;
        return;
      }
    }
    assert.fail(`The app exited before listening. ${errors}`);
  }

  async function stop() {
    if (processHandle && processHandle.exitCode === null && processHandle.signalCode === null) {
      const exit = once(processHandle, 'exit');
      processHandle.kill();
      await exit;
    }
  }

  async function api(path, { method = 'GET', token, body } = {}) {
    const headers = { 'Content-Type': 'application/json' };
    if (token) headers.Authorization = `Bearer ${token}`;
    const response = await fetch(`${base}/api${path}`, { method, headers, body: JSON.stringify(body) });
    assert.ok(response.ok, `${method} ${path} returned ${response.status}`);
    return response.json();
  }

  async function waitForMongo() {
    const deadline = Date.now() + 12_000;
    while (Date.now() < deadline) {
      const response = await fetch(`${base}/api/health`);
      const health = await response.json();
      if (health.storage === 'starting') {
        await pause(50);
        continue;
      }
      assert.equal(health.storage, 'mongodb', health.error);
      assert.equal(response.status, 200);
      return;
    }
    assert.fail('The health endpoint did not become ready');
  }

  try {
    await start();
    await waitForMongo();
    if (archiveRoot) {
      const page = await fetch(`${base}/games/zombie-survival`);
      assert.equal(page.status, 200);
      const asset = (await page.text()).match(/src="(\/assets\/[^\"]+\.js)"/)[1];
      assert.match((await fetch(base + asset)).headers.get('content-type'), /javascript/);
      assert.equal((await fetch(`${base}/.env`)).status, 404);
      assert.equal((await fetch(`${base}/api/unknown-route`)).status, 404);
    }
    const { token: adminToken, user: adminUser } = await api('/auth/login', { method: 'POST', body: admin });
    assert.equal(adminUser.role, 'admin');
    const { user } = await api('/auth/register', { method: 'POST', body: player });
    assert.equal(user.credits, 40);
    await api(`/admin/users/${user.id}/points`, {
      method: 'PUT', token: adminToken, body: { balance: 85, expectedBalance: 40 },
    });
    await stop();

    env.ADMIN_PASSWORD = '';
    await start();
    await waitForMongo();
    assert.equal((await api('/auth/login', { method: 'POST', body: admin })).user.role, 'admin');
    const { token } = await api('/auth/login', { method: 'POST', body: player });
    assert.deepEqual(await api('/credits/balance', { token }), { credits: 85 });
    const { transactions } = await api('/credits/transactions', { token });
    assert.equal(transactions[0].type, 'admin_adjustment');
    assert.equal(transactions[0].amount, 45);
    await stop();

    env.MONGODB_URI = 'mongodb+srv://user:YOUR_NEW_ATLAS_PASSWORD@unused.example.test/';
    await start();
    const configuredIncorrectly = await fetch(`${base}/api/health`);
    assert.equal(configuredIncorrectly.status, 503);
    const failure = await configuredIncorrectly.json();
    assert.equal(failure.storage, 'configuration-error');
    assert.match(failure.error, /MONGODB_URI/);
  } finally {
    await stop();
    const connection = await mongoose.createConnection(uri, { dbName, serverSelectionTimeoutMS: 2_000 }).asPromise();
    try {
      await connection.dropDatabase();
    } finally {
      await connection.close();
    }
  }
});
