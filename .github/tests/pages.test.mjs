import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync, existsSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { assemblePages } from '../scripts/assemble-pages.mjs';

function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), 'pp-pages-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const client = join(root, 'client'), docs = join(root, 'documentation'), output = join(root, 'pages');
  function file(dir, path, content = '') {
    const name = join(dir, path);
    mkdirSync(dirname(name), { recursive: true });
    writeFileSync(name, content);
  }
  file(client, 'index.html', 'game');
  file(client, 'standalone.html', 'offline game');
  file(client, 'assets/app.js', 'game bundle');
  file(docs, 'index.html', '<script src="/parcel-panic/docs/assets/app.js"></script>');
  file(docs, '404.html', 'docs 404');
  file(docs, 'client/index.html', 'client docs');
  file(docs, 'img/favicon.svg');
  file(docs, 'assets/app.js', 'docs bundle');
  file(docs, 'search-index.json', '{}');
  return { client, docs, output, file };
}

test('assemble preserves both sites and separate assets', t => {
  const { client, docs, output } = fixture(t);
  assemblePages(client, docs, output);
  assert.equal(readFileSync(join(output, 'index.html'), 'utf8'), 'game');
  assert.equal(readFileSync(join(output, 'standalone.html'), 'utf8'), 'offline game');
  assert.equal(readFileSync(join(output, 'assets/app.js'), 'utf8'), 'game bundle');
  assert.equal(readFileSync(join(output, 'docs/assets/app.js'), 'utf8'), 'docs bundle');
  assert.ok(existsSync(join(output, 'docs/client/index.html')));
  assert.ok(existsSync(join(output, '.nojekyll')));
});

test('reject missing artifacts and invalid docs base URL', t => {
  const { client, docs, output, file } = fixture(t);
  rmSync(join(client, 'standalone.html'));
  assert.throws(() => assemblePages(client, docs, output), /Missing artifact file/);
  file(client, 'standalone.html');
  file(docs, 'index.html', '<script src="/assets/app.js"></script>');
  assert.throws(() => assemblePages(client, docs, output), /base URL/);
  assert.equal(existsSync(output), false);
});

test('reject collision and existing output', t => {
  const { client, docs, output, file } = fixture(t);
  file(client, 'docs/index.html');
  assert.throws(() => assemblePages(client, docs, output), /collides/);
  rmSync(join(client, 'docs'), { recursive: true });
  mkdirSync(output);
  assert.throws(() => assemblePages(client, docs, output), /must not exist/);
});

test('reject overlapping directories and symlink inputs', t => {
  const { client, docs, output } = fixture(t);
  assert.throws(() => assemblePages(client, docs, join(client, 'pages')), /disjoint/);
  symlinkSync(join(docs, 'index.html'), join(client, 'linked.html'));
  assert.throws(() => assemblePages(client, docs, output), /Unsupported artifact entry/);
});

test('assemble separate development docs without replacing stable game', t => {
  const { client, docs, output, file } = fixture(t);
  const dev=join(dirname(client),'development');
  file(dev,'index.html','<script src="/parcel-panic/docs/development/assets/a.js"></script>');
  file(dev,'404.html'); file(dev,'client/index.html'); file(dev,'pp-documents.json','{}');
  assemblePages(client,docs,output,dev);
  assert.equal(readFileSync(join(output,'index.html'),'utf8'),'game');
  assert.match(readFileSync(join(output,'docs/development/index.html'),'utf8'),/development\/assets/);
});
