export function loadSettings() {
  const defaults = { quality: typeof matchMedia !== 'undefined' && matchMedia('(pointer:coarse)').matches ? 'balanced' : 'high', motion: true, help: false, volume: .45 };
  try { const saved = JSON.parse(localStorage.getItem('city-theft-settings-v1')); if (saved) return { quality: ['high', 'balanced', 'low'].includes(saved.quality) ? saved.quality : defaults.quality, motion: saved.motion !== false, help: saved.help === true, volume: Number.isFinite(saved.volume) ? Math.max(0, Math.min(1, saved.volume)) : .45 }; } catch { /* Optional storage. */ }
  return defaults;
}
export function saveSettings(settings) { try { localStorage.setItem('city-theft-settings-v1', JSON.stringify(settings)); } catch { /* Optional storage. */ } }
