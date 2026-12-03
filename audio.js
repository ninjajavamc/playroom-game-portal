export function createAudio() {
  let context, master, engine, engineGain, siren, sirenGain, noiseBuffer, volume = .45;
  function unlock() {
    try {
      if (!context) {
        context = new (window.AudioContext || window.webkitAudioContext)(); master = context.createGain(); master.gain.value = volume; master.connect(context.destination);
        engine = context.createOscillator(); engine.type = 'triangle'; engineGain = context.createGain(); engineGain.gain.value = 0; engine.connect(engineGain); engineGain.connect(master); engine.start();
        siren = context.createOscillator(); sirenGain = context.createGain(); sirenGain.gain.value = 0; siren.connect(sirenGain); sirenGain.connect(master); siren.start();
        noiseBuffer = context.createBuffer(1, context.sampleRate * 2, context.sampleRate); const data = noiseBuffer.getChannelData(0); for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      }
      if (context.state === 'suspended') context.resume().catch(() => {});
    } catch { /* Audio is optional when not supported or permission is denied. */ }
  }
  function effect(kind) {
    if (!context || context.state !== 'running') return;
    const source = context.createBufferSource(), gain = context.createGain(), filter = context.createBiquadFilter(); source.buffer = noiseBuffer;
    const spec = { step: [.07, .08, 500], water: [.16, .08, 900], crash: [.38, .32, 800], glass: [.35, .22, 4500], shot: [.14, .3, 2200], explosion: [1.8, .65, 230], punch: [.12, .15, 350] }[kind] || [.1, .1, 1000];
    const t = context.currentTime; filter.type = 'lowpass'; filter.frequency.value = spec[2]; gain.gain.setValueAtTime(spec[1], t); gain.gain.exponentialRampToValueAtTime(.0001, t + spec[0]);
    source.connect(filter); filter.connect(gain); gain.connect(master); source.start(); source.stop(t + spec[0]); source.onended = () => { source.disconnect(); filter.disconnect(); gain.disconnect(); };
  }
  return { unlock, effect, setVolume(value) { volume = Math.max(0, Math.min(1, value)); if (master) master.gain.value = volume; },
    update(speed, wanted, proximity, time, active) {
      if (!context) return;
      engine.frequency.setTargetAtTime(45 + Math.abs(speed) * 4.5, context.currentTime, .12);
      engineGain.gain.setTargetAtTime(active && speed !== null ? .025 + Math.min(.035, Math.abs(speed) * .001) : 0, context.currentTime, .1);
      siren.frequency.setTargetAtTime(650 + (Math.sin(time * 4) + 1) * 240, context.currentTime, .04);
      sirenGain.gain.setTargetAtTime(active && wanted ? Math.max(0, 1 - proximity / 100) * .045 : 0, context.currentTime, .1);
    }, stop() { if (engineGain) engineGain.gain.value = 0; if (sirenGain) sirenGain.gain.value = 0; },
  };
}
