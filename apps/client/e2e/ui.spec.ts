import { test, expect } from '@playwright/test';

test('sector cards, compact desktop HUD and reduced motion', async ({ page }, info) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/');
  const panel = page.locator('.panel.home');
  await expect(panel).toHaveCSS('animation-name', 'none');
  await expect
    .poll(() => panel.evaluate((node) => node.scrollHeight - node.clientHeight))
    .toBeLessThanOrEqual(2);
  await page.screenshot({ path: info.outputPath('arcade-home-720p.png') });
  await page.setViewportSize({ width: 1024, height: 768 });
  await page.screenshot({ path: info.outputPath('arcade-home.png') });
  await page.locator('#solo').click();
  const warehouse = page.locator('.arena-card.sector07');
  const factory = page.locator('.arena-card.factory');
  await expect(warehouse).toHaveAttribute('aria-pressed', 'true');
  await expect(factory).toBeDisabled();
  await page.screenshot({ path: info.outputPath('arcade-locked.png') });
  await page.evaluate(() => {
    localStorage.setItem('pp-profile-v1', JSON.stringify({ version: 1, xp: 100 }));
  });
  await page.reload();
  await page.locator('#solo').click();
  await factory.focus();
  await factory.press('Enter');
  await expect(factory).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#arena-select')).toHaveValue('factory');
  await page.locator('#difficulty').selectOption('rookie');
  await page.screenshot({ path: info.outputPath('arcade-selection.png') });
  await page.locator('#start').click();
  await expect(page.locator('#arena-name')).toHaveText('Conveyor Factory');
  await expect(page.locator('#quota')).toHaveText('0/6');
  await expect(page.locator('#energy-bar')).toBeVisible();
  const guide = page.locator('#first-order-guide');
  await expect(guide).toBeVisible();
  const box = await guide.boundingBox();
  expect(box!.x + box!.width).toBeLessThan(1024 / 4);
  await page.screenshot({ path: info.outputPath('arcade-hud.png') });
  await page.setViewportSize({ width: 1280, height: 720 });
  const guide720 = await guide.boundingBox();
  const energy720 = await page.locator('.energy').boundingBox();
  const notice720 = await page.locator('#notice').boundingBox();
  expect(guide720!.y + guide720!.height).toBeLessThan(energy720!.y);
  expect(notice720!.x + notice720!.width).toBeLessThan(1280 / 4);
  expect(notice720!.y + notice720!.height).toBeLessThan(guide720!.y);
  await page.screenshot({ path: info.outputPath('game-feel-hud-720p.png') });
  await page.keyboard.press('Escape');
  await expect(page.locator('#resume')).toBeVisible();
  await page.screenshot({ path: info.outputPath('arcade-pause.png') });
  await page.locator('#resume').click();
  await expect(page.locator('#resume')).not.toBeVisible();
  expect(errors).toEqual([]);
});
