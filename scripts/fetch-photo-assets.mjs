// Fetch a small, selected set of CC0 assets through Poly Haven's public API.
// License checked at https://polyhaven.com/license; no website screenshots/renders are copied.
import { mkdir, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
const root = new URL('../assets/polyhaven/', import.meta.url);
const headers = { 'User-Agent': 'CityTheft-development/0.4 (+https://github.com/ninjajavamc/playroom-game-portal)' };
const textures = { brick: 'brick_wall_005', concrete: 'concrete_wall_009', asphalt: 'clean_asphalt', paving: 'concrete_pavement', grass: 'grass_ground', roof: 'clay_roof_tiles' };
async function json(url) { const response = await fetch(url, { headers }); if (!response.ok) throw new Error(`${response.status}: ${url}`); return response.json(); }
async function download(entry, directory, name) {
  if (!entry?.url) throw new Error(`Missing download for ${name}`);
  const response = await fetch(entry.url, { headers }); if (!response.ok) throw new Error(`${response.status}: ${entry.url}`);
  const buffer = Buffer.from(await response.arrayBuffer());
  if (entry.md5 && createHash('md5').update(buffer).digest('hex') !== entry.md5) throw new Error(`Checksum mismatch: ${name}`);
  await writeFile(new URL(`${directory}/${name}`, root), buffer);
  return { file: `${directory}/${name}`, source: entry.url, bytes: buffer.length, sha256: createHash('sha256').update(buffer).digest('hex') };
}
await mkdir(root, { recursive: true });
const manifest = { license: 'CC0-1.0', licenseURL: 'https://polyhaven.com/license', assets: {} };
for (const [kind, id] of Object.entries(textures)) {
  const files = await json(`https://api.polyhaven.com/files/${id}`), info = await json(`https://api.polyhaven.com/info/${id}`);
  await mkdir(new URL(`${id}/`, root), { recursive: true });
  const asset = { id, page: `https://polyhaven.com/a/${id}`, authors: info.authors, metres: info.dimensions?.map(value => value / 1000) || [2,2], maps: {} };
  for (const [role, key] of Object.entries({ color: Object.keys(files).find(key => /^(diffuse|diff)$/i.test(key)), normal: 'nor_gl', roughness: Object.keys(files).find(key => /^rough/i.test(key)) })) {
    asset.maps[role] = await download(files[key]?.['1k']?.jpg, id, `${role}.jpg`);
  }
  manifest.assets[kind] = asset; console.log(`${kind}: ${id}`);
}
const id = 'kloppenheim_06_puresky', files = await json(`https://api.polyhaven.com/files/${id}`), info = await json(`https://api.polyhaven.com/info/${id}`);
await mkdir(new URL(`${id}/`, root), { recursive: true });
manifest.sky = { id, page: `https://polyhaven.com/a/${id}`, authors: info.authors, ...(await download(files.hdri['1k'].hdr, id, 'sky.hdr')) };
await writeFile(new URL('manifest.json', root), `${JSON.stringify(manifest, null, 2)}\n`);
console.log(`Saved verified source manifest to ${fileURLToPath(root)}`);
