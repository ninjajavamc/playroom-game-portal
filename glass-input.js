// Direct interaction with the windshield: three taps or three deliberate strokes.
export function attachGlassInput(canvas, onHit, active) {
  const ctx = canvas.getContext('2d');
  let pointer = null;
  function resize() {
    canvas.width = Math.round(innerWidth * Math.min(devicePixelRatio, 2));
    canvas.height = Math.round(innerHeight * Math.min(devicePixelRatio, 2));
  }
  resize(); window.addEventListener('resize', resize);
  function point(e) { return { x: e.offsetX * canvas.width / canvas.clientWidth, y: e.offsetY * canvas.height / canvas.clientHeight }; }
  canvas.addEventListener('pointerdown', e => {
    if (!active() || e.button !== 0 || pointer) return;
    e.preventDefault(); canvas.setPointerCapture(e.pointerId);
    pointer = { id: e.pointerId, last: point(e), length: 0, hit: false };
  });
  canvas.addEventListener('pointermove', e => {
    if (!pointer || e.pointerId !== pointer.id || !active()) return;
    const p = point(e), old = pointer.last;
    pointer.length += Math.hypot(p.x - old.x, p.y - old.y) / (canvas.width / canvas.clientWidth);
    ctx.strokeStyle = '#d9ffff'; ctx.lineWidth = 2 * canvas.width / canvas.clientWidth;
    ctx.shadowColor = '#e7ffff'; ctx.shadowBlur = 10;
    ctx.beginPath(); ctx.moveTo(old.x, old.y); ctx.lineTo(p.x, p.y); ctx.stroke();
    pointer.last = p;
    if (pointer.length > 70 && !pointer.hit) { pointer.hit = true; onHit(); }
  });
  canvas.addEventListener('pointerup', e => {
    if (!pointer || pointer.id !== e.pointerId) return;
    if (active() && pointer.length < 12 && !pointer.hit) {
      const p = point(e); ctx.strokeStyle = '#e5ffff'; ctx.lineWidth = 2;
      for (let i = 0; i < 7; i++) {
        const angle = i * Math.PI * 2 / 7;
        ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + Math.cos(angle) * 55, p.y + Math.sin(angle) * 55); ctx.stroke();
      }
      onHit();
    }
    pointer = null;
  });
  for (const name of ['pointercancel', 'lostpointercapture']) canvas.addEventListener(name, () => { pointer = null; });
  canvas.addEventListener('keydown', e => {
    if (active() && ['Enter', ' '].includes(e.key) && !e.repeat) { e.preventDefault(); onHit(); }
  });
  return { reset() { pointer = null; ctx.clearRect(0, 0, canvas.width, canvas.height); } };
}
