import { test, expect } from '@playwright/test';
test('Titelbild aus der tatsächlichen neuen Spielgrafik erzeugen', async ({ page }) => {
  await page.setViewportSize({ width: 1600, height: 1000 });
  await page.goto('/'); await page.getByRole('button', { name: /Jetzt spielen/ }).click();
  await expect(page.locator('#loading')).toBeHidden();
  await expect(page.locator('#viewport canvas')).toHaveAttribute('data-detailed-car', 'ready', { timeout: 20000 });
  await expect(page.locator('#viewport canvas')).toHaveAttribute('data-photo-assets', 'ready', { timeout: 30000 });
  await page.evaluate(async () => {
    const THREE = await import('/vendor/three.module.js'), lookAt = THREE.Object3D.prototype.lookAt;
    THREE.PerspectiveCamera.prototype.lookAt = function() { this.position.set(-12, 3.2, 28); this.fov = 52; this.updateProjectionMatrix(); return lookAt.call(this, -8, 1.3, 18); };
    document.querySelectorAll('.hud-left,.hud-right,.game-top,#touch-controls').forEach(e => e.style.visibility = 'hidden');
  });
  await page.waitForTimeout(300);
  await page.screenshot({ path: 'assets/title-city.jpg', type: 'jpeg', quality: 90 });
});
