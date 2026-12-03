import { test, expect } from '@playwright/test';
import { inspectScene, enterParkedCar } from './helpers.js';
test('Personentreffer verletzt nicht den Fahrer; Beamte steigen aus und nehmen fest', async ({ page }) => {
  test.setTimeout(50000);
  await enterParkedCar(page); await inspectScene(page);
  await page.keyboard.down('w'); await page.waitForTimeout(400);
  await page.evaluate(() => { const scene = window.__testScene, car = scene.getObjectByName('vehicle'), npc = scene.getObjectByName('civilian-0'); npc.position.set(car.position.x, .18, car.position.z + 1.3); });
  await expect(page.locator('#wanted-stars')).toContainText('★');
  await page.keyboard.up('w'); await page.keyboard.down(' '); await page.waitForTimeout(600); await page.keyboard.up(' ');
  await expect(page.locator('#player-health')).toHaveText('100 %');
  await expect.poll(() => page.evaluate(() => [0,1,2].some(i => window.__testScene.getObjectByName(`police-officer-${i}`)?.visible)), { timeout: 30000 }).toBe(true);
  await expect(page.locator('#arrest-panel')).toBeVisible({ timeout: 18000 });
  await page.screenshot({ path: 'test-results/police-on-foot.png' });
  await expect(page.locator('#toast')).toContainText('Polizeiwache', { timeout: 10000 });
  await expect(page.locator('#mode')).toHaveText('ZU FUSS');
});
test('Wandcrash verursacht keinen endlosen Dauerschaden', async ({ page }) => {
  await enterParkedCar(page);
  await page.keyboard.down('w'); await page.keyboard.down('d');
  await expect(page.locator('#car-health')).not.toHaveText('100 %', { timeout: 6000 });
  await page.keyboard.up('d'); await page.keyboard.up('w');
  await page.keyboard.down(' '); await page.waitForTimeout(700); await page.keyboard.up(' ');
  const health = await page.locator('#car-health').textContent(); await page.waitForTimeout(800);
  await expect(page.locator('#car-health')).toHaveText(health);
  await page.keyboard.down('s'); await page.waitForTimeout(400); await page.keyboard.up('s');
  await page.screenshot({ path: 'test-results/crash-reverse.png' });
});
test('Waffenladen: Geld, Munition, Schuss und gespeichertes Inventar', async ({ page }) => {
  await page.addInitScript(() => { if (!localStorage.getItem('test-wallet')) { localStorage.setItem('test-wallet','1'); localStorage.setItem('playroom-city-v1',JSON.stringify({completed:0,money:600})); } });
  await page.goto('/'); await page.getByRole('button',{name:/Jetzt spielen/}).click(); await expect(page.locator('#loading')).toBeHidden(); await inspectScene(page);
  await page.evaluate(() => window.__testScene.getObjectByName('player').position.set(16,.18,-6));
  await page.keyboard.press('i'); await expect(page.locator('#shop-dialog')).toBeVisible();
  await page.locator('[data-weapon="pistol"]').click(); await expect(page.locator('#money')).toHaveText('$ 300');
  await page.getByRole('button',{name:'Zurück auf die Straße'}).click();
  await expect(page.locator('#weapon-ammo')).toHaveText('18'); await page.keyboard.press('j');
  await expect(page.locator('#weapon-ammo')).toHaveText('17');
  await page.reload(); await page.getByRole('button',{name:/Jetzt spielen/}).click(); await expect(page.locator('#loading')).toBeHidden(); await expect(page.locator('#weapon-ammo')).toHaveText('17');
});
test('Verkehr hält vor Personen; Fahrer herauswerfen löst Fahndung aus', async ({ page }) => {
  await page.goto('/'); await page.getByRole('button',{name:/Jetzt spielen/}).click(); await expect(page.locator('#loading')).toBeHidden(); await inspectScene(page);
  await page.evaluate(() => { const scene=window.__testScene, cars=scene.children.filter(o=>o.name==='vehicle'), car=cars[8]; scene.getObjectByName('player').position.set(car.position.x,.18,car.position.z+4); });
  await page.waitForTimeout(1000); await page.keyboard.press('e');
  await expect(page.locator('#mode')).toHaveText('AM STEUER'); await expect(page.locator('#wanted-stars')).toContainText('★');
});
