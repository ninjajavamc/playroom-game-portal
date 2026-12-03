// One physical press/stroke is one hit. Holding or dragging cannot paint the glass.
export function attachGlassInput(canvas, onHit, active) {
  let pointer = null;
  canvas.width = 1; canvas.height = 1;
  canvas.addEventListener('pointerdown', event => {
    if (!active() || event.button !== 0 || pointer !== null) return;
    event.preventDefault(); pointer = event.pointerId; canvas.setPointerCapture(pointer); onHit();
  });
  for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(event, () => { pointer = null; });
  canvas.addEventListener('keydown', event => { if (active() && ['Enter', ' '].includes(event.key) && !event.repeat) { event.preventDefault(); onHit(); } });
  return { reset() { pointer = null; } };
}
