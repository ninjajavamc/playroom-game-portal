import { test,expect } from '@playwright/test';
import { inspectScene } from './helpers.js';
async function start(page,url='/'){
  await page.goto(url);await page.getByRole('button',{name:/Jetzt spielen/}).click();await expect(page.locator('#loading')).toBeHidden();
  await expect(page.locator('#viewport canvas')).toHaveAttribute('data-detailed-car','ready',{timeout:30000});
  await expect(page.locator('#viewport canvas')).toHaveAttribute('data-face-model','ready',{timeout:30000});await inspectScene(page);
}
test('Unterschiedliche importierte Karosserien, detailliertes Gesicht und begrenzte Fassadendetails',async({page})=>{
  const errors=[];page.on('pageerror',e=>errors.push(e.message));await start(page);
  const models=await page.evaluate(()=>[...new Set(window.__testScene.getObjectsByProperty('name','vehicle').map(v=>v.userData.vehicleModel))]);
  for(const name of ['sedan','hatchback-sports','van','suv','concept'])expect(models).toContain(name);
  expect(await page.evaluate(()=>!!window.__testScene.getObjectByName('player').getObjectByName('detailed-face'))).toBe(true);
  expect(await page.evaluate(()=>window.__testScene.getObjectByName('near-window-frames').count)).toBeLessThanOrEqual(1000);
  await page.evaluate(async()=>{const T=await import('/vendor/three.module.js'),look=T.Object3D.prototype.lookAt;T.PerspectiveCamera.prototype.lookAt=function(){const p=window.__testScene.getObjectByName('player').position;this.position.set(p.x-.6,p.y+1.6,p.z+1.5);return look.call(this,p.x,p.y+1.52,p.z);};});
  await page.waitForTimeout(150);await page.screenshot({path:'test-results/people-detail.png'});expect(errors).toEqual([]);
});
test('Hügelstrecke wie im Referenzprinzip: freier Geländewagen und kurzer Hüpfer statt Zwangssalto',async({page})=>{
  test.setTimeout(40000);await start(page,'/?dev=1');
  await page.keyboard.press('t');await page.locator('#chat-input').fill('/hills');await page.locator('#chat-input').press('Enter');
  await expect.poll(()=>page.evaluate(()=>window.__testScene.getObjectByName('player').position.x)).toBeCloseTo(-499);
  await page.keyboard.press('e');await expect(page.locator('#mode')).toHaveText('AM STEUER');await page.keyboard.down('w');
  await expect(page.locator('#mode')).toHaveText('SPRUNG!',{timeout:14000});await page.keyboard.up('w');
  await expect(page.locator('#car-health')).toHaveText('100 %');await page.screenshot({path:'test-results/rolling-hill-hop.png'});
  await expect(page.locator('#mode')).toHaveText('AM STEUER',{timeout:10000});await expect(page.locator('#car-health')).toHaveText('100 %');await expect(page.locator('#water-overlay')).toBeHidden();
});
