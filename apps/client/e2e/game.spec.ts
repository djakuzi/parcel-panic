import { test, expect } from '@playwright/test';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
test('solo, pause, settings persistence', async ({ page }) => {
  await page.goto('/');
  await page.locator('#solo').click();
  await page.locator('#difficulty').selectOption('rookie');
  await page.locator('#start').click();
  await expect(page.locator('#quota')).toHaveText('0/6');
  await page.keyboard.down('s');
  await page.waitForTimeout(500);
  await page.keyboard.up('s');
  await page.keyboard.press('e');
  await page.keyboard.press('Escape');
  await expect(page.locator('#resume')).toBeVisible();
  const time = await page.locator('#time').textContent();
  await page.waitForTimeout(1300);
  await expect(page.locator('#time')).toHaveText(time!);
  await page.locator('#exit').click();
  await page.locator('#settings').click();
  await page.locator('#quality').selectOption('1');
  await page.locator('#sound').uncheck();
  await page.locator('#adaptive').uncheck();
  await page.locator('#back').click();
  await page.reload();
  await page.locator('#settings').click();
  await expect(page.locator('#quality')).toHaveValue('1');
  await expect(page.locator('#sound')).not.toBeChecked();
  await expect(page.locator('#adaptive')).not.toBeChecked();
});
test('solo can select a different arena', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/');
  await page.evaluate(() => {
    localStorage.setItem('pp-profile-v1', JSON.stringify({ version: 1, xp: 100 }));
  });
  await page.reload();
  await page.locator('#solo').click();
  await page.locator('#arena-select').selectOption('factory');
  await page.locator('#start').click();
  await expect(page.locator('#arena-name')).toHaveText('Conveyor Factory');
  await expect(page.locator('#arena')).toHaveAttribute('data-renderer', /^(webgl|canvas2d)$/);
  expect(errors).toEqual([]);
});

test('local profile, locked arenas and legacy record survive reload', async ({ page }) => {
  await page.goto('/');
  await page.locator('#profile').click();
  await expect(page.locator('#profile-level')).toHaveText('Уровень 1');
  await page.locator('#back').click();
  await page.locator('#solo').click();
  const factoryOption = page.locator('#arena-select option[value="factory"]');
  const reactorOption = page.locator('#arena-select option[value="reactor"]');
  await expect(factoryOption).toHaveJSProperty('disabled', true);
  await expect(reactorOption).toHaveJSProperty('disabled', true);
  await page.evaluate(() => {
    localStorage.setItem('pp-best', '1234');
    localStorage.setItem('pp-profile-v1', JSON.stringify({ version: 1, xp: 200 }));
  });
  await page.reload();
  await expect(page.locator('#screen')).toContainText('1234');
  await page.locator('#profile').click();
  await expect(page.locator('#profile-level')).toHaveText('Уровень 3');
  await page.locator('#back').click();
  await page.locator('#solo').click();
  await expect(factoryOption).toHaveJSProperty('disabled', false);
  await expect(reactorOption).toHaveJSProperty('disabled', false);
});

test('invalid room code', async ({ page }) => {
  await page.goto('/');
  await page.locator('#multi').click();
  await page.locator('#room-input').fill('bad');
  await page.locator('#join').click();
  await expect(page.locator('#err')).toContainText('24');
});
test('two real P2P contexts, opt-in', async ({ browser, baseURL }, info) => {
  test.skip(process.env.PP_LIVE_P2P !== '1', 'Requires public relays and WebRTC');
  test.setTimeout(120000);
  const a = await browser.newContext(),
    b = await browser.newContext();
  try {
    const host = await a.newPage(),
      guest = await b.newPage();
    await host.goto(baseURL!);
    await host.evaluate(() => {
      localStorage.setItem('pp-profile-v1', JSON.stringify({ version: 1, xp: 200 }));
    });
    await host.reload();
    await host.locator('#multi').click();
    await host.locator('#create').click();
    const code = await host.locator('.code').textContent();
    await guest.goto(`${baseURL}/#room=${code}`);
    await expect(host.locator('#launch')).toBeEnabled({ timeout: 75000 });
    await expect(host.locator('.crew-slot')).toHaveCount(2);
    await expect(host.locator('.crew-slot.waiting')).toHaveCount(0);
    await host.locator('#arena-select').selectOption('reactor');
    await host.locator('#launch').click();
    await expect(guest.locator('#arena-name')).toHaveText('Reactor Complex', { timeout: 15000 });
    await expect(guest.locator('#quota')).toHaveText('0/13', { timeout: 15000 });
    await expect(guest.locator('#contracts')).toContainText('Командные 0/2');
    await expect(host.locator('#operator-role')).toContainText('Логист');
    await expect(guest.locator('#operator-role')).toContainText('Инженер');
    await expect(guest.locator('#team-operation')).toContainText('реакторы');
    await expect(host.locator('#contracts')).toHaveText(
      await guest.locator('#contracts').innerText(),
    );
    await guest.keyboard.down('w');
    await guest.waitForTimeout(600);
    await guest.keyboard.up('w');
    const hostCanvas = host.locator('#arena');
    const guestCanvas = guest.locator('#arena');
    await expect
      .poll(async () => Number(await hostCanvas.getAttribute('data-network-state-sent')))
      .toBeGreaterThan(0);
    await expect
      .poll(async () => Number(await guestCanvas.getAttribute('data-network-state-received')))
      .toBeGreaterThan(0);
    await expect
      .poll(async () => Number(await hostCanvas.getAttribute('data-network-input-received')))
      .toBeGreaterThan(0);
    await host.screenshot({ path: info.outputPath('visual-duo-host.png') });
    await guest.screenshot({ path: info.outputPath('visual-duo-guest.png') });
    await guest.close();
    await expect(host.locator('#screen')).toContainText('Связь потеряна', { timeout: 30000 });
  } finally {
    await a.close();
    await b.close();
  }
});

test('standalone Vue build runs solo without network', async ({ page }) => {
  test.skip(process.env.PP_STANDALONE !== '1', 'Requires standalone build');
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.route('https://**/*', (route) => route.abort());
  await page.goto(pathToFileURL(resolve('dist/standalone.html')).href);
  await page.locator('#solo').click();
  await page.locator('#difficulty').selectOption('rookie');
  await page.locator('#start').click();
  await expect(page.locator('#quota')).toHaveText('0/6');
  await page.keyboard.press('Escape');
  await expect(page.locator('#resume')).toBeVisible();
  expect(errors).toEqual([]);
});

test('Vue overlays return to the paused match', async ({ page }) => {
  await page.goto('/');
  await page.locator('#solo').click();
  await page.locator('#start').click();
  await page.keyboard.press('Escape');
  await page.locator('#settings').click();
  await expect(page.locator('#quality')).toBeVisible();
  await page.locator('#back').click();
  await expect(page.locator('#resume')).toBeVisible();
  await page.locator('#help').click();
  await page.locator('#back').click();
  await expect(page.locator('#resume')).toBeVisible();
  await page.locator('#resume').click();
  await expect(page.locator('#resume')).not.toBeVisible();
});
