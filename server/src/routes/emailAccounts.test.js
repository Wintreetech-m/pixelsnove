import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import express from 'express';
import nodemailer from 'nodemailer';

test('account and contact emails use the configured mailbox and reset links are single-use', async t => {
  const folder = await mkdtemp(join(tmpdir(), 'pixelsnove-email-test-'));
  t.after(() => rm(folder, { recursive: true, force: true }));
  const store = join(folder, 'store.json');
  await writeFile(store, '{}');
  Object.assign(process.env, {
    DATABASE_ENABLED: 'false', PIXELSNOVE_STORE_PATH: store, ADMIN_EMAIL: '', ADMIN_PASSWORD: '',
    SMTP_HOST: 'smtp.example.test', SMTP_PORT: '465', SMTP_USER: 'support@example.test',
    SMTP_PASSWORD: 'synthetic-test-password', CLIENT_ORIGIN: 'https://example.test',
  });
  const messages = [];
  t.mock.method(nodemailer, 'createTransport', options => {
    assert.equal(options.secure, true);
    assert.equal(options.auth.user, 'support@example.test');
    return { async sendMail(message) { messages.push(message); } };
  });

  const { default: api } = await import('./api.js');
  const app = express();
  app.use(express.json(), api);
  const server = app.listen(0, '127.0.0.1');
  t.after(() => new Promise(resolve => server.close(resolve)));
  await once(server, 'listening');
  async function request(path, body, token) {
    const headers = { 'Content-Type': 'application/json' };
    if (token) headers.Authorization = `Bearer ${token}`;
    const response = await fetch(`http://127.0.0.1:${server.address().port}${path}`, {
      method: body ? 'POST' : 'GET', headers, body: JSON.stringify(body),
    });
    return { status: response.status, body: await response.json() };
  }

  const player = { username: 'Mail Player', email: 'player@example.test', password: 'first-test-password' };
  const created = await request('/auth/register', player);
  assert.equal(created.status, 201);
  assert.equal(messages[0].to.address, player.email);
  assert.match(messages[0].subject, /Welcome/);
  const contact = await request('/contact', { name: player.username, email: player.email, subject: 'Test contact', message: 'An example support message.' });
  assert.equal(contact.status, 201);
  assert.equal(messages[1].to.address, 'support@example.test');
  assert.equal(messages[1].replyTo.address, player.email);

  const noAccount = await request('/auth/forgot-password', { email: 'missing@example.test' });
  const requested = await request('/auth/forgot-password', { email: player.email });
  assert.deepEqual(requested, noAccount);
  assert.equal(requested.status, 202);
  await request('/auth/forgot-password', { email: player.email });
  assert.equal(messages.length, 3);
  const url = new URL(messages[2].text.match(/https:\/\/[^\s]+/)[0]);
  assert.equal(url.origin, 'https://example.test');
  assert.equal(url.pathname, '/reset-password');
  const token = new URLSearchParams(url.hash.slice(1)).get('token');
  assert.ok(token);
  assert.ok(!(await readFile(store, 'utf8')).includes(token));
  const me = await request('/auth/me', undefined, created.body.token);
  assert.equal(Object.hasOwn(me.body.user, 'passwordReset'), false);

  const password = 'new-test-password';
  assert.equal((await request('/auth/reset-password', { token, password })).status, 200);
  assert.equal((await request('/auth/reset-password', { token, password })).status, 400);
  assert.equal((await request('/auth/me', undefined, created.body.token)).status, 401);
  assert.equal((await request('/auth/login', player)).status, 401);
  assert.equal((await request('/auth/login', { email: player.email, password })).status, 200);
  assert.match(messages[3].subject, /password changed/);
});
