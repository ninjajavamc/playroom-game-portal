import * as THREE from './vendor/three.module.js';
import { RGBELoader } from './vendor/loaders/RGBELoader.js';

// Selected Poly Haven assets, CC0. Sources, artists and checksums are shipped with the files.
export async function loadPhotoAssets(renderer, quality) {
  const root = new URL('./assets/polyhaven/', import.meta.url);
  const response = await fetch(new URL('manifest.json', root));
  if (!response.ok) throw new Error(`Material manifest: HTTP ${response.status}`);
  const manifest = await response.json(), loader = new THREE.TextureLoader();
  const anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
  async function loadMap(entry, color) {
    let map = await loader.loadAsync(new URL(entry.file, root).href);
    if (quality !== 'high' && map.image.width > 512) {
      const canvas = document.createElement('canvas'); canvas.width = canvas.height = 512;
      canvas.getContext('2d').drawImage(map.image, 0, 0, 512, 512); map.dispose(); map = new THREE.CanvasTexture(canvas);
    }
    map.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    map.wrapS = map.wrapT = THREE.RepeatWrapping; map.anisotropy = anisotropy;
    return map;
  }
  const materials = {};
  const promises = Object.entries(manifest.assets).map(async ([name, asset]) => {
    const [color, normal, roughness] = await Promise.all([loadMap(asset.maps.color, true), loadMap(asset.maps.normal, false), loadMap(asset.maps.roughness, false)]);
    materials[name] = { color, normal, roughness, metres: asset.metres };
  });
  const skyPromise = new RGBELoader().loadAsync(new URL(manifest.sky.file, root).href);
  const [, sky] = await Promise.all([Promise.all(promises), skyPromise]); sky.mapping = THREE.EquirectangularReflectionMapping;
  return { materials, sky };
}
