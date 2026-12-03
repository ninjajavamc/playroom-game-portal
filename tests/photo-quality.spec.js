import { test, expect } from '@playwright/test';
test('Tabletgrafik lädt die fotografierten Materialien ohne Shaderfehler', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 1024, height: 768 }, hasTouch: true, isMobile: true });
  const page = await context.newPage(), errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error' && /shader|THREE|WebGLProgram/i.test(m.text())) errors.push(m.text()); });
  await page.goto('http://127.0.0.1:3001/'); await page.getByRole('button', { name: /Jetzt spielen/ }).click();
  await expect(page.locator('#loading')).toBeHidden();
  await expect(page.locator('#viewport canvas')).toHaveAttribute('data-photo-assets', 'ready', { timeout: 25000 });
  await expect(page.locator('#joystick')).toBeVisible();
  await page.screenshot({ path: 'test-results/photo-ipad.png' });
  expect(errors).toEqual([]); await context.close();
});
test('Niedrige Grafik behält bewusst die leichten Ersatzmaterialien', async ({ page }) => {
  await page.goto('/'); await page.getByRole('button', { name: /Optionen/ }).click();
  await page.locator('#quality-select').selectOption('low'); await page.getByRole('button', { name: 'Zurück', exact: true }).click();
  await page.getByRole('button', { name: /Jetzt spielen/ }).click();
  await expect(page.locator('#loading')).toBeHidden();
  await expect(page.locator('#viewport canvas')).toHaveAttribute('data-photo-assets', 'skipped');
});
