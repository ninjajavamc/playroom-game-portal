export function attachOrbitCamera(canvas, enabled) {
  const state = { yaw: 0, pitch: .35, zoom: 0, dragging: false };
  let pointer = null, lastX = 0, lastY = 0;
  canvas.addEventListener('contextmenu', event => { if (enabled()) event.preventDefault(); });
  canvas.addEventListener('pointerdown', event => {
    const touchLook = event.pointerType === 'touch' && event.clientX > innerWidth * .52;
    if (!enabled() || (event.button !== 2 && !touchLook)) return;
    event.preventDefault(); event.stopImmediatePropagation(); pointer = event.pointerId;
    lastX = event.clientX; lastY = event.clientY; state.dragging = true; canvas.setPointerCapture(pointer);
  });
  canvas.addEventListener('pointermove', event => {
    if (pointer !== event.pointerId || !state.dragging || !enabled()) return;
    event.preventDefault(); event.stopImmediatePropagation();
    state.yaw -= (event.clientX - lastX) * .004;
    state.pitch = Math.max(-.12, Math.min(1.1, state.pitch + (event.clientY - lastY) * .003));
    lastX = event.clientX; lastY = event.clientY;
  });
  for (const name of ['pointerup','pointercancel','lostpointercapture']) canvas.addEventListener(name, event => {
    if (pointer !== event.pointerId) return;
    pointer = null; state.dragging = false;
  });
  canvas.addEventListener('wheel', event => {
    if (!enabled() || event.ctrlKey) return;
    event.preventDefault(); state.zoom = Math.max(-2, Math.min(8, state.zoom + event.deltaY * .006));
  }, { passive: false });
  return { state, stop() { if (pointer !== null && canvas.hasPointerCapture(pointer)) canvas.releasePointerCapture(pointer); pointer = null; state.dragging = false; }, recenter() { state.yaw=0; state.pitch=.35; state.zoom=0; } };
}
