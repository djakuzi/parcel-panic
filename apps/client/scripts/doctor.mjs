import { readFileSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../../', import.meta.url));

function supportsNode(requirement) {
  const actual = process.versions.node.split('.').map(Number);
  return requirement.split('||').some((range) => {
    const match = range.trim().match(/^(>=|\^)(\d+)\.(\d+)\.(\d+)$/);
    if (!match) throw Error('Unsupported Node.js engine range: ' + range);
    const required = match.slice(2).map(Number);
    const diff = actual.findIndex((part, i) => part !== required[i]);
    const atLeast = diff < 0 || actual[diff] > required[diff];
    return atLeast && (match[1] !== '^' || actual[0] === required[0]);
  });
}

let healthy = true;
function report(label, ok, detail) {
  console.log((ok ? 'OK   ' : 'FAIL ') + label + ': ' + detail);
  healthy = healthy && ok;
}
for (const dir of ['.', 'apps/client']) {
  const pkg = JSON.parse(readFileSync(resolve(root, dir, 'package.json'), 'utf8'));
  report(
    pkg.name,
    supportsNode(pkg.engines.node),
    process.version + ' requires ' + pkg.engines.node,
  );
  report('lockfile', existsSync(resolve(root, dir, 'package-lock.json')), dir);
}
for (const command of ['npm', 'git']) {
  try {
    const version = execFileSync(command, ['--version'], {
      encoding: 'utf8',
      shell: process.platform === 'win32',
    }).trim();
    report(command, true, version);
  } catch {
    report(command, false, 'not available');
  }
}
if (!healthy) process.exitCode = 1;
