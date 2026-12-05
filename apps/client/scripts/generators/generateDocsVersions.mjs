import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../../../', import.meta.url));
const stack = 'docs/apps/client/architecture/sections/stack.md';
const setup = 'docs/apps/client/projectSetup/index.md';

export function replaceMarker(text, marker, value) {
  const start = '<span hidden data-doc-marker="' + marker + ':start"></span>';
  const end = '<span hidden data-doc-marker="' + marker + ':end"></span>';
  const at = text.indexOf(start);
  const stop = text.indexOf(end);
  if (
    at < 0 ||
    stop < at + start.length ||
    text.indexOf(start, at + start.length) >= 0 ||
    text.indexOf(end, stop + end.length) >= 0
  ) {
    throw Error('Expected one ordered marker pair: ' + marker);
  }
  return text.slice(0, at + start.length) + value + text.slice(stop);
}

export function versionMarkers(client, tooling) {
  const dep = (manifest, section, name) => {
    const value = manifest[section]?.[name];
    if (typeof value !== 'string' || !value.trim()) {
      throw Error('Missing manifest version: ' + name);
    }
    return value;
  };
  const c = (name) => dep(client, 'dependencies', name);
  const d = (name) => dep(client, 'devDependencies', name);
  return {
    [stack]: {
      'stack-vue': c('vue'),
      'stack-pinia': c('pinia'),
      'stack-router': c('vue-router'),
      'stack-trystero': c('trystero'),
      'stack-typescript': d('typescript'),
      'stack-vite': d('vite'),
      'stack-vue-tsc': d('vue-tsc'),
      'stack-eslint': dep(tooling, 'devDependencies', 'eslint'),
      'stack-prettier': dep(tooling, 'devDependencies', 'prettier'),
    },
    [setup]: {
      'node-client': dep(client, 'engines', 'node'),
      'node-tooling': dep(tooling, 'engines', 'node'),
    },
  };
}

export async function generate(directory = root, check = false) {
  const load = async (path) => JSON.parse(await readFile(resolve(directory, path), 'utf8'));
  const [client, tooling] = await Promise.all([
    load('apps/client/package.json'),
    load('package.json'),
  ]);
  const changed = [];
  for (const [path, markers] of Object.entries(versionMarkers(client, tooling))) {
    const file = resolve(directory, path);
    const before = await readFile(file, 'utf8');
    let after = before;
    for (const [marker, value] of Object.entries(markers)) {
      after = replaceMarker(
        after,
        marker,
        String.fromCharCode(96) + value + String.fromCharCode(96),
      );
    }
    if (before === after) continue;
    changed.push({ file, after });
  }
  if (check && changed.length) {
    throw Error('Documentation versions are stale. Run npm run app:generate:docs-versions.');
  }
  for (const { file, after } of changed) await writeFile(file, after);
  return changed.length;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  if (args.length > 1 || (args.length && args[0] !== '--check')) {
    throw Error('Usage: generateDocsVersions.mjs [--check]');
  }
  const changed = await generate(root, args[0] === '--check');
  console.log(changed ? 'Updated documents: ' + changed : 'Documentation versions are current.');
}
