import { expect } from '@playwright/test';
export async function inspectScene(page) {
  await page.evaluate(async () => {
    const THREE = await import('/vendor/three.module.js'), update = THREE.Scene.prototype.updateMatrixWorld;
    THREE.Scene.prototype.updateMatrixWorld = function(...args) { const result = update.apply(this, args); if (this.getObjectByName('player')) window.__testScene = this; return result; };
  });
  await expect.poll(() => page.evaluate(() => !!window.__testScene)).toBe(true);
}
export async function enterParkedCar(page) {
  await page.goto('/'); await page.getByRole('button', { name: /Jetzt spielen/ }).click(); await expect(page.locator('#loading')).toBeHidden({timeout:25000});
  await expect(page.locator('#viewport canvas')).toHaveAttribute('data-detailed-car', 'ready', { timeout: 20000 });
  await inspectScene(page);
  await page.evaluate(() => window.__testScene.getObjectByName('player').position.set(-2,.18,14));
  await page.keyboard.press('e');
  await expect(page.locator('#mode')).toHaveText('AM STEUER');
}
