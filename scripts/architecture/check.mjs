import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { checkModules } from './graph.mjs';

const modules = new Map();
function walk(directory, relative = '') {
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const name = relative + entry.name;
    const path = join(directory, entry.name);
    if (entry.isDirectory()) walk(path, name + '/');
    else if (entry.isFile() && /\.(ts|js|vue|css)$/.test(name)) {
      modules.set(name, readFileSync(path, 'utf8'));
    }
  }
}
for (const dir of ['apps/client/src', 'game/src', 'engine/src']) walk(dir, dir + '/');
const { errors, edges } = checkModules(modules);
if (errors.length) {
  console.error(errors.join('\n'));
  process.exitCode = 1;
} else {
  console.log('Architecture OK: ' + modules.size + ' modules, ' + edges + ' local dependencies.');
}
