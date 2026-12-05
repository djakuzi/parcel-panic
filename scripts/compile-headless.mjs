import { execFileSync } from 'node:child_process';
import { rmSync } from 'node:fs';
import { rewrite } from './rewrite-test-imports.mjs';
rmSync('.headless', { recursive: true, force: true });
execFileSync('tsc', ['-p', 'tsconfig.headless.tests.json'], {
  stdio: 'inherit',
  shell: process.platform === 'win32',
});
rewrite('.headless');
