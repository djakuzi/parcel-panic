import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { createReadStream, existsSync, mkdirSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import { extname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';

const require = createRequire(new URL('../../apps/client/package.json', import.meta.url));
const { chromium, expect } = require('@playwright/test');
const root = resolve(process.argv[2] ?? '.pages-output');
const report = resolve(process.argv[3] ?? '.pages-smoke');
const prefix = '/parcel-panic/';
const mime = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.ttf': 'font/ttf',
};

assert.ok(existsSync(join(root, 'index.html')), 'Assemble Pages before smoke testing.');
mkdirSync(report, { recursive: true });

const server = createServer((req, res) => {
  try {
    const url = new URL(req.url ?? '/', 'http://localhost');
    if (!url.pathname.startsWith(prefix)) {
      res.writeHead(404).end('Wrong publication prefix');
      return;
    }
    let file = resolve(root, decodeURIComponent(url.pathname.slice(prefix.length)));
    const rel = relative(root, file);
    if (isAbsolute(rel) || rel === '..' || rel.startsWith('..' + sep)) {
      res.writeHead(403).end();
      return;
    }
    if (existsSync(file) && statSync(file).isDirectory()) {
      if (!url.pathname.endsWith('/')) {
        res.writeHead(301, { location: url.pathname + '/' + url.search }).end();
        return;
      }
      file = join(file, 'index.html');
    }
    if (!existsSync(file) || !statSync(file).isFile()) {
      res.writeHead(404).end('Not found');
      return;
    }
    res.writeHead(200, {
      'content-type': mime[extname(file)] ?? 'application/octet-stream',
      'cache-control': 'no-store',
    });
    createReadStream(file).pipe(res);
  } catch {
    res.writeHead(400).end('Invalid request');
  }
});

await new Promise((resolveListen, reject) => {
  server.once('error', reject);
  server.listen(0, '127.0.0.1', resolveListen);
});
const origin = 'http://127.0.0.1:' + server.address().port;
const game = origin + prefix;
let browser;
const failures = [];
let scenarios = 0;

async function scenario(name, action, standalone = false) {
  scenarios++;
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    colorScheme: 'dark',
    serviceWorkers: 'block',
  });
  const errors = [];
  const external = [];
  const page = await context.newPage();
  page.on('pageerror', error => errors.push(error.message));
  page.on('response', response => {
    if (response.url().startsWith(origin + '/') && response.status() >= 400) {
      errors.push(response.status() + ' ' + response.url());
    }
  });
  await context.route(/^https?:\/\//, route => {
    const url = route.request().url();
    if (!standalone && url.startsWith(origin + '/')) return route.continue();
    external.push(url);
    return route.abort();
  });
  try {
    await action(page);
    assert.deepEqual(errors, [], name + ': page errors or missing local assets');
    assert.deepEqual(external, [], name + ': unexpected external requests');
    await page.screenshot({ path: join(report, name + '.png'), fullPage: true });
    console.log('PASS ' + name);
  } catch (error) {
    await page.screenshot({ path: join(report, name + '-failure.png'), fullPage: true }).catch(() => {});
    console.error('FAIL ' + name, { errors, external, message: String(error) });
    failures.push(new Error(name + ': ' + String(error), { cause: error }));
  } finally {
    await context.close();
  }
}

