import { test, expect } from '@playwright/test';
test('Stadtkarte und vollständiger Polizeiauftrag mit gespeichertem Geld', async ({ page }) => {
  test.setTimeout(60000);
  const errors = []; page.on('pageerror', e => errors.push(e.message));
  await page.goto('/');
  await page.getByRole('button', { name: /Jetzt spielen/ }).click();
  await expect(page.locator('#loading')).toBeHidden();
  await expect(page.locator('.game-logo')).toContainText('CITY THEFT');
  await page.keyboard.press('m');
  await expect(page.locator('#city-map-overlay')).toBeVisible();
  await page.screenshot({ path: 'test-results/full-map.png' });
  await page.keyboard.press('Escape');
  await expect(page.locator('#city-map-overlay')).toBeHidden();
  await page.keyboard.press('i');
  await expect(page.locator('#mission-title')).toHaveText('Fundtasche abholen');
  await page.keyboard.down('s'); await page.waitForTimeout(3160); await page.keyboard.up('s');
  await page.keyboard.down('a'); await page.waitForTimeout(560); await page.keyboard.up('a');
  await page.keyboard.down('w'); await page.waitForTimeout(12350); await page.keyboard.up('w');
  await page.keyboard.press('i');
  await expect(page.locator('#mission-title')).toHaveText('Zurück zur Polizeiwache');
  await page.keyboard.down('s'); await page.waitForTimeout(12350); await page.keyboard.up('s');
  await page.keyboard.down('d'); await page.waitForTimeout(560); await page.keyboard.up('d');
  await page.keyboard.down('w'); await page.waitForTimeout(3160); await page.keyboard.up('w');
  await page.keyboard.press('i');
  await expect(page.locator('#money')).toHaveText('$ 600');
  await page.keyboard.press('i');
  await expect(page.locator('#money')).toHaveText('$ 600');
  await page.reload();
  await page.getByRole('button', { name: /Jetzt spielen/ }).click();
  await expect(page.locator('#loading')).toBeHidden();
  await expect(page.locator('#money')).toHaveText('$ 600');
  expect(errors).toEqual([]);
});
test('Eigene Altstadt mit Dachsilhouetten und Uhrturm rendern', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /Jetzt spielen/ }).click();
  await expect(page.locator('#loading')).toBeHidden();
  await page.evaluate(async () => {
    const THREE = await import('/vendor/three.module.js');
    const lookAt = THREE.Object3D.prototype.lookAt;
    THREE.PerspectiveCamera.prototype.lookAt = function() {
      this.position.set(-154, 28, 180);
      return lookAt.call(this, -120, 9, 216);
    };
  });
  await page.waitForTimeout(200);
  await page.screenshot({ path: 'test-results/old-town.png' });
});
