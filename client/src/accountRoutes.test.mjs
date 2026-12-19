import assert from 'node:assert/strict';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom';
import { createServer } from 'vite';

test('account routes show the sign-in prompt when the session is missing', async () => {
  const server = await createServer({
    root: fileURLToPath(new URL('../', import.meta.url)),
    appType: 'custom',
    server: { middlewareMode: true, ws: false },
    ssr: { resolve: { externalConditions: ['node', 'module-sync'] } },
  });
  const previousWindow = globalThis.window;
  const previousStorage = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  const storage = new Map();
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: key => storage.get(key) ?? null } });
  globalThis.window = { location: { hostname: 'pixelsnove.com' } };

  try {
    const { default: App } = await server.ssrLoadModule('/src/AppComplete.jsx');
    for (const location of ['/dashboard', '/profile', '/shop']) {
      const html = renderToStaticMarkup(createElement(StaticRouter, { location }, createElement(App)));
      assert.match(html, /Sign in to continue/, location);
    }
    const login = renderToStaticMarkup(createElement(StaticRouter, { location: '/login' }, createElement(App)));
    assert.match(login, /href="\/forgot-password"/);
    assert.match(login, /<\/nav><div class="rail-chat"><button[^>]*aria-label="Open live chat"/);
    assert.match(login, /aria-haspopup="dialog">Legal<\/button>/);
    const legal = login.match(/<dialog class="legal-reader"[^>]*>([\s\S]*?)<\/dialog>/)?.[1];
    assert.ok(legal);
    assert.match(legal, /aria-pressed="true">Terms of use/);
    assert.equal((legal.match(/aria-pressed=/g) ?? []).length, 9);
    assert.match(legal, /Each completed level/);
    const playerAccount = login.match(/<nav aria-label="Player account">([\s\S]*?)<\/nav>/)?.[1];
    assert.match(playerAccount, /<\/ul><div[^>]*>[\s\S]*src="\/visa\.svg"[\s\S]*src="\/mastercard\.svg"/);
    assert.match(login, /<div class="footer-identity">[\s\S]*?<\/a><div class="company-details"><strong>VIREXONIX COP LTD<\/strong>/);
    assert.doesNotMatch(login, /Payments preview|Card payments are currently unavailable/);
    storage.set('pixelsnove.auth.v1', JSON.stringify({ user: { id: 'admin', role: 'admin', username: 'Admin', credits: 40 } }));
    const admin = renderToStaticMarkup(createElement(StaticRouter, { location: '/admin' }, createElement(App)));
    assert.match(admin, /Search players by name or email/);
    assert.match(admin, /Support inbox/);
  } finally {
    if (previousStorage) Object.defineProperty(globalThis, 'localStorage', previousStorage);
    else delete globalThis.localStorage;
    if (previousWindow === undefined) delete globalThis.window;
    else globalThis.window = previousWindow;
    await server.close();
  }
});
