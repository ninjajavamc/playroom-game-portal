export function saveScreenshot(renderer, scene, camera, position) {
  renderer.render(scene, camera);
  const canvas = document.createElement('canvas'); canvas.width = renderer.domElement.width; canvas.height = renderer.domElement.height;
  const ctx = canvas.getContext('2d'); ctx.drawImage(renderer.domElement, 0, 0);
  const scale = canvas.width / 1440, height = 32 * Math.max(.7, scale);
  ctx.fillStyle = '#091720c9'; ctx.fillRect(0, canvas.height - height, canvas.width, height);
  ctx.fillStyle = '#d6e5ec'; ctx.font = `${12 * Math.max(.7, scale)}px sans-serif`;
  ctx.fillText(`CITY THEFT · ALPHA 0.10 · Position ${position.x.toFixed(1)} / ${position.z.toFixed(1)} · ${new Date().toLocaleString('de-DE')}`, 14 * scale, canvas.height - height * .35);
  const a = document.createElement('a'); a.download = `City-Theft-${new Date().toISOString().replace(/[:.]/g, '-')}.png`; a.href = canvas.toDataURL('image/png'); a.click();
}
