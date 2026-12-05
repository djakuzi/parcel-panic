import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mkdtemp, mkdir, writeFile, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import {
  generate,
  replaceMarker,
  versionMarkers,
} from '../scripts/generators/generateDocsVersions.mjs';

const pair = (key, value) =>
  '<span hidden data-doc-marker="' +
  key +
  ':start"></span>' +
  value +
  '<span hidden data-doc-marker="' +
  key +
  ':end"></span>';

test('replacement preserves surrounding text and rejects malformed markers', () => {
  const input = 'before ' + pair('test', 'old') + ' after';
  const expected = 'before ' + pair('test', 'new') + ' after';
  assert.equal(replaceMarker(input, 'test', 'new'), expected);
  assert.equal(replaceMarker(expected, 'test', 'new'), expected);
  assert.throws(() => replaceMarker(input + input, 'test', 'new'), /marker pair/);
  assert.throws(() => replaceMarker('no markers', 'test', 'new'), /marker pair/);
});

test('check reports drift without writing and generation resolves it', async (t) => {
  const root = await mkdtemp(join(tmpdir(), 'pp-doc-versions-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const client = {
    dependencies: { vue: '3.5.22', pinia: '3.0.3', 'vue-router': '4.5.1', trystero: '0.27.0' },
    devDependencies: { typescript: '5.9.3', vite: '7.2.2', 'vue-tsc': '3.1.1' },
    engines: { node: '>=22.12.0' },
  };
  const tooling = {
    devDependencies: { eslint: '9.39.1', prettier: '3.6.2' },
    engines: { node: '^22.13.0 || >=24.0.0' },
  };
  const save = async (path, content) => {
    const file = join(root, path);
    await mkdir(dirname(file), { recursive: true });
    await writeFile(file, content);
  };
  await save('package.json', JSON.stringify(tooling));
  await save('apps/client/package.json', JSON.stringify(client));
  const targets = Object.entries(versionMarkers(client, tooling));
  for (const [path, markers] of targets) {
    await save(
      path,
      Object.keys(markers)
        .map((key) => pair(key, 'old'))
        .join('\n'),
    );
  }
  const first = join(root, targets[0][0]);
  const before = await readFile(first, 'utf8');
  await assert.rejects(generate(root, true), /stale/);
  assert.equal(await readFile(first, 'utf8'), before);
  assert.equal(await generate(root), 2);
  assert.equal(await generate(root, true), 0);
});
