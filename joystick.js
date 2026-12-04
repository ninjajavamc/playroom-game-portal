export function touchSteering(x,speed=0) {
  const amount=Math.max(0,(Math.min(1,Math.abs(x))-.08)/.92);
  return Math.sign(x)*Math.pow(amount,1.65)*.85/(1+Math.abs(speed)/18);
}
export function setupJoystick(element, knob, state) {
  let pointer = null;
  function update(event) {
    const rect = element.getBoundingClientRect(), radius = rect.width * .37;
    let x = (event.clientX - rect.x - rect.width / 2) / radius, y = (event.clientY - rect.y - rect.height / 2) / radius;
    const length = Math.hypot(x, y); if (length > 1) { x /= length; y /= length; }
    state.x = Math.abs(x) < .07 ? 0 : x; state.y = Math.abs(y) < .07 ? 0 : y;
    knob.style.transform = `translate(${x * radius}px,${y * radius}px)`;
  }
  element.onpointerdown = event => { if (pointer !== null) return; event.preventDefault(); pointer = event.pointerId; state.started = true; state.active = true; element.setPointerCapture(pointer); update(event); };
  element.onpointermove = event => { if (pointer === event.pointerId) { event.preventDefault(); update(event); } };
  function reset() { pointer = null; state.active = false; state.x = 0; state.y = 0; knob.style.transform = ''; }
  element.onpointerup = element.onpointercancel = element.onlostpointercapture = reset;
  return { reset };
}
