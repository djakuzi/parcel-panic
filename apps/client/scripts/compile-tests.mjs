import { execFileSync } from 'node:child_process';
import { rmSync } from 'node:fs';

rmSync('dist/src', { recursive: true, force: true });
execFileSync('tsc', ['--project', 'tsconfig.tests.json'], {
  stdio: 'inherit',
  shell: process.platform === 'win32',
});
