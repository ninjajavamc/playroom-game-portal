import { test, expect } from '@playwright/test';
test('Bibliothek, 3D-Spiel, Auto, Pause und Rückkehr', async ({ page }) => {
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto('/');
  await expect(page.locator('h1')).toContainText('Eine andere Welt');
  await expect(page.getByRole('button', { name: 'City Theft starten' })).toBeVisible();
  await expect(page.getByAltText('City Theft – eigenes Titelbild mit Stadtsilhouette und Auto')).toBeVisible();
  await expect.poll(() => page.locator('.city-cover-image').evaluate(img => img.naturalWidth)).toBeGreaterThan(0);
  await page.screenshot({ path: 'test-results/library.png', fullPage: true });
  await page.getByRole('button', { name: /Jetzt spielen/ }).click();
  await expect(page.locator('#loading')).toBeHidden();
  await expect(page.locator('#viewport canvas')).toBeVisible();
  await page.keyboard.press('e');
  await expect(page.locator('#toast')).toContainText('Geh näher');
  // Walk a few steps toward the parked car.
  await page.keyboard.down('d'); await page.waitForTimeout(250); await page.keyboard.up('d');
  await page.keyboard.down('w'); await page.waitForTimeout(1000); await page.keyboard.up('w');
  await page.keyboard.press('e');
  await expect(page.locator('#mode')).toHaveText('AM STEUER');
  await expect(page.locator('#wanted-stars')).toContainText('★');
  await expect(page.locator('#car-health')).toHaveText('100 %');
  await page.keyboard.down('w'); await page.waitForTimeout(300); await page.keyboard.up('w');
  await expect(page.locator('#speed')).not.toHaveText('0 KM/H');
  await page.keyboard.down(' '); await page.waitForTimeout(500); await page.keyboard.up(' ');
  await page.keyboard.press('e');
  await expect(page.locator('#mode')).toHaveText('ZU FUSS');
  // Reset is deterministic and leaves the player at the spawn position.
  await page.keyboard.press('r');
  await page.keyboard.press('Escape');
  await expect(page.locator('#pause-overlay')).toBeVisible();
  await page.getByRole('button', { name: 'Weiterspielen' }).click();
  await expect(page.locator('#pause-overlay')).toBeHidden();
  await page.screenshot({ path: 'test-results/city.png' });
  await page.getByRole('button', { name: '← Bibliothek' }).click();
  await expect(page.locator('#portal')).toBeVisible();
  await page.getByRole('button', { name: /Jetzt spielen/ }).click();
  await expect(page.locator('#viewport canvas')).toHaveCount(1);
  expect(errors).toEqual([]);
});
test('Mobiles Menü bleibt innerhalb des Bildschirms', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.getByRole('button', { name: /Jetzt spielen/ }).click();
  await expect(page.locator('#loading')).toBeHidden();
  await expect(page.locator('#touch-controls')).toBeVisible();
});