try {
  browser = await chromium.launch({ headless: true });
  await scenario('game-production-path', async page => {
    await page.goto(game);
    await expect(page.locator('#solo')).toBeVisible();
    await page.screenshot({ path: join(report, 'game-menu.png') });
    await page.locator('#solo').click();
    await page.locator('#difficulty').selectOption('rookie');
    await page.locator('#start').click();
    await expect(page.locator('#quota')).toHaveText('0/6');
    await expect(page.locator('.terminal-key')).toContainText('Сканер');
    await expect(page.locator('#held')).toContainText(/Подойдите к грузу|E: взять доступный груз/);
    await expect(page.locator('#gate-status')).toContainText('Ворота закрыты');
    await expect(page.locator('#contracts')).toContainText('Сложные 0/2');
    const initial = await page.locator('#time').textContent();
    await expect(page.locator('#time')).not.toHaveText(initial, { timeout: 5000 });
    await page.keyboard.press('Escape');
    await expect(page.locator('#resume')).toBeVisible();
    const paused = await page.locator('#time').textContent();
    await page.waitForTimeout(1200);
    await expect(page.locator('#time')).toHaveText(paused);
    await page.locator('#resume').click();
    await expect(page.locator('#time')).not.toHaveText(paused, { timeout: 5000 });
    await expect(page.locator('#arena')).toBeVisible();
  });
  await scenario('game-career-and-arenas', async page => {
    await page.goto(game);
    await page.locator('#profile').click();
    await expect(page.locator('#profile-level')).toHaveText('Уровень 1');
    await page.locator('#back').click();
    await page.locator('#solo').click();
    await expect(page.locator('.arena-card.factory')).toBeDisabled();
    await expect(page.locator('.arena-card.reactor')).toBeDisabled();
    await page.evaluate(() => {
      localStorage.setItem('pp-profile-v1', JSON.stringify({ version: 1, xp: 200 }));
    });
    await page.reload();
    await page.locator('#profile').click();
    await expect(page.locator('#profile-level')).toHaveText('Уровень 3');
    await page.screenshot({ path: join(report, 'career-profile.png') });
    await page.locator('#back').click();
    for (const [id, name] of [
      ['sector07', 'Sunny Warehouse'],
      ['factory', 'Conveyor Factory'],
      ['reactor', 'Reactor Complex'],
    ]) {
      await page.locator('#solo').click();
      const card = page.locator('.arena-card.' + id);
      await expect(card).toBeEnabled();
      await card.click();
      await expect(card).toHaveAttribute('aria-pressed', 'true');
      await expect(page.locator('#arena-select')).toHaveValue(id);
      await page.locator('#difficulty').selectOption('rookie');
      await page.locator('#start').click();
      await expect(page.locator('#arena-name')).toHaveText(name);
      await expect(page.locator('#quota')).toHaveText('0/6');
      await expect(page.locator('#arena')).toHaveAttribute('data-renderer', /^(webgl|canvas2d)$/);
      await page.screenshot({ path: join(report, 'game-' + id + '.png') });
      await page.keyboard.press('Escape');
      await page.locator('#exit').click();
      await expect(page.locator('#solo')).toBeVisible();
    }
  });
  await scenario('documentation-navigation-mermaid', async page => {
    await page.goto(game + 'docs/');
    await expect(page.locator('main h1')).toContainText('Parcel Panic');
    const playLink = page.locator('a[href="https://djakuzi.github.io/parcel-panic/"]').filter({ hasText: 'Играть' }).first();
    await expect(playLink).toBeVisible();
    await expect(playLink).toHaveAttribute('href', 'https://djakuzi.github.io/parcel-panic/');
    await page.locator('main a[href="/parcel-panic/docs/client/"]').filter({ hasText: 'Клиент' }).first().click();
    await expect(page).toHaveURL(game + 'docs/client/');
    await page.locator('main a[href="/parcel-panic/docs/client/architecture/"]').filter({ hasText: 'Архитектура' }).first().click();
    await expect(page).toHaveURL(game + 'docs/client/architecture/');
    const diagram = page.locator('main svg').filter({ hasText: 'Engine' }).first();
    await expect(diagram).toBeVisible({ timeout: 25000 });
    await expect(diagram).toContainText('Game');
    await page.reload();
    await expect(page.locator('main h1')).toHaveText('Архитектура клиента');
    await expect(page.locator('main svg').filter({ hasText: 'Engine' }).first()).toBeVisible({ timeout: 25000 });
  });
  await scenario('documentation-local-search', async page => {
    await page.goto(game + 'docs/');
    const input = page.locator('input.navbar__search-input');
    await expect(input).toBeVisible();
    await input.fill('P2P protocol v5');
    // The pinned search plugin renders separate hitTitle and hitPath spans.
    // Match the actual document title, not arbitrary matching excerpts or result order.
    const suggestion = page.locator('[class*="suggestion"] [class*="hitTitle"]').filter({
      hasText: /^P2P protocol v5$/,
    });
    await expect(suggestion).toHaveCount(1, { timeout: 25000 });
    await expect(suggestion).toBeVisible({ timeout: 25000 });
    await page.screenshot({ path: join(report, 'documentation-search-results.png') });
    await suggestion.click();
    await expect(page).toHaveURL(/\/parcel-panic\/docs\/client\/architecture\/sections\/networking\/(?:#.*)?$/);
    await expect(page.locator('main h1')).toHaveText('P2P protocol v5');
  });
  await scenario('standalone-file-offline', async page => {
    await page.goto(pathToFileURL(join(root, 'standalone.html')).href);
    await page.locator('#solo').click();
    await page.locator('#difficulty').selectOption('rookie');
    await page.locator('#start').click();
    await expect(page.locator('#quota')).toHaveText('0/6');
    await page.keyboard.press('Escape');
    await expect(page.locator('#resume')).toBeVisible();
  }, true);
  await scenario('documentation-version-reading', async page => {
    await page.goto(game + 'docs/client/architecture/');
    await expect(page.getByRole('button',{name:'Копировать Markdown'})).toBeVisible({timeout:15000});
    await page.getByRole('button',{name:'Режим чтения',exact:true}).click();
    await expect(page.locator('html')).toHaveClass(/pp-reading/);
    await page.getByRole('button',{name:'Выйти из режима чтения'}).click();
    await page.getByRole('button',{name:'Версия: development'}).click();
    await expect(page).toHaveURL(game+'docs/development/client/architecture/');
    await expect(page.locator('main h1')).toHaveText('Архитектура клиента');
    await page.getByRole('button',{name:'Версия: main'}).click();
    await expect(page).toHaveURL(game+'docs/client/architecture/');
    await page.goto(game+'docs/');
    await expect(page.getByText('Недавно открытые',{exact:true})).toBeVisible();
  });
  await scenario('documentation-repository-overviews', async page => {
    await page.goto(game + 'docs/about/');
    await expect(page.locator('main h1')).toContainText('PARCEL PANIC');
    await expect(page.locator('main img[alt="Parcel Panic"]')).toBeVisible();
    await expect(page.locator('.pp-overview-cards > li').first()).toBeVisible();
    await page.goto(game + 'docs/contributing/');
    await expect(page.locator('main h1')).toHaveText('Работа над проектом');
    await expect(page.locator('.theme-doc-markdown > ol > li')).toHaveCount(5);
    await expect(page.locator('.pp-overview-cards > li')).toHaveCount(4);
    await page.setViewportSize({width:390,height:844});
    for (const route of ['about/','contributing/','client/projectSetup/','client/architecture/sections/stack/']) {
      await page.goto(game + 'docs/' + route);
      await expect(page.locator('main h1')).toBeVisible();
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 2), 'horizontal overflow on ' + route);
    }
  });
  console.log('Pages browser smoke: ' + (scenarios - failures.length) + '/' + scenarios + ' scenarios passed.');
  if (failures.length) throw new AggregateError(failures, 'Production browser smoke failed');
} finally {
  await browser?.close();
  await new Promise(resolveClose => server.close(resolveClose));
}
