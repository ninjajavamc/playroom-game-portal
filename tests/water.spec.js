import { test, expect } from '@playwright/test';
import { enterParkedCar } from './helpers.js';
test('Maus, Rampensprung, direkte Glasgesten, Schwimmen und Krankenhaus-Neustart', async ({ page }) => {
  test.setTimeout(90000);
  const errors = []; page.on('pageerror', e => errors.push(e.message));
  await enterParkedCar(page);
  await page.mouse.move(700, 500); await page.mouse.down();
  await expect(page.locator('#speed')).not.toHaveText('0 KM/H');
  await expect(page.locator('#mode')).toHaveText('SPRUNG!', { timeout: 10000 });
  await page.screenshot({ path: 'test-results/jump.png' });
  await expect(page.locator('#water-overlay')).toBeVisible({ timeout: 16000 });
  await page.mouse.up();
  await expect(page.locator('#break-glass')).toHaveCount(0);
  await page.mouse.click(180, 300);
  await expect(page.locator('#water-overlay')).toHaveClass(/hit-one/);
  await expect(page.locator('#glass-count')).toHaveText('1 / 3');
  await page.mouse.move(1050, 250); await page.mouse.down();
  await page.mouse.move(1180, 400, { steps: 12 }); await page.mouse.up();
  await expect(page.locator('#glass-count')).toHaveText('2 / 3');
  await page.screenshot({ path: 'test-results/glass-cracks.png' });
  await page.mouse.click(230, 650);
  await expect(page.locator('#water-overlay')).toBeHidden();
  await expect(page.locator('#mode')).toHaveText('SCHWIMMEN');
  await page.screenshot({ path: 'test-results/swimming.png' });
  // Still facing away from the island: swim backwards to climb ashore.
  await page.keyboard.down('s');
  await expect(page.locator('#mode')).toHaveText('ZU FUSS', { timeout: 5000 });
  await page.keyboard.up('s');
  // Return to the water and verify the actual hospital flow, not only the pure rules.
  await page.keyboard.down('w');
  await expect(page.locator('#mode')).toHaveText('SCHWIMMEN');
  await page.keyboard.up('w');
  await page.evaluate(() => {
    const raf = window.requestAnimationFrame.bind(window); let time = performance.now();
    // Use the game's supported 80 ms frame cap so this remains reliable on slower GPUs.
    window.requestAnimationFrame = callback => raf(() => { time += 80; callback(time); });
  });
  await expect(page.locator('#respawn-overlay')).toBeVisible({ timeout: 25000 });
  await expect(page.locator('#respawn-title')).toHaveText('Du wirst versorgt.');
  await expect(page.locator('#toast')).toContainText('Krankenhaus', { timeout: 5000 });
  await expect(page.locator('#mode')).toHaveText('ZU FUSS');
  await expect(page.locator('#player-health')).toHaveText('100 %');
  await page.screenshot({ path: 'test-results/hospital.png' });
  expect(errors).toEqual([]);
});
test('iPad: Touch-Bewegung und Pause', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 1024, height: 768 }, hasTouch: true, isMobile: true });
  const page = await context.newPage();
  await page.goto('http://127.0.0.1:3001/');
  await page.getByRole('button', { name: /Jetzt spielen/ }).click();
  await expect(page.locator('#loading')).toBeHidden();
  const forward = page.locator('#joystick');
  const bounds = await forward.boundingBox();
  const cdp = await context.newCDPSession(page);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: bounds.x + bounds.width / 2, y: bounds.y + 10 }] });
  await expect(page.locator('#speed')).not.toHaveText('0 KM/H');
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await page.getByRole('button', { name: 'Ⅱ Pause' }).tap();
  await expect(page.locator('#pause-overlay')).toBeVisible();
  await page.screenshot({ path: 'test-results/ipad.png' });
  await context.close();
});
