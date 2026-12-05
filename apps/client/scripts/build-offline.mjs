import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync, copyFileSync, rmSync } from 'node:fs';
rmSync('dist', { recursive: true, force: true });
mkdirSync('dist/src', { recursive: true });
execFileSync('tsc', ['--project', 'tsconfig.json', '--noEmit', 'false', '--outDir', 'dist/src'], {
  stdio: 'inherit',
  shell: process.platform === 'win32',
});
const html = readFileSync('index.html', 'utf8')
  .replace('./src/main.ts', './src/main.js')
  .replace(
    '</head>',
    '<script type="importmap">{"imports":{"trystero":"https://esm.sh/trystero@0.27.0"}}</script></head>',
  );
writeFileSync('dist/index.html', html);
copyFileSync('style.css', 'dist/style.css');
writeFileSync('dist/.nojekyll', '');
