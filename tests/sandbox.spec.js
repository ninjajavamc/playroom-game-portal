import { test, expect } from '@playwright/test';
async function stealCar(page) {
  await page.goto('/');
  await page.getByRole('button', { name: /Jetzt spielen/ }).click();
  await expect(page.locator('#loading')).toBeHidden();
  await page.keyboard.down('d'); await page.waitForTimeout(250); await page.keyboard.up('d');
  await page.keyboard.down('w'); await page.waitForTimeout(1000); await page.keyboard.up('w');
  await page.keyboard.press('e');
  await expect(page.locator('#mode')).toHaveText('AM STEUER');
  await expect(page.locator('#wanted-stars')).toContainText('★');
}
test('Polizei findet und verhaftet den stehenbleibenden Autodieb', async ({ page }) => {
  await stealCar(page);
  await expect(page.locator('#wanted-text')).toContainText('FESTNAHME', { timeout: 20000 });
  await page.screenshot({ path: 'test-results/police.png' });
  await expect(page.locator('#toast')).toContainText('Erwischt', { timeout: 5000 });
  await expect(page.locator('#mode')).toHaveText('ZU FUSS');
  await expect(page.locator('#wanted-stars')).toHaveText('☆☆☆');
});
test('Wandcrash beschädigt das Auto sichtbar', async ({ page }) => {
  await stealCar(page);
  await page.keyboard.down('w'); await page.keyboard.down('d');
  await expect(page.locator('#car-health')).not.toHaveText('100 %', { timeout: 6000 });
  await page.keyboard.up('d'); await page.keyboard.up('w');
  await page.keyboard.down(' '); await page.waitForTimeout(500); await page.keyboard.up(' ');
  await page.screenshot({ path: 'test-results/crash.png' });
  expect(Number((await page.locator('#car-health').textContent()).replace(/\D/g, ''))).toBeLessThan(100);
});
