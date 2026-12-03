import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';

test('Lokale Fotomaterialien: CC0-Quellen, vollständige Karten und unveränderte Dateien', async () => {
  const root = new URL('./assets/polyhaven/', import.meta.url);
  const manifest = JSON.parse(await readFile(new URL('manifest.json', root), 'utf8'));
  assert.equal(manifest.license, 'CC0-1.0');
  assert.deepEqual(Object.keys(manifest.assets).sort(), ['asphalt', 'brick', 'concrete', 'grass', 'paving', 'roof']);
  const entries = [manifest.sky];
  for (const asset of Object.values(manifest.assets)) {
    assert.ok(asset.page.startsWith('https://polyhaven.com/a/'));
    assert.ok(asset.metres.every(value => value > .1 && value < 30));
    assert.deepEqual(Object.keys(asset.maps).sort(), ['color', 'normal', 'roughness']);
    entries.push(...Object.values(asset.maps));
  }
  for (const entry of entries) {
    assert.ok(entry.source.startsWith('https://dl.polyhaven.org/'));
    const bytes = await readFile(new URL(entry.file, root)); assert.equal(bytes.length, entry.bytes);
    assert.equal(createHash('sha256').update(bytes).digest('hex'), entry.sha256);
  }
});
